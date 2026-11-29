import { z } from 'zod';
import { autoConsentCmpRuleSchema } from './autoconsent-rule.schemas.js';

export const generationRequestSchema = z.object({
  url: z.url({ protocol: /^https$/, hostname: z.regexes.domain }).describe('Web page where the banner appears'),
  prompt: z.string().optional().describe('Provide a different prompt, in case the default one is not working'),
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
  reason: z.string().optional(),
});

export const ruleGenerateResponseSchema = ruleGenerateResult.extend({
  messages: z.array(z.unknown()),
  rule: autoConsentCmpRuleSchema.optional(),
  error: z.string().optional(),
});

export const generationModelSchema = z.object({
  ...ruleGenerateResponseSchema.shape,
  ...generationRequestSchema.shape,
  id: z.string().describe('Generation id'),
});

export type Rule = z.infer<typeof autoConsentCmpRuleSchema>;
export type GenerationResponse = z.infer<typeof ruleGenerateResponseSchema>;
export type GenerationRequest = z.infer<typeof generationRequestSchema>;
export type GenerationModel = z.infer<typeof generationModelSchema>;
