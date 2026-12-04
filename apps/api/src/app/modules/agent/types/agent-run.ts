import { AgentTool } from './agent-tool';
import { z } from 'zod';

export interface AgentRunRequest<S extends z.ZodType> {
  schema: S;
  systemPrompt?: string;
  prompt: string;
  tools: AgentTool<z.ZodObject>[];
  ctxList: unknown[];
  resultPrompt?: string;
  maxIterations?: number;
  /**
   * Checked when the model replies without a tool call. While it returns false, `continuePrompt`
   * is sent (at most `maxContinues` times) instead of ending the loop. Omit it to stop at the first reply without tools.
   */
  isDone?: () => boolean;
  nudgePrompt?: string;
  maxNudges?: number;
}

export interface AgentRunResultBase {
  provider: string;
  models: string[];
  messages: unknown[];
}

export interface AgentRunResultSuccess<T> extends AgentRunResultBase {
  data: T;
  success: true;
}

export interface AgentRunResultFailed extends AgentRunResultBase {
  success: false;
  error: string;
}

export type AgentRunResult<T> = AgentRunResultSuccess<T> | AgentRunResultFailed;
