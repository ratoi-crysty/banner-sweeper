import { registerAs } from '@nestjs/config';
import { AuthenticationModuleForRootOptions, Duration } from '@nestjs/authentication';

export const authConfigKey = Symbol('authConfig');

export const authConfig = registerAs<AuthenticationModuleForRootOptions>(authConfigKey, () => ({
  session: {
    idleTtl: (process.env.IDLE_TTL as Duration | undefined) ?? '3d',
  },
}));
