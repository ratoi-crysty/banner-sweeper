import { Module } from '@nestjs/common';
import { RegisterController } from './register.controller';
import { CredentialsModule } from '../../shared/credentials/credentials.module';

@Module({
  imports: [CredentialsModule],
  controllers: [RegisterController],
})
export class RegisterModule {}
