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

export const authVerifyEmailRequestSchema = z.object({
  token: z.string(),
});
export const authVerifyEmailResponseSchema = z.object({
  email: z.string(),
  emailVerified: z.boolean(),
});

export type AuthSignUpRequestDto = z.infer<typeof authSignUpRequestSchema>;
export type AuthSignUpResponseDto = z.infer<typeof authSignInResponseSchema>;
export type AuthSignInRequestDto = z.infer<typeof authSignInRequestSchema>;
export type AuthVerifyEmailRequest = z.infer<typeof authVerifyEmailRequestSchema>;
export type AuthVerifyEmailResponse = z.infer<typeof authVerifyEmailResponseSchema>;
