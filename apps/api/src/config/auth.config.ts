import { registerAs } from '@nestjs/config';
import { AuthenticationModuleForRootOptions, Duration } from '@nestjs/authentication';
import { AppConfig, appConfigFactory } from './app.config';

export const authConfigKey = Symbol('authConfig');

export const authConfig = registerAs<AuthenticationModuleForRootOptions>(
  authConfigKey,
  (): AuthenticationModuleForRootOptions => {
    const { appUrl }: AppConfig = appConfigFactory();

    console.log('AppUrl', { appUrl });

    return {
      session: {
        idleTtl: (process.env.IDLE_TTL as Duration | undefined) ?? '3d',
      },
      emailVerification: { url: `${appUrl}/verify-email` },
      passwordReset: {url: `${appUrl}/password-reset`},
    };
  },
);
