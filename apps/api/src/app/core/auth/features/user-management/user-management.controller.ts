import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { UserService } from '../../../../shared/user/user.service';
import { Can } from '@nestjs/authorization';
import { UserRolePolicy } from '../../policies/user-role.policy';
import {
  type AuthEmailRequest,
  authEmailRequestSchema,
  type AuthUserCreateRequest,
  authUserCreateRequestSchema,
  type AuthUserManagementUpdatedPasswordRequest,
  authUserManagementUpdatedPasswordRequestSchema,
  type IdParams,
  idParamsSchema,
  type PaginationQuery,
  paginationQuerySchema,
} from '@banner-sweeper/schemas';
import { CredentialsService } from '../../shared/credentials/credentials.service';
import { UserEntity } from '../../../../shared/user/user.entity';

@Can(UserRolePolicy, 'admin')
@Controller('auth/user-management')
export class UserManagementController {
  constructor(
    protected readonly userService: UserService,
    protected readonly credentialsService: CredentialsService,
  ) {}

  @Get()
  getUsers(@Query({ schema: paginationQuerySchema }) { page, itemsPerPage }: PaginationQuery): Promise<UserEntity[]> {
    return this.userService.getList(page, itemsPerPage);
  }

  @Post()
  async create(
    @Body({ schema: authUserCreateRequestSchema }) { email, name, password }: AuthUserCreateRequest,
  ): Promise<UserEntity> {
    const { id } = await this.credentialsService.register({ name, emailVerified: true, password, email });

    // This is to prevent secrets from being exposed or manually filtered
    return this.userService.getItem(id);
  }

  @Patch(':id/email')
  async updateEmail(
    @Param({ schema: idParamsSchema }) { id }: IdParams,
    @Body({ schema: authEmailRequestSchema }) { email }: AuthEmailRequest,
  ) {
    await this.credentialsService.updateEmail(id, email, true);
  }

  @Patch(':id/password')
  @HttpCode(HttpStatus.ACCEPTED)
  async updatePassword(
    @Param({ schema: idParamsSchema }) { id }: IdParams,
    @Body({ schema: authUserManagementUpdatedPasswordRequestSchema })
    { password }: AuthUserManagementUpdatedPasswordRequest,
  ): Promise<void> {
    await this.credentialsService.updatePassword(id, password);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.ACCEPTED)
  async delete(@Param({ schema: idParamsSchema }) { id }: IdParams): Promise<void> {
    await this.credentialsService.deleteUser(id);
  }
}
