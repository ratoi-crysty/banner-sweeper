import { Module } from '@nestjs/common';
import { PasswordResetController } from './password-reset.controller';
import { PasswordResetMailer } from './password-reset.mailer';
import { UserModule } from '../../../../shared/user/user.module';

@Module({
  imports: [UserModule],
  controllers: [PasswordResetController],
  providers: [PasswordResetMailer],
})
export class PasswordResetModule {}
