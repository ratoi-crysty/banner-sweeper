import { registerAs } from '@nestjs/config';
import { AuthenticationModuleForRootOptions, Duration } from '@nestjs/authentication';
import { AppConfig, appConfigFactory } from './app.config';
import { getEnvOrThrow } from './config.utils';

export const authConfigKey = Symbol('authConfig');

export const authConfigFactory = (): AuthenticationModuleForRootOptions => {
  const { appUrl }: AppConfig = appConfigFactory();

  const issuer = 'https://banner-sweeper.personal-homelab.com';

  console.log("process.env['JWT_SECRET']", process.env['JWT_SECRET']);

  return {
    globalGuard: false,
    session: {
      idleTtl: (process.env.IDLE_TTL as Duration | undefined) ?? '3d',
    },
    accessToken: {
      key: getEnvOrThrow('JWT_SECRET'),
      issuer,
      audience: 'banner-sweeper-api',
      ttl: '15m',
    },
    emailVerification: { url: `${appUrl}/verify-email` },
    passwordReset: { url: `${appUrl}/password-reset` },
    mfa: {
      issuer,
      encryption: { keys: [getEnvOrThrow('TOTP_ENCRYPTION_KEY')] },
    },
  };
};

export const authConfig = registerAs<AuthenticationModuleForRootOptions>(authConfigKey, authConfigFactory);
