import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { GenerationService } from './generation.service';
import { GenerationEntity } from './generation.entity';
import { PlaywrightService } from '../playwright/playwright.service';
import { AgentService } from '../agent/agent.service';

describe('GenerationService', () => {
  let service: GenerationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GenerationService,
        { provide: getRepositoryToken(GenerationEntity), useValue: {} },
        { provide: PlaywrightService, useValue: {} },
        { provide: AgentService, useValue: {} },
      ],
    }).compile();

    service = module.get<GenerationService>(GenerationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
