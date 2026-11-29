export const agentConfigToken = Symbol('Agent.configToken');

export interface AgentConfig {
  ollama?: {
    enabled: boolean;
    llmModel: string;
    vlmModel: string;
    maxResultLength?: number;
    maxCtx?: number;
  };
  claudeCode?: {
    enabled: boolean;
    model?: string;
    cliPath?: string;
  };
}
