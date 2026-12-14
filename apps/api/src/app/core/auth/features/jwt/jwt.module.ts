import { Module } from '@nestjs/common';
import { JwtAuthProvider } from './jwt-auth.provider';
import { UserModule } from '../../../../shared/user/user.module';
import { CredentialsModule } from '../../shared/credentials/credentials.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessionEntity } from '../session/session.entity';
import { JwtController } from './jwt.controller';

@Module({
  controllers: [JwtController],
  imports: [TypeOrmModule.forFeature([SessionEntity]), UserModule, CredentialsModule],
  providers: [JwtAuthProvider],
})
export class JwtModule {}
