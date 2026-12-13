import { Module } from '@nestjs/common';
import { MfaStore } from './mfa.store';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MfaAuthenticatorEntity } from './mfa-authenticator.entity';
import { MfaRecoveryCodeEntity } from './mfa-recovery-code.entity';
import { MfaFailureEntity } from './mfa-failure.entity';
import { MfaController } from './mfa.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([MfaAuthenticatorEntity, MfaAuthenticatorEntity, MfaRecoveryCodeEntity, MfaFailureEntity]),
  ],
  controllers: [MfaController],
  providers: [MfaStore],
})
export class MfaModule {}
