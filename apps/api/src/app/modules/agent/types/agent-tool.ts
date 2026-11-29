import { z } from 'zod';

export enum AgentToolResultType {
  Text = 'text',
  Image = 'image',
}

export interface AgentToolResult {
  type: AgentToolResultType;
  content: string;
}

export interface AgentTool<S extends z.ZodObject> {
  name: string;
  description: string;
  schema: S;
  handler: (params: z.infer<S>) => Promise<AgentToolResult>;
}
