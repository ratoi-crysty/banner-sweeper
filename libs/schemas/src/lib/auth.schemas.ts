import { z } from 'zod';

export const authSignUpRequestSchema = z.object({
  email: z.email(),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).*$/, {
      message: 'Password must contain a letter, a number and a special character',
    }),
});

export const authSignInRequestSchema = z.object({
  email: z.email(),
  password: z.string(),
});

export const authSignInResponseSchema = z.object({
  mfaRequired: z.boolean(),
});

export type AuthSignUpRequestDto = z.infer<typeof authSignUpRequestSchema>;
export type AuthSignUpResponseDto = z.infer<typeof authSignInResponseSchema>;
export type AuthSignInRequestDto = z.infer<typeof authSignInRequestSchema>;
