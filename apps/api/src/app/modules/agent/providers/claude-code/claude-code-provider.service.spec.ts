import { Test, TestingModule } from '@nestjs/testing';
import { ClaudeCodeProviderService } from './claude-code-provider.service';
import { type AgentConfig, agentConfigToken } from '../../agent.config';

describe('ClaudeCodeProviderService', () => {
  let service: ClaudeCodeProviderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ClaudeCodeProviderService, { provide: agentConfigToken, useValue: {} satisfies AgentConfig }],
    }).compile();

    service = module.get<ClaudeCodeProviderService>(ClaudeCodeProviderService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
