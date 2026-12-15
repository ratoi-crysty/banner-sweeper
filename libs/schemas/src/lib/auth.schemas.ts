import { z } from 'zod';
import { userSchema } from './user.schemas.js';

const passwordSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).*$/, {
    message: 'Password must contain a letter, a number and a special character',
  });

const mfaStatusSchema = z.enum(['pending', 'verified']);

const mfaCodeSchema = z.object({
  code: z.string().optional(),
  recoveryCode: z.string().optional(),
});

export const authUserCreateRequestSchema = z.object({
  email: z.email(),
  name: z.string(),
  password: passwordSchema,
});

export const authSessionSignInRequestSchema = z.object({
  email: z.email(),
  password: z.string(),
});

export const authSessionSignInResponseSchema = z.object({
  mfa: mfaStatusSchema.optional(),
  user: userSchema,
});

export const authSessionMfaVerifyRequestSchema = z.object({
  mfa: mfaStatusSchema.optional(),
});

export const authVerifyEmailRequestSchema = z.object({
  token: z.string(),
});
export const authVerifyEmailResponseSchema = z.object({
  email: z.email(),
  emailVerified: z.boolean(),
});

export const authEmailRequestSchema = z.object({
  email: z.email(),
});

export const authChangeEmailRequestSchema = z.object({
  password: z.string(),
  email: z.email(),
});

export const authDeleteAccountRequestSchema = z.object({
  password: z.string(),
});

export const authResetPasswordRequestSchema = z.object({
  token: z.string(),
  password: passwordSchema,
});

export const authChangePasswordRequestSchema = z.object({
  oldPassword: z.string(),
  newPassword: passwordSchema,
});

export const authTokenIssueRequestSchema = z.intersection(authSessionSignInRequestSchema, mfaCodeSchema);

export const authTokenRefreshRequestSchema = z.object({
  refreshToken: z.string(),
});

export const authMfaEnrollResponseSchema = z.object({
  uri: z.url(),
  secret: z.string(),
});

export const authMfaConfirmResponseSchema = z.object({
  code: z.string(),
});

export const authMfaVerifyRequestSchema = mfaCodeSchema.refine(({ recoveryCode, code }) => recoveryCode || code, {
  error: 'Either "code" or "recoveryCode" needs to be provided!',
});

export const authMfaDisableRequestSchema = authMfaConfirmResponseSchema;

export const authInvitationSchema = z.object({
  id: z.string(),
  email: z.email(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});

export const authInvitationCreateRequestSchema = z.object({
  email: z.email(),
});

export const authInvitationCreateUserRequestSchema = authUserCreateRequestSchema.extend({
  invitation: z.string(),
});

export const authUserManagementUpdatedPasswordRequestSchema = z.object({
  password: passwordSchema,
});

export type AuthUserCreateRequest = z.infer<typeof authUserCreateRequestSchema>;
export type AuthSessionSignInRequest = z.infer<typeof authSessionSignInRequestSchema>;
export type AuthSessionSignInResponse = z.infer<typeof authSessionSignInResponseSchema>;
export type AuthSessionMfaVerifyRequest = z.infer<typeof authSessionMfaVerifyRequestSchema>;
export type AuthVerifyEmailRequest = z.infer<typeof authVerifyEmailRequestSchema>;
export type AuthVerifyEmailResponse = z.infer<typeof authVerifyEmailResponseSchema>;
export type AuthEmailRequest = z.infer<typeof authEmailRequestSchema>;
export type AuthChangeEmailRequest = z.infer<typeof authChangeEmailRequestSchema>;
export type AuthDeleteAccountRequest = z.infer<typeof authDeleteAccountRequestSchema>;
export type AuthResetPasswordRequest = z.infer<typeof authResetPasswordRequestSchema>;
export type AuthChangePasswordRequest = z.infer<typeof authChangePasswordRequestSchema>;
export type AuthTokenRefreshRequest = z.infer<typeof authTokenRefreshRequestSchema>;
export type AuthMfaEnrollResponse = z.infer<typeof authMfaEnrollResponseSchema>;
export type AuthMfaConfirmResponse = z.infer<typeof authMfaConfirmResponseSchema>;
export type AuthMfaVerifyRequest = z.infer<typeof authMfaVerifyRequestSchema>;
export type AuthMfaDisableRequest = z.infer<typeof authMfaDisableRequestSchema>;
export type AuthTokenIssueRequest = z.infer<typeof authTokenIssueRequestSchema>;
export type AuthInvitationModel = z.input<typeof authInvitationSchema>;
export type AuthInvitationCreateRequest = z.infer<typeof authInvitationCreateRequestSchema>;
export type AuthInvitationCreateUserRequest = z.infer<typeof authInvitationCreateUserRequestSchema>;
export type AuthUserManagementUpdatedPasswordRequest = z.infer<typeof authUserManagementUpdatedPasswordRequestSchema>;
