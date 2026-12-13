import { Module, StandardSchemaSerializerInterceptor } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AgentModule } from './modules/agent/agent.module';
import { GenerationModule } from './modules/generation/generation.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { PlaywrightModule } from './modules/playwright/playwright.module';
import { AuthModule } from './core/auth/auth.module';
import { UserModule } from './shared/user/user.module';
import { MailModule } from '@nestjs/mail';
import { databaseConfigFactory } from '../config/database.config';
import { playwrightConfigFactory } from '../config/playwright.config';
import { mailConfigFactory } from '../config/mail.config';
import { AppAuthGuard } from './core/auth/guards/app-auth.guard';
import { authConfigFactory } from '../config/auth.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(databaseConfigFactory()),
    AgentModule.forRoot({
      claudeCode: {
        enabled: true,
      },
    }),
    PlaywrightModule.forRoot(playwrightConfigFactory()),
    GenerationModule,
    UserModule,
    MailModule.forRoot(mailConfigFactory()),
    AuthModule.forRoot(authConfigFactory()),
  ],
  providers: [
    { provide: APP_GUARD, useClass: AppAuthGuard },
    { provide: APP_INTERCEPTOR, useClass: StandardSchemaSerializerInterceptor },
  ],
})
export class AppModule {}
