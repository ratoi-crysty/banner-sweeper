import { DynamicModule, Module } from '@nestjs/common';
import { AgentService } from './agent.service';
import { OllamaProviderService } from './providers/ollama/ollama-provider.service';
import { ClaudeCodeProviderService } from './providers/claude-code/claude-code-provider.service';
import { AgentController } from './agent.controller';
import { AgentConfig, agentConfigToken } from './agent.config';
import { assignAsyncProvider, AsyncModuleOptions } from '../../shared/module/async-module';

@Module({})
class AgentRootModule {}

@Module({
  providers: [AgentService, OllamaProviderService, ClaudeCodeProviderService],
  exports: [AgentService],
})
export class AgentModule {
  static forRoot(config: AgentConfig): DynamicModule {
    const module = this.getBaseRootModule();

    module.providers = [{ provide: agentConfigToken, useValue: config }];

    module.exports = module.providers;

    return module;
  }

  static forRootAsync(config: AsyncModuleOptions<AgentConfig>): DynamicModule {
    const module = this.getBaseRootModule();

    assignAsyncProvider<AgentConfig>(module, agentConfigToken, config);

    module.exports = module.providers;

    return module;
  }

  protected static getBaseRootModule(): DynamicModule {
    return {
      module: AgentRootModule,
      global: true,
      imports: [AgentModule],
      controllers: [AgentController],
    };
  }
}
