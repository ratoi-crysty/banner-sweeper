import { Module } from '@nestjs/common';
import { SessionAuthProvider } from './providers/session-auth.provider';
import { UserModule } from '../../shared/user/user.module';
import { CredentialsService } from './credentials.service';
import { AuthController } from './auth.controller';
import { EmailVerificationMailer } from './mailers/email-verification.mailer';
import { PasswordResetMailer } from './mailers/password-reset.mailer';

@Module({
  imports: [UserModule],
  providers: [SessionAuthProvider, CredentialsService, EmailVerificationMailer, PasswordResetMailer],
  controllers: [AuthController],
})
export class AuthModule {}
