import { z } from 'zod';

export function getFrameSelector(): z.ZodOptional<z.ZodString> {
  return z
    .string()
    .optional()
    .describe(
      'CSS selector of the <iframe> element to run in (e.g. "iframe[id^=sp_message]"). Omit to use the main page',
    );
}
