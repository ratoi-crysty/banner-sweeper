import { BadRequestException, Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { PasswordResetResult, PasswordResetService, Public } from '@nestjs/authentication';
import {
  type AuthEmailRequest,
  authEmailRequestSchema,
  type AuthResetPasswordRequest,
  authResetPasswordRequestSchema,
  type AuthSessionMfaVerifyRequest,
} from '@banner-sweeper/schemas';
import { minutes, Throttle } from '@nestjs/throttler';
import { accountEmail } from '../../shared/auth.utils';
import { Can } from '@nestjs/authorization';

@Can.Anyone()
@Controller('password-reset')
export class PasswordResetController {
  constructor(protected readonly passwordResetService: PasswordResetService) {}

  @Throttle({
    default: { limit: 10, ttl: minutes(15) },
    // Per address, from any IP address.
    account: { limit: 3, ttl: minutes(15), getTracker: accountEmail },
  })
  @Public()
  @Post('forgot')
  @HttpCode(HttpStatus.CREATED)
  forgot(@Body({ schema: authEmailRequestSchema }) { email }: AuthEmailRequest): void {
    this.passwordResetService.request(email);
  }

  @Public()
  @Post('update')
  @HttpCode(HttpStatus.ACCEPTED)
  async update(
    @Body({ schema: authResetPasswordRequestSchema }) { token, password }: AuthResetPasswordRequest,
  ): Promise<AuthSessionMfaVerifyRequest> {
    const result: PasswordResetResult | null = await this.passwordResetService.reset(token, password, { signIn: true });

    if (!result) {
      throw new BadRequestException('Invalid or expired link');
    }

    return { mfa: result.signedIn?.session.mfa };
  }
}
