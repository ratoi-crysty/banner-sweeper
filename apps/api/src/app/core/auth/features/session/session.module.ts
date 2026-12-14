import { Module } from '@nestjs/common';
import { SessionController } from './session.controller';
import { SessionProvider } from './session.provider';
import { CredentialsModule } from '../../shared/credentials/credentials.module';
import { UserModule } from '../../../../shared/user/user.module';
import { SessionsStore } from './sessions.store';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessionEntity } from './session.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SessionEntity]), UserModule, CredentialsModule],
  controllers: [SessionController],
  providers: [SessionProvider, SessionsStore],
})
export class SessionModule {}
