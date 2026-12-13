import { Body, ConflictException, Controller, Get, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import { Authenticate, CurrentUser, EmailVerificationService } from '@nestjs/authentication';
import {
  type AuthChangePasswordRequest,
  authChangePasswordRequestSchema,
  type AuthEmailRequest,
  type UserModel,
  UserRole,
  userSchema,
} from '@banner-sweeper/schemas';
import { UserService } from '../../shared/user/user.service';
import { UserEntity } from '../../shared/user/user.entity';
import { Can } from '@nestjs/authorization';
import { CredentialsService } from './shared/credentials/credentials.service';

@Can.Anyone()
@Controller('auth')
export class AuthController {
  constructor(
    protected readonly userService: UserService,
    protected readonly emailVerificationService: EmailVerificationService,
    protected readonly credentialsService: CredentialsService,
  ) {}

  @Authenticate({ verifiedEmail: false })
  @Get('')
  getMe(@CurrentUser({ schema: userSchema }) user: UserModel): UserModel {
    return user;
  }

  @Get('restricted')
  getMeRestricted(@CurrentUser() user: UserModel): UserModel {
    return user;
  }

  @Patch('email')
  async changeEmail(@CurrentUser('id') userId: string, @Body() body: AuthEmailRequest) {
    if (await this.userService.findByEmail(body.email)) {
      throw new ConflictException('Email already registered');
    }

    const user: UserEntity = await this.userService.updateEmail(userId, body.email);

    if (user.roles.includes(UserRole.Admin)) {
      user.emailVerified = true;

      await this.userService.markAsVerified(user.id, body.email);
    } else {
      // The new address is unverified until the customer uses this link.
      await this.emailVerificationService.send(user);
    }
    return user;
  }

  @Post('password-change')
  @HttpCode(HttpStatus.ACCEPTED)
  @Authenticate()
  async change(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authChangePasswordRequestSchema }) { oldPassword, newPassword }: AuthChangePasswordRequest,
  ): Promise<void> {
    await this.credentialsService.updatePassword(user.email, oldPassword, newPassword);
  }
}
