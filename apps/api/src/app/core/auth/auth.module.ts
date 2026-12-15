import {
  DynamicModule,
  ExecutionContext,
  Inject,
  Logger,
  Module,
  OnModuleInit,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { AuthenticationModule, AuthenticationModuleForRootOptions } from '@nestjs/authentication';
import { AuthorizationGuard, AuthorizationModule } from '@nestjs/authorization';
import { minutes, normalizeIp, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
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
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import {
  AUTH_ADMIN_DETAILS,
  AUTH_HAS_EMAIL_VERIFICATION_KEY,
  AUTH_REGISTER_TYPE,
  RegisterType,
} from './shared/auth.config';
import { EmailVerificationModule } from './features/email-verification/email-verification.module';
import { PasswordResetModule } from './features/password-reset/password-reset.module';
import { UserManagementModule } from './features/user-management/user-management.module';
import { accountEmail } from './shared/auth.utils';
import { AppAuthGuard } from './guards/app-auth.guard';
import { AuthUserCreateRequest } from '@banner-sweeper/schemas';
import { AUTH_REAUTH_KEY } from './decorators/reauth.decorator';
import { AuthConfigModule } from './shared/config/auth-config.module';

export interface AuthModuleOptions extends AuthenticationModuleForRootOptions {
  registerType: RegisterType;
  adminDetails?: AuthUserCreateRequest;
}

@Module({})
export class AuthModule implements OnModuleInit {
  static forRoot({ registerType, adminDetails, ...authOptions }: AuthModuleOptions): DynamicModule {
    return {
      module: AuthModule,
      global: true,
      imports: [
        ThrottlerModule.forRoot([
          // Per IP address, on every route: 100 requests a minute.
          { name: 'default', ttl: minutes(1), limit: 100 },
          // Per email and IP address, wherever the request body names an account.
          {
            name: 'account',
            ttl: minutes(15),
            limit: 5,
            skipIf: (context) => !accountEmail(context.switchToHttp().getRequest()),
            getTracker: (req) => `${accountEmail(req)}|${normalizeIp(req.ip)}`,
          },
          {
            name: 'reauth',
            ttl: minutes(15),
            limit: 5,
            skipIf: (context: ExecutionContext): boolean => !Reflect.getMetadata(AUTH_REAUTH_KEY, context.getHandler()),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            getTracker: (req: Record<string, any>): string => req.user.id,
          },
        ]),
        AuthenticationModule.forRoot({
          ...authOptions,
          globalGuard: false,
        }),
        AuthorizationModule.forRoot({
          globalGuard: false,
        }),
        AuthConfigModule.forRoot([
          { provide: AUTH_HAS_EMAIL_VERIFICATION_KEY, useValue: !!authOptions.emailVerification },
          { provide: AUTH_ADMIN_DETAILS, useValue: adminDetails },
          { provide: AUTH_REGISTER_TYPE, useValue: registerType },
        ]),
        CredentialsModule,
        UserManagementModule,
        UserModule,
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
        { provide: APP_GUARD, useClass: AppAuthGuard },
        { provide: APP_GUARD, useClass: AuthorizationGuard },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
      ],
      controllers: [AuthController],
    };
  }

  protected readonly logger = new Logger(AuthModule.name);

  constructor(
    protected readonly userService: UserService,
    protected readonly credentialsService: CredentialsService,
    @Inject(AUTH_ADMIN_DETAILS) protected readonly adminDetails: AuthUserCreateRequest | undefined,
  ) {}

  async onModuleInit(): Promise<void> {
    const usersCount: number = await this.userService.count();

    if (usersCount) {
      return;
    }

    if (!this.adminDetails) {
      this.logger.warn('No admin details found at first startup, therefore, an admin owner could not be created');

      return;
    }

    await this.credentialsService.register({
      email: this.adminDetails.email,
      password: this.adminDetails.password,
      name: this.adminDetails.name,
      emailVerified: true,
    });
  }
}
