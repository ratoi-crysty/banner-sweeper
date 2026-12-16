import { Body, Controller, Delete, ForbiddenException, Get, HttpCode, HttpStatus, Inject, Patch } from '@nestjs/common';
import { Authenticate, CurrentUser, EmailVerificationService } from '@nestjs/authentication';
import {
  type AuthChangeEmailRequest,
  authChangeEmailRequestSchema,
  type AuthChangePasswordRequest,
  authChangePasswordRequestSchema,
  type AuthDeleteAccountRequest,
  authDeleteAccountRequestSchema,
  type UserModel,
  userSchema,
} from '@banner-sweeper/schemas';
import { UserEntity } from '../../shared/user/user.entity';
import { Can } from '@nestjs/authorization';
import { CredentialsService } from './shared/credentials/credentials.service';
import { UserCredentials } from '../../shared/user/user.types';
import { Reauth } from './decorators/reauth.decorator';
import { AUTH_CONFIG_KEY } from './shared/config/auth-config.consts';
import type { AuthModuleConfig } from './shared/config/auth-config.types';

@Can.Anyone()
@Controller('auth')
export class AuthController {
  constructor(
    protected readonly emailVerificationService: EmailVerificationService,
    protected readonly credentialsService: CredentialsService,
    @Inject(AUTH_CONFIG_KEY) protected readonly config: AuthModuleConfig,
  ) {}

  @Authenticate({ verifiedEmail: false })
  @Get('me')
  getMe(@CurrentUser({ schema: userSchema }) user: UserModel): UserModel {
    return user;
  }

  @Reauth()
  @Patch('email')
  async changeEmail(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authChangeEmailRequestSchema }) body: AuthChangeEmailRequest,
  ): Promise<void> {
    await this.assertPasswordValidation(user.email, body.password);

    await this.credentialsService.updateEmail(user.id, body.email, !this.config.emailVerification);

    if (this.config.emailVerification) {
      // The new address is unverified until the customer uses this link.
      await this.emailVerificationService.send({ id: user.id, email: body.email });
    }
  }

  @Reauth()
  @Patch('password')
  async change(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authChangePasswordRequestSchema }) { oldPassword, newPassword }: AuthChangePasswordRequest,
  ): Promise<void> {
    await this.assertPasswordValidation(user.email, oldPassword);
    await this.credentialsService.updatePassword(user.id, newPassword);
  }

  @Reauth()
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authDeleteAccountRequestSchema }) { password }: AuthDeleteAccountRequest,
  ): Promise<void> {
    await this.assertPasswordValidation(user.email, password);
    await this.credentialsService.deleteUser(user.id);
  }

  protected async assertPasswordValidation(email: string, password: string): Promise<void> {
    const verifyStatus: UserCredentials | undefined = await this.credentialsService.verify(email, password);

    if (!verifyStatus) {
      throw new ForbiddenException('Invalid password!');
    }
  }
}
