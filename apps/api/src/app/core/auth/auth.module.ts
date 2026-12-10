import { Module } from '@nestjs/common';
import { SessionAuthProvider } from './providers/session-auth.provider';
import { UserModule } from '../../shared/user/user.module';
import { CredentialsService } from './credentials.service';
import { AuthController } from './auth.controller';
import { MailModule } from '@nestjs/mail';

@Module({
  imports: [UserModule, MailModule],
  providers: [SessionAuthProvider, CredentialsService],
  controllers: [AuthController],
})
export class AuthModule {}
