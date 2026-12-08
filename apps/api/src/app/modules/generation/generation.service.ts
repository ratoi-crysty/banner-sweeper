import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import {
  GenerationModel,
  GenerationRequest,
  GenerationRuleStatus,
  GenerationStatus,
  RuleModel,
  ruleGenerateResult,
} from '@banner-sweeper/schemas';
import PQueue from 'p-queue';
import { PlaywrightService } from '../playwright/playwright.service';
import { AgentService } from '../agent/agent.service';
import { PlaywrightContext } from '../playwright/playwright-context';
import { GENERATE_SYSTEM_PROMPT } from './generation.const';
import { MetaDataContext } from '../agent/context/metadata.context';
import { RuleCheckContext } from './contexts/rule-check.context';
import { createCheckRuleTool } from './tools/check-rule.tool';
import { In, Repository } from 'typeorm';
import { GenerationEntity } from './generation.entity';
import { InjectRepository } from '@nestjs/typeorm';
import type { FindOptionsWhere } from 'typeorm/find-options/FindOptionsWhere';
import { OptionalNullable } from '../../shared/types/optional-nullable';

@Injectable()
export class GenerationService implements OnModuleInit {
  protected readonly logger = new Logger(GenerationService.name);
  protected readonly queue = new PQueue({ concurrency: 1 });

  constructor(
    @InjectRepository(GenerationEntity) protected readonly repo: Repository<GenerationEntity>,
    protected readonly playwright: PlaywrightService,
    protected readonly agent: AgentService,
  ) {}

  async onModuleInit(): Promise<void> {
    const entities = await this.repo.findBy({ status: In([GenerationStatus.Queued, GenerationStatus.Processing]) });

    entities.forEach((entity: GenerationEntity): void => {
      entity.status = GenerationStatus.Queued;
    });

    try {
      await this.repo.save(entities);
    } catch (e) {
      this.logger.error('Failed to change status of entities', e);

      return;
    }

    entities.forEach((entity: GenerationEntity) => {
      this.register(entity);
    });
  }

  async create(req: GenerationRequest): Promise<GenerationEntity> {
    const url = new URL(req.url);

    let entity = this.repo.create({
      status: GenerationStatus.Queued,
      ruleStatus: GenerationRuleStatus.Pending,
      messages: [],
      models: [],
      url: url.host.startsWith('www.') ? url.origin.replace('www.', '') : url.origin,
    } satisfies Omit<OptionalNullable<GenerationEntity>, 'id'>);

    entity = await this.repo.save(entity);

    this.register(entity);

    return entity;
  }

  async reCheck(id: string): Promise<GenerationEntity> {
    const entity = await this.getItem(id);

    Object.assign(entity, {
      status: GenerationStatus.Queued,
      ruleStatus: GenerationRuleStatus.Pending,
      messages: [],
      models: [],
      provider: null,
      error: null,
      reason: null,
      rule: null,
    } satisfies Omit<GenerationEntity, 'id' | 'url'>);

    await this.repo.save(entity);

    this.register(entity);

    return entity;
  }

  getList(ruleStatus?: GenerationRuleStatus): Promise<GenerationEntity[]> {
    const whereCondition: FindOptionsWhere<GenerationEntity> = {};

    if (ruleStatus) {
      whereCondition.ruleStatus = ruleStatus;
    }

    return this.repo.findBy(whereCondition);
  }

  async getItem(id: string): Promise<GenerationEntity> {
    const entity: GenerationEntity | undefined = await this.findItem(id);

    if (!entity) {
      throw new NotFoundException('Item not found');
    }

    return entity;
  }

  async findItem(id: string): Promise<GenerationEntity | undefined> {
    const entity = await this.repo.findOneBy({ id });

    return entity ?? undefined;
  }

  async remove(id: string): Promise<void> {
    await this.repo.delete({ id });
  }

  protected register(entity: GenerationEntity) {
    this.queue
      .add(() => this.generate(entity))
      .catch((e) => {
        this.logger.error('Failed to execute generate', e, entity);
      });
  }

  protected async generate(entity: GenerationEntity): Promise<GenerationModel> {
    const playwrightContext: PlaywrightContext = this.playwright.getContext();
    const metaDataContext: MetaDataContext = new MetaDataContext();
    // The returned rule is the last one that passed check_rule, never one the LLM wrote freehand.
    const checkContext = new RuleCheckContext();
    const tools = [
      ...this.playwright.getTools(metaDataContext, playwrightContext),
      createCheckRuleTool(playwrightContext, checkContext),
    ];

    await playwrightContext.init();

    const result = await this.agent.run({
      prompt: `Generate an autoconsent rule for the URL: ${entity.url}`,
      systemPrompt: GENERATE_SYSTEM_PROMPT,
      // Small models often stop to summarise the page; push them back on track until a rule passes.
      isDone: () => !!checkContext.getRule(),
      ctxList: [metaDataContext, playwrightContext, checkContext],
      schema: ruleGenerateResult,
      tools,
    });

    await playwrightContext.destroy();

    const rule: RuleModel | undefined = checkContext.getRule();

    entity.status = GenerationStatus.Completed;
    entity.messages = result.messages;
    entity.provider = result.provider;
    entity.models = result.models;

    if (rule) {
      entity.ruleStatus = GenerationRuleStatus.Generated;
      entity.rule = rule;
      entity.reason = result.success ? result.data.reason : null;
    } else if (!result.success) {
      entity.ruleStatus = GenerationRuleStatus.GeneralFail;
      entity.error = result.error;
    } else {
      entity.ruleStatus =
        result.data.ruleStatus === GenerationRuleStatus.Generated
          ? GenerationRuleStatus.GeneralFail
          : result.data.ruleStatus;
      entity.reason = result.data.reason;
      entity.error = 'No rule passed check rule';
    }

    await this.repo.save(entity);

    return entity;
  }
}
