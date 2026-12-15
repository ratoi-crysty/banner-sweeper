import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Post, UnauthorizedException } from '@nestjs/common';
import { UserRolePolicy } from '../../policies/user-role.policy';
import { Can } from '@nestjs/authorization';
import { InvitationsService } from './invitations.service';
import { CredentialsService } from '../../shared/credentials/credentials.service';
import { Public } from '@nestjs/authentication';
import {
  type AuthInvitationCreateRequest,
  authInvitationCreateRequestSchema,
  type AuthInvitationCreateUserRequest,
  authInvitationCreateUserRequestSchema,
  type AuthInvitationModel,
  type IdParams,
  idParamsSchema,
} from '@banner-sweeper/schemas';
import { InvitationEntity } from './invitation.entity';
import { invitationEntitySchema } from './invitation.schemas';

@Can(UserRolePolicy, 'admin')
@Controller('auth/invitation')
export class InvitationController {
  constructor(
    protected readonly invitationsService: InvitationsService,
    protected readonly credentialsService: CredentialsService,
  ) {}

  @Post()
  async createInvitation(
    @Body({ schema: authInvitationCreateRequestSchema }) { email }: AuthInvitationCreateRequest,
  ): Promise<AuthInvitationModel> {
    const invitation: InvitationEntity = await this.invitationsService.create(email);

    // TODO: Email the invitation

    return invitationEntitySchema.encode(invitation);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param({ schema: idParamsSchema }) { id }: IdParams) {
    await this.invitationsService.delete(id);
  }

  @Public()
  @Post('user')
  @HttpCode(HttpStatus.CREATED)
  async createUser(
    @Body({ schema: authInvitationCreateUserRequestSchema })
    { email, name, password, invitation }: AuthInvitationCreateUserRequest,
  ): Promise<void> {
    const validInvitation: InvitationEntity | undefined = await this.invitationsService.getValidInvitation(
      email,
      invitation,
    );

    if (!validInvitation) {
      throw new UnauthorizedException('Invitation is invalid or expired!');
    }

    await this.credentialsService.register({ email, password, name, emailVerified: true });
    await this.invitationsService.delete(validInvitation.id);
  }
}
