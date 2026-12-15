import { z } from 'zod';

export const isoDateSchema = z.codec(z.iso.datetime(), z.date(), {
  encode: (value: Date): string => value.toISOString(),
  decode: (value: string): Date => new Date(value),
});
