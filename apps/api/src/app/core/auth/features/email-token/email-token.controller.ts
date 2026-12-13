import { BadRequestException, Body, ConflictException, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  Authenticate,
  CurrentUser,
  EmailVerificationService,
  PasswordResetResult,
  PasswordResetService,
  Public,
} from '@nestjs/authentication';
import {
  type AuthEmailRequest,
  authEmailRequestSchema,
  type AuthResetPasswordRequest,
  authResetPasswordRequestSchema,
  type AuthSessionMfaVerifyRequest,
  type AuthVerifyEmailRequest,
  authVerifyEmailRequestSchema,
  type AuthVerifyEmailResponse,
} from '@banner-sweeper/schemas';
import { UserEntity } from '../../../../shared/user/user.entity';
import { Can } from '@nestjs/authorization';

@Can.Anyone()
@Controller('auth/email-token')
export class EmailTokenController {
  constructor(
    protected readonly emailVerificationService: EmailVerificationService,
    protected readonly passwordResetService: PasswordResetService,
  ) {}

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
