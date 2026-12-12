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
import { UserService } from '../../../../shared/user/user.service';

@Can(UserRolePolicy, 'admin')
@Controller('auth/invitation')
export class InvitationController {
  constructor(
    protected readonly invitationsService: InvitationsService,
    protected readonly credentialsService: CredentialsService,
    protected readonly userService: UserService,
  ) {}

  @Post()
  createInvitation(
    @Body({ schema: authInvitationCreateRequestSchema }) { email }: AuthInvitationCreateRequest,
  ): Promise<AuthInvitationModel> {
    return this.invitationsService.create(email);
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
    { email, password, invitation }: AuthInvitationCreateUserRequest,
  ): Promise<void> {
    const validInvitation: InvitationEntity | undefined = await this.invitationsService.getValidInvitation(
      email,
      invitation,
    );

    if (!validInvitation) {
      throw new UnauthorizedException('Invitation is invalid or expired!');
    }

    const user = await this.credentialsService.register(email, password);
    await this.userService.markAsVerified(user.id, user.email);
    await this.invitationsService.delete(validInvitation.id);
  }
}
