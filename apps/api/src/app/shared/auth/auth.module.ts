import { Module } from '@nestjs/common';
import { SessionAuthService } from './providers/session-auth.service';
import { UserModule } from '../user/user.module';

@Module({
  imports: [UserModule],
  providers: [SessionAuthService],
})
export class AuthModule {}
