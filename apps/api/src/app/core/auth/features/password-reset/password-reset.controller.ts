import { BadRequestException, Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { PasswordResetResult, PasswordResetService, Public } from '@nestjs/authentication';
import {
  type AuthEmailRequest,
  authEmailRequestSchema,
  type AuthResetPasswordRequest,
  authResetPasswordRequestSchema,
  type AuthSessionMfaVerifyRequest,
} from '@banner-sweeper/schemas';

@Controller('password-reset')
export class PasswordResetController {
  constructor(protected readonly passwordResetService: PasswordResetService) {}

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.CREATED)
  forgot(@Body({ schema: authEmailRequestSchema }) { email }: AuthEmailRequest): void {
    this.passwordResetService.request(email);
  }

  @Public()
  @Post('password-reset')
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
}
