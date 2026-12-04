import { z } from 'zod';

import { AgentTool } from './types/agent-tool';

export function defineTool<S extends z.ZodObject>(tool: AgentTool<S>): AgentTool<S> {
  return tool as AgentTool<S>;
}
