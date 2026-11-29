import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { OllamaProviderService } from './providers/ollama/ollama-provider.service';
import { AgentProvider, AgentProviderDetails } from './types/agent-provider';
import { AgentRunRequest, AgentRunResult } from './types/agent-run';
import { z } from 'zod';
import { ClaudeCodeProviderService } from './providers/claude-code/claude-code-provider.service';

@Injectable()
export class AgentService {
  protected readonly providerOrder = [this.claudeCodeProvider, this.ollamaProvider];

  constructor(
    protected readonly ollamaProvider: OllamaProviderService,
    protected readonly claudeCodeProvider: ClaudeCodeProviderService,
  ) {}

  getProvidersDetails(): Promise<AgentProviderDetails[]> {
    return Promise.all(this.providerOrder.map((provider: AgentProvider) => provider.getDetails()));
  }

  async run<S extends z.ZodType>(request: AgentRunRequest<S>): Promise<AgentRunResult<z.infer<S>>> {
    const provider: AgentProvider = await this.getProvider();

    return provider.run<S>(request);
  }

  protected async getProvider(): Promise<AgentProvider> {
    for (const provider of this.providerOrder) {
      const details = await provider.getDetails();

      if (details.enabled) {
        return provider;
      }
    }

    throw new InternalServerErrorException('No provider configured');
  }
}
