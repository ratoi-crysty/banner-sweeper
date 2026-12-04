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
import { RuleGenerateBodyDto } from './dto/rule-generate-body.dto';
import { GenerationService } from './generation.service';
import { GenerationModel, GenerationRuleStatus, Rule } from '@banner-sweeper/schemas';
import { IdParamsDto } from '../../shared/dto/id-params.dto';
import { GenerationEntity } from './generation.entity';

@Controller('generation')
export class GenerationController {
  constructor(protected readonly generation: GenerationService) {}

  @Post()
  create(@Body() body: RuleGenerateBodyDto): Promise<GenerationModel> {
    return this.generation.create(body);
  }

  @Get()
  getList(): Promise<GenerationModel[]> {
    return this.generation.getList();
  }

  @Get(':id')
  getItem(@Param() { id }: IdParamsDto): Promise<GenerationModel> {
    return this.generation.getItem(id);
  }

  @Patch(':id/re-check')
  reCheck(@Param() { id }: IdParamsDto): Promise<GenerationModel> {
    return this.generation.reCheck(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param() { id }: IdParamsDto) {
    return this.generation.remove(id);
  }

  @Get('rules/valid')
  async getRulesValid(): Promise<Rule[]> {
    const entities: GenerationEntity[] = await this.generation.getList(GenerationRuleStatus.Generated);

    return entities.map((entity): Rule => {
      if (!entity.rule) {
        throw new InternalServerErrorException('Entity with generated status returned no rule');
      }

      return entity.rule;
    });
  }
}
