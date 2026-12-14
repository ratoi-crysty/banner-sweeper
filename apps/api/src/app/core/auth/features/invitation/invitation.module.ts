import { Module } from '@nestjs/common';
import { InvitationController } from './invitation.controller';
import { InvitationsService } from './invitations.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvitationEntity } from './invitation.entity';
import { CredentialsModule } from '../../shared/credentials/credentials.module';

@Module({
  imports: [TypeOrmModule.forFeature([InvitationEntity]), CredentialsModule],
  controllers: [InvitationController],
  providers: [InvitationsService],
})
export class InvitationModule {}
