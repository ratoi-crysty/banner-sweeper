import { Module } from '@nestjs/common';
import { JwtAuthProvider } from './jwt-auth.provider';
import { UserModule } from '../../../../shared/user/user.module';
import { CredentialsModule } from '../../shared/credentials/credentials.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtController } from './jwt.controller';
import { RefreshTokenStore } from './refresh-token.store';
import { RefreshTokenEntity } from './refresh.entity';

@Module({
  imports: [TypeOrmModule.forFeature([RefreshTokenEntity]), UserModule, CredentialsModule],
  controllers: [JwtController],
  providers: [JwtAuthProvider, RefreshTokenStore],
})
export class JwtModule {}
