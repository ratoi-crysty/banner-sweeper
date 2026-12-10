import { Module, StandardSchemaSerializerInterceptor, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AgentModule } from './modules/agent/agent.module';
import { GenerationModule } from './modules/generation/generation.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { playwrightConfig } from '../config/playwright.config';
import { PlaywrightModule } from './modules/playwright/playwright.module';
import { databaseConfig } from '../config/database.config';
import { AuthModule } from './core/auth/auth.module';
import { UserModule } from './shared/user/user.module';
import { AuthenticationModule } from '@nestjs/authentication';
import { authConfig } from '../config/auth.config';
import { MailModule } from '@nestjs/mail';
import { mailConfig } from '../config/mail.config';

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
    MailModule.forRootAsync(mailConfig.asProvider()),
  ],
  providers: [
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: StandardSchemaSerializerInterceptor },
  ],
})
export class AppModule {}
