import { Module } from '@nestjs/common';
import { SessionAuthProvider } from './providers/session-auth.provider';
import { UserModule } from '../../shared/user/user.module';
import { CredentialsService } from './credentials.service';
import { AuthController } from './auth.controller';
import { EmailVerificationMailer } from './mailers/email-verification.mailer';
import { PasswordResetMailer } from './mailers/password-reset.mailer';
import { JwtAuthProvider } from './providers/jwt-auth.provider';

@Module({
  imports: [UserModule],
  providers: [SessionAuthProvider, CredentialsService, EmailVerificationMailer, PasswordResetMailer, JwtAuthProvider],
  controllers: [AuthController],
})
export class AuthModule {}
