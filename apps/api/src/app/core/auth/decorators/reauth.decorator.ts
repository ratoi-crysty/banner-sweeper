import { CustomDecorator, SetMetadata } from '@nestjs/common';

export const AUTH_REAUTH_KEY = Symbol('auth.reauth');
export const Reauth = (): CustomDecorator<symbol> => SetMetadata(AUTH_REAUTH_KEY, true);
