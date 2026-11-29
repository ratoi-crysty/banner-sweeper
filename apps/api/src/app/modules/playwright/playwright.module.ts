import { DynamicModule, Module } from '@nestjs/common';
import { PlaywrightService } from './playwright.service';
import { ConfigModule } from '@nestjs/config';
import { PlaywrightConfig, playwrightConfigToken } from './playwright.config';
import { AsyncModuleOptions, assignAsyncProvider } from '../../shared/module/async-module';

@Module({})
class PlaywrightRootModule {}

@Module({
  imports: [ConfigModule],
  providers: [PlaywrightService],
  exports: [PlaywrightService],
})
export class PlaywrightModule {
  static forRoot(config: PlaywrightConfig): DynamicModule {
    const module: DynamicModule = this.getRootModule();

    module.providers = [{ provide: playwrightConfigToken, useValue: config }];

    module.exports = module.providers;

    return module;
  }

  static forRootAsync(config: AsyncModuleOptions<PlaywrightConfig>): DynamicModule {
    const module: DynamicModule = this.getRootModule();

    assignAsyncProvider<PlaywrightConfig>(module, playwrightConfigToken, config);

    module.exports = module.providers;

    return module;
  }

  protected static getRootModule(): DynamicModule {
    return { module: PlaywrightRootModule, global: true };
  }
}
