import { Module } from '@nestjs/common';
import { AgentModule } from './modules/agent/agent.module';
import { GenerationModule } from './modules/generation/generation.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { playwrightConfig } from '../config/playwright.config';
import { PlaywrightModule } from './modules/playwright/playwright.module';
import { databaseConfig } from '../config/database.config';
import { AuthModule } from './shared/auth/auth.module';
import { UserModule } from './shared/user/user.module';
import { AuthenticationModule } from '@nestjs/authentication';
import { authConfig } from '../config/auth.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync(databaseConfig.asProvider()),
    AgentModule.forRoot({
      claudeCode: {
        enabled: true,
      },
    }),
    PlaywrightModule.forRootAsync(playwrightConfig.asProvider()),
    GenerationModule,
    AuthenticationModule.forRootAsync(authConfig.asProvider()),
    UserModule,
    AuthModule,
  ],
  providers: [],
})
export class AppModule {}
