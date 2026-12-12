import { Module } from '@nestjs/common';
import { SessionController } from './session.controller';
import { SessionProvider } from './session.provider';
import { CredentialsModule } from '../../shared/credentials/credentials.module';
import { UserModule } from '../../../../shared/user/user.module';

@Module({
  imports: [UserModule, CredentialsModule],
  controllers: [SessionController],
  providers: [SessionProvider],
})
export class SessionModule {}
