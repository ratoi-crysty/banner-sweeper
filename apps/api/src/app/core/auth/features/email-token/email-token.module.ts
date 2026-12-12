import { Module } from '@nestjs/common';
import { EmailTokenController } from './email-token.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailTokenEntity } from './email-token.entity';
import { EmailTokenStore } from './email-token.store';
import { EmailVerificationMailer } from './mailers/email-verification.mailer';
import { PasswordResetMailer } from './mailers/password-reset.mailer';
import { UserModule } from '../../../../shared/user/user.module';

@Module({
  controllers: [EmailTokenController],
  imports: [TypeOrmModule.forFeature([EmailTokenEntity]), UserModule],
  providers: [EmailTokenStore, EmailVerificationMailer, PasswordResetMailer],
})
export class EmailTokenModules {}
