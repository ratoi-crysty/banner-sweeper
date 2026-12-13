import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailTokenEntity } from './email-token.entity';
import { EmailTokenStore } from './email-token.store';
import { UserModule } from '../../../../shared/user/user.module';

@Module({
  imports: [TypeOrmModule.forFeature([EmailTokenEntity]), UserModule],
  providers: [EmailTokenStore],
})
export class EmailTokenModules {}
