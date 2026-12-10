import { registerAs } from '@nestjs/config';

export interface AppConfig {
  appUrl: string;
}

export const appConfigKey = Symbol('appConfig');

export const appConfigFactory = (): AppConfig => ({
  appUrl: process.env.APP_URL ?? 'http://localhost:3000',
});

export const appConfig = registerAs<AppConfig>(appConfigKey, appConfigFactory);
