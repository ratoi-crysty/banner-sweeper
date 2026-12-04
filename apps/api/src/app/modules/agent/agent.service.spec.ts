import { Test, TestingModule } from '@nestjs/testing';
import { AgentService } from './agent.service';
import { OllamaProviderService } from './providers/ollama/ollama-provider.service';
import { ClaudeCodeProviderService } from './providers/claude-code/claude-code-provider.service';

describe('AgentService', () => {
  let service: AgentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgentService,
        { provide: OllamaProviderService, useValue: {} },
        { provide: ClaudeCodeProviderService, useValue: {} },
      ],
    }).compile();

    service = module.get<AgentService>(AgentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
