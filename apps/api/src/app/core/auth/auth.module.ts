import { Module, OnModuleInit } from '@nestjs/common';
import { SessionAuthProvider } from './providers/session-auth.provider';
import { UserModule } from '../../shared/user/user.module';
import { CredentialsService } from './services/credentials.service';
import { EmailVerificationMailer } from './mailers/email-verification.mailer';
import { PasswordResetMailer } from './mailers/password-reset.mailer';
import { JwtAuthProvider } from './providers/jwt-auth.provider';
import { AuthSessionController } from './controllers/auth-session.controller';
import { AuthMeController } from './controllers/auth-me.controller';
import { AuthEmailController } from './controllers/auth-email.controller';
import { AuthTokenController } from './controllers/auth-token.controller';
import { AuthPasswordController } from './controllers/auth-password.controller';
import { AuthMfaController } from './controllers/auth-mfa.controller';
import { AuthRegisterController } from './controllers/auth-register.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  EmailTokenEntity,
  MfaAuthenticatorEntity,
  MfaFailureEntity,
  MfaRecoveryCodeEntity,
  RefreshTokenEntity,
  SessionEntity,
} from './entities/authenticate.entities';
import { AuthenticationStore } from './store/authentication.store';
import { UserService } from '../../shared/user/user.service';

@Module({
  imports: [
    UserModule,
    TypeOrmModule.forFeature([
      SessionEntity,
      RefreshTokenEntity,
      MfaAuthenticatorEntity,
      MfaRecoveryCodeEntity,
      MfaFailureEntity,
      EmailTokenEntity,
    ]),
  ],
  providers: [
    SessionAuthProvider,
    CredentialsService,
    EmailVerificationMailer,
    PasswordResetMailer,
    JwtAuthProvider,
    AuthenticationStore,
  ],
  controllers: [
    AuthSessionController,
    AuthMeController,
    AuthEmailController,
    AuthTokenController,
    AuthPasswordController,
    AuthMfaController,
    AuthRegisterController,
  ],
})
export class AuthModule implements OnModuleInit {
  constructor(
    protected readonly userService: UserService,
    protected readonly credentialsService: CredentialsService,
  ) {}

  async onModuleInit(): Promise<void> {
    const usersCount: number = await this.userService.count();

    if (usersCount) {
      return;
    }

    const user = await this.credentialsService.register('admin@admin.com', 'Admin1234!');

    await this.userService.markAsVerified(user.id, user.email);
  }
}
