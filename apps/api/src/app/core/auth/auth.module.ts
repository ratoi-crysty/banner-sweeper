import { DynamicModule, Module, OnModuleInit, StandardSchemaValidationPipe } from '@nestjs/common';
import { UserModule } from '../../shared/user/user.module';
import { CredentialsService } from './shared/credentials/credentials.service';
import { AuthController } from './auth.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from '../../shared/user/user.service';
import { UserRolePolicy } from './policies/user-role.policy';
import { InvitationModule } from './features/invitation/invitation.module';
import { EmailTokenModules } from './features/email-token/email-token.module';
import { RegisterModule } from './features/register/register.module';
import { CredentialsModule } from './shared/credentials/credentials.module';
import { SessionModule } from './features/session/session.module';
import { JwtModule } from './features/jwt/jwt.module';
import { RefreshTokenEntity } from './features/jwt/refresh.entity';
import { MfaModule } from './features/mfa/mfa.module';
import { AuthenticationModule, AuthenticationModuleForRootOptions } from '@nestjs/authentication';
import { AuthorizationGuard, AuthorizationModule } from '@nestjs/authorization';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { HAS_EMAIL_VERIFICATION_KEY } from './shared/auth.config';
import { EmailVerificationModule } from './features/email-verification/email-verification.module';
import { PasswordResetModule } from './features/password-reset/password-reset.module';
import { UserManagementModule } from './features/user-management/user-management.module';

export type RegisterType = 'open' | 'invitation';

export interface AuthModuleOptions extends AuthenticationModuleForRootOptions {
  registerType: RegisterType;
}

@Module({})
export class AuthModule implements OnModuleInit {
  static forRoot({ registerType, ...authOptions }: AuthModuleOptions): DynamicModule {
    return {
      module: AuthModule,
      global: true,
      imports: [
        AuthenticationModule.forRoot({
          ...authOptions,
          globalGuard: false,
        }),
        AuthorizationModule.forRoot({
          globalGuard: false,
        }),
        UserManagementModule,
        UserModule,
        CredentialsModule,
        TypeOrmModule.forFeature([RefreshTokenEntity]),
        registerType === 'invitation' ? InvitationModule : RegisterModule,
        (authOptions.emailVerification || authOptions.passwordReset) && EmailTokenModules,
        authOptions.emailVerification && EmailVerificationModule,
        authOptions.passwordReset && PasswordResetModule,
        authOptions.session && SessionModule,
        (authOptions.accessToken || authOptions.refreshToken) && JwtModule,
        authOptions.mfa && MfaModule,
      ].filter((module) => !!module),
      providers: [
        UserRolePolicy,
        { provide: APP_GUARD, useClass: AuthorizationGuard },
        { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
        { provide: HAS_EMAIL_VERIFICATION_KEY, useValue: !!authOptions.emailVerification },
      ],
      controllers: [AuthController],
    };
  }

  constructor(
    protected readonly userService: UserService,
    protected readonly credentialsService: CredentialsService,
  ) {}

  async onModuleInit(): Promise<void> {
    const usersCount: number = await this.userService.count();

    if (usersCount) {
      return;
    }

    await this.credentialsService.register({
      email: 'admin@admin.com',
      password: 'Admin1234!',
      name: 'Owner',
      emailVerified: true,
    });
  }
}
