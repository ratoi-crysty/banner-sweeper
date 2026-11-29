import { Module } from '@nestjs/common';
import { GenerationController } from './generation.controller';
import { GenerationService } from './generation.service';
import { PlaywrightModule } from '../playwright/playwright.module';
import { AgentModule } from '../agent/agent.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GenerationEntity } from './generation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GenerationEntity]), PlaywrightModule, AgentModule],
  controllers: [GenerationController],
  providers: [GenerationService],
})
export class GenerationModule {}
