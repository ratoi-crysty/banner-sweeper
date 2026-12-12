import { Module } from '@nestjs/common';
import { CredentialsService } from './credentials.service';
import { UserModule } from '../../../../shared/user/user.module';

@Module({
  imports: [UserModule],
  providers: [CredentialsService],
  exports: [CredentialsService],
})
export class CredentialsModule {}
