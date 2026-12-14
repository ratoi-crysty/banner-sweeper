import { Module } from '@nestjs/common';
import { UserManagementController } from './user-management.controller';
import { UserModule } from '../../../../shared/user/user.module';
import { CredentialsModule } from '../../shared/credentials/credentials.module';

@Module({
  imports: [UserModule, CredentialsModule],
  controllers: [UserManagementController],
})
export class UserManagementModule {}
