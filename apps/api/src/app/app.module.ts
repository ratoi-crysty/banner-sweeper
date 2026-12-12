import { Module, StandardSchemaSerializerInterceptor, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AgentModule } from './modules/agent/agent.module';
import { GenerationModule } from './modules/generation/generation.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { PlaywrightModule } from './modules/playwright/playwright.module';
import { AuthModule } from './core/auth/auth.module';
import { UserModule } from './shared/user/user.module';
import { AuthenticationModule } from '@nestjs/authentication';
import { MailModule } from '@nestjs/mail';
import { databaseConfigFactory } from '../config/database.config';
import { playwrightConfigFactory } from '../config/playwright.config';
import { authConfigFactory } from '../config/auth.config';
import { mailConfigFactory } from '../config/mail.config';
import { AppAuthGuard } from './core/auth/guards/app-auth.guard';
import { AuthorizationGuard, AuthorizationModule } from '@nestjs/authorization';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(databaseConfigFactory()),
    AuthenticationModule.forRoot({
      ...authConfigFactory(),
      globalGuard: false,
    }),
    AuthorizationModule.forRoot({
      globalGuard: false,
    }),
    AgentModule.forRoot({
      claudeCode: {
        enabled: true,
      },
    }),
    PlaywrightModule.forRoot(playwrightConfigFactory()),
    GenerationModule,
    UserModule,
    AuthModule,
    MailModule.forRoot(mailConfigFactory()),
  ],
  providers: [
    { provide: APP_GUARD, useClass: AppAuthGuard },
    { provide: APP_GUARD, useClass: AuthorizationGuard },
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: StandardSchemaSerializerInterceptor },
  ],
})
export class AppModule {}
