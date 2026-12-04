import { Test, TestingModule } from '@nestjs/testing';
import { OllamaProviderService } from './ollama-provider.service';
import { type AgentConfig, agentConfigToken } from '../../agent.config';

describe('OllamaProviderService', () => {
  let service: OllamaProviderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OllamaProviderService, { provide: agentConfigToken, useValue: {} satisfies AgentConfig }],
    }).compile();

    service = module.get<OllamaProviderService>(OllamaProviderService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
