import { DynamicModule, Module, Provider } from '@nestjs/common';

@Module({})
export class AuthConfigModule {
  static forRoot(providers: Provider[]): DynamicModule {
    return {
      module: AuthConfigModule,
      global: true,
      providers,
      exports: providers,
    };
  }
}
