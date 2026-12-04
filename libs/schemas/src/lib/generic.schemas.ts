import { z } from 'zod';

export const idParamsSchema = z.object({
  id: z.string(),
});

export type IdParams = z.infer<typeof idParamsSchema>;
