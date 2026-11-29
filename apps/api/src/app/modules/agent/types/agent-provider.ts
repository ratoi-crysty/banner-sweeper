import { z } from 'zod';
import { AgentRunRequest, AgentRunResult } from './agent-run';

export interface AgentProviderDetails {
  enabled: boolean;
  usable: boolean;
  name: string;
}

export interface AgentProvider {
  getDetails(): Promise<AgentProviderDetails>;
  run<S extends z.ZodType>(request: AgentRunRequest<S>): Promise<AgentRunResult<z.infer<S>>>;
}
