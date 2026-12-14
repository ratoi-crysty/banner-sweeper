import { registerAs } from '@nestjs/config';
import { Duration } from '@nestjs/authentication';
import { AppConfig, appConfigFactory } from './app.config';
import { getEnvOrThrow } from './config.utils';
import { AuthModuleOptions } from '../app/core/auth/auth.module';

export const authConfigKey = Symbol('authConfig');

export const authConfigFactory = (): AuthModuleOptions => {
  const { appUrl }: AppConfig = appConfigFactory();

  const issuer = 'https://banner-sweeper.personal-homelab.com';

  const adminEmail = process.env['ADMIN_EMAIL'];
  const adminName = process.env['ADMIN_NAME'];
  const adminPassword = process.env['ADMIN_PASSWORD'];

  return {
    registerType: 'invitation',
    session: {
      idleTtl: (process.env.IDLE_TTL as Duration | undefined) ?? '3d',
    },
    accessToken: {
      key: getEnvOrThrow('JWT_SECRET'),
      issuer,
      audience: 'banner-sweeper-api',
      ttl: '15m',
    },
    // emailVerification: { url: `${appUrl}/verify-email` },
    passwordReset: { url: `${appUrl}/password-reset` },
    mfa: {
      issuer,
      encryption: { keys: [getEnvOrThrow('TOTP_ENCRYPTION_KEY')] },
    },
    adminDetails:
      adminEmail && adminName && adminPassword
        ? {
            email: adminEmail,
            password: adminPassword,
            name: adminName,
          }
        : undefined,
  };
};

export const authConfig = registerAs<AuthModuleOptions>(authConfigKey, authConfigFactory);
