import { Module } from '@nestjs/common';
import { EmailVerificationController } from './email-verification.controller';
import { EmailVerificationMailer } from './email-verification.mailer';
import { UserModule } from '../../../../shared/user/user.module';

@Module({
  imports: [UserModule],
  controllers: [EmailVerificationController],
  providers: [EmailVerificationMailer],
})
export class EmailVerificationModule {}
