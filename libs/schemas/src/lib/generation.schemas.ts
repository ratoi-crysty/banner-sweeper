import { z } from 'zod';
import { autoConsentCmpRuleSchema } from './autoconsent-rule.schemas.js';

export const generationRequestSchema = z.object({
  url: z.url({ protocol: /^https$/, hostname: z.regexes.domain }).describe('Web page where the banner appears'),
});

export enum GenerationStatus {
  Queued = 'queued',
  Processing = 'processing',
  Completed = 'completed',
}
export enum GenerationRuleStatus {
  Pending = 'pending',
  Generated = 'generated',
  NotFound = 'not-found',
  GeneralFail = 'general-fail',
}

// The agent's final verdict. It has no `rule`: the rule comes from the last passing playwright_check_rule run.
export const ruleGenerateResult = z.object({
  status: z.enum(GenerationStatus),
  ruleStatus: z.enum(GenerationRuleStatus),
  reason: z.string().nullable(),
});

export const ruleGenerateResponseSchema = ruleGenerateResult.extend({
  provider: z.string().nullable().describe('Agent provider used. Ex: Ollama, ClaudeCode, etc'),
  models: z.array(z.string()).describe('Agent used. Ex: opus-5-5, qwen3:8b, etc'),
  messages: z.array(z.unknown()),
  rule: autoConsentCmpRuleSchema.nullable(),
  error: z.string().nullable(),
});

export const generationModelSchema = z.object({
  ...ruleGenerateResponseSchema.shape,
  ...generationRequestSchema.shape,
  id: z.string().describe('Generation id'),
});

export type RuleModel = z.infer<typeof autoConsentCmpRuleSchema>;
export type GenerationResponse = z.infer<typeof ruleGenerateResponseSchema>;
export type GenerationRequest = z.infer<typeof generationRequestSchema>;
export type GenerationModel = z.infer<typeof generationModelSchema>;
