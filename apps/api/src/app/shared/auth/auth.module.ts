import { Module } from '@nestjs/common';
import { SessionAuthProvider } from './providers/session-auth.provider';
import { UserModule } from '../user/user.module';
import { CredentialsService } from './credentials.service';
import { AuthController } from './auth.controller';

@Module({
  imports: [UserModule],
  providers: [SessionAuthProvider, CredentialsService],
  controllers: [AuthController],
})
export class AuthModule {}
