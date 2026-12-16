import { DynamicModule, Module } from '@nestjs/common';
import { AuthModuleConfig } from './auth-config.types';
import { AUTH_CONFIG_KEY } from './auth-config.consts';

@Module({})
export class AuthConfigModule {
  static forRoot(config: AuthModuleConfig): DynamicModule {
    const providers = [{ provide: AUTH_CONFIG_KEY, useValue: config }];

    return {
      module: AuthConfigModule,
      global: true,
      providers,
      exports: providers,
    };
  }
}
