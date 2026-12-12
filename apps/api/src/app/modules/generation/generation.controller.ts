import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  InternalServerErrorException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { GenerationService } from './generation.service';
import {
  GenerationModel,
  type GenerationRequest,
  generationRequestSchema,
  GenerationRuleStatus,
  type IdParams,
  RuleModel,
} from '@banner-sweeper/schemas';
import { GenerationEntity } from './generation.entity';
import { Can } from '@nestjs/authorization';

@Can.Anyone()
@Controller('generation')
export class GenerationController {
  constructor(protected readonly generation: GenerationService) {}

  @Post()
  create(@Body({ schema: generationRequestSchema }) body: GenerationRequest): Promise<GenerationModel> {
    return this.generation.create(body);
  }

  @Get()
  getList(): Promise<GenerationModel[]> {
    return this.generation.getList();
  }

  @Get(':id')
  getItem(@Param() { id }: IdParams): Promise<GenerationModel> {
    return this.generation.getItem(id);
  }

  @Patch(':id/re-check')
  reCheck(@Param() { id }: IdParams): Promise<GenerationModel> {
    return this.generation.reCheck(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param() { id }: IdParams) {
    return this.generation.remove(id);
  }

  @Get('rules/valid')
  async getRulesValid(): Promise<RuleModel[]> {
    const entities: GenerationEntity[] = await this.generation.getList(GenerationRuleStatus.Generated);

    return entities.map((entity): RuleModel => {
      if (!entity.rule) {
        throw new InternalServerErrorException('Entity with generated status returned no rule');
      }

      return entity.rule;
    });
  }
}
