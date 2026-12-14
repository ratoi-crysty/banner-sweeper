import { BadRequestException, Body, ConflictException, Controller, HttpCode, Post } from '@nestjs/common';
import { Authenticate, CurrentUser, EmailVerificationService, Public } from '@nestjs/authentication';
import {
  type AuthVerifyEmailRequest,
  authVerifyEmailRequestSchema,
  type AuthVerifyEmailResponse,
} from '@banner-sweeper/schemas';
import { UserEntity } from '../../../../shared/user/user.entity';
import { Can } from '@nestjs/authorization';

@Can.Anyone()
@Controller('auth/email-verification')
export class EmailVerificationController {
  constructor(protected readonly emailVerificationService: EmailVerificationService) {}

  // Called by the page the link opens, which POSTs the token from its URL.
  @Public()
  @Post('verify')
  @HttpCode(200)
  async verify(
    @Body({ schema: authVerifyEmailRequestSchema }) { token }: AuthVerifyEmailRequest,
  ): Promise<AuthVerifyEmailResponse> {
    const verified = await this.emailVerificationService.verify(token);

    if (!verified) {
      throw new BadRequestException('Invalid or expired link');
    }
    return { email: verified.email, emailVerified: true };
  }

  // "Send the link again", to the signed-in customer's current address.
  @Authenticate({ verifiedEmail: false })
  @Post('resend-verification')
  @HttpCode(202)
  async resendVerification(@CurrentUser() user: UserEntity) {
    if (user.emailVerified) {
      throw new ConflictException('Email address already verified');
    }
    await this.emailVerificationService.send(user);
  }
}
