import { BadRequestException, Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Authenticate, CurrentUser, PasswordResetResult, PasswordResetService, Public } from '@nestjs/authentication';
import {
  type AuthChangePasswordRequest,
  authChangePasswordRequestSchema,
  type AuthEmailRequest,
  authEmailRequestSchema,
  type AuthResetPasswordRequest,
  authResetPasswordRequestSchema,
  type AuthSessionMfaVerifyRequest,
} from '@banner-sweeper/schemas';
import { UserEntity } from '../../../shared/user/user.entity';
import { CredentialsService } from '../shared/credentials/credentials.service';
import { Can } from '@nestjs/authorization';

@Can.Anyone()
@Controller('auth/password')
export class AuthPasswordController {
  constructor(
    protected readonly passwordResetService: PasswordResetService,
    protected readonly credentialsService: CredentialsService,
  ) {}

  @Public()
  @Post('forgot')
  @HttpCode(HttpStatus.CREATED)
  forgot(@Body({ schema: authEmailRequestSchema }) { email }: AuthEmailRequest): void {
    this.passwordResetService.request(email);
  }

  @Public()
  @Post('reset')
  @HttpCode(HttpStatus.ACCEPTED)
  async reset(
    @Body({ schema: authResetPasswordRequestSchema }) { token, password }: AuthResetPasswordRequest,
  ): Promise<AuthSessionMfaVerifyRequest> {
    const result: PasswordResetResult | null = await this.passwordResetService.reset(token, password, { signIn: true });

    if (!result) {
      throw new BadRequestException('Invalid or expired link');
    }

    return { mfa: result.signedIn?.session.mfa };
  }

  @Post('change')
  @HttpCode(HttpStatus.ACCEPTED)
  @Authenticate()
  async change(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authChangePasswordRequestSchema }) { oldPassword, newPassword }: AuthChangePasswordRequest,
  ): Promise<void> {
    await this.credentialsService.updatePassword(user.email, oldPassword, newPassword);
  }
}
