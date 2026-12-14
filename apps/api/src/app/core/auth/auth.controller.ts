import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Patch,
  UnauthorizedException,
} from '@nestjs/common';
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
import { AUTH_HAS_EMAIL_VERIFICATION_KEY } from './shared/auth.config';
import { UserCredentials } from '../../shared/user/user.types';
import { minutes, Throttle } from '@nestjs/throttler';

@Can.Anyone()
@Controller('auth')
export class AuthController {
  constructor(
    protected readonly emailVerificationService: EmailVerificationService,
    protected readonly credentialsService: CredentialsService,
    @Inject(AUTH_HAS_EMAIL_VERIFICATION_KEY) protected readonly hasEmailFunctionality: boolean,
  ) {}

  @Authenticate({ verifiedEmail: false })
  @Get('me')
  getMe(@CurrentUser({ schema: userSchema }) user: UserModel): UserModel {
    return user;
  }

  @Patch('email')
  async changeEmail(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authChangeEmailRequestSchema }) body: AuthChangeEmailRequest,
  ) {
    const verifyStatus: UserCredentials | undefined = await this.credentialsService.verify(user.email, body.password);

    if (!verifyStatus) {
      throw new UnauthorizedException('Invalid password!');
    }

    await this.credentialsService.updateEmail(user.id, body.email, !this.hasEmailFunctionality);

    if (this.hasEmailFunctionality) {
      // The new address is unverified until the customer uses this link.
      await this.emailVerificationService.send({ id: user.id, email: body.email });
    }

    return user;
  }

  @Throttle({
    default: { limit: 5, ttl: minutes(15) },
  })
  @Patch('password')
  async change(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authChangePasswordRequestSchema }) { oldPassword, newPassword }: AuthChangePasswordRequest,
  ): Promise<void> {
    const verifyStatus: UserCredentials | undefined = await this.credentialsService.verify(user.email, oldPassword);

    if (!verifyStatus) {
      throw new UnauthorizedException('Invalid password!');
    }

    await this.credentialsService.updatePassword(user.id, newPassword);
  }

  @Throttle({
    default: { limit: 5, ttl: minutes(15) },
  })
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authDeleteAccountRequestSchema }) { password }: AuthDeleteAccountRequest,
  ): Promise<void> {
    const verifyStatus: UserCredentials | undefined = await this.credentialsService.verify(user.email, password);

    if (!verifyStatus) {
      throw new UnauthorizedException('Invalid password!');
    }

    await this.credentialsService.deleteUser(user.id);
  }
}
