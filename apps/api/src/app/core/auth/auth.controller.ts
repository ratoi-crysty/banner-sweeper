import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { CredentialsService } from './credentials.service';
import { CurrentUser, EmailVerificationService, Public, SignInService } from '@nestjs/authentication';
import {
  type AuthSignInRequestDto,
  authSignInRequestSchema,
  type AuthSignUpRequestDto,
  authSignUpRequestSchema,
  AuthSignUpResponseDto,
  type AuthVerifyEmailRequest,
  authVerifyEmailRequestSchema,
  type AuthVerifyEmailResponse,
  type UserModel,
} from '@banner-sweeper/schemas';
import { UserEntity } from '../../shared/user/user.entity';

@Controller('auth')
export class AuthController {
  constructor(
    protected credentialsService: CredentialsService,
    protected readonly signInService: SignInService,
    protected readonly emailVerificationService: EmailVerificationService,
  ) {}

  @Public()
  @Post('sign-up')
  @HttpCode(HttpStatus.CREATED)
  async signUp(
    @Body({ schema: authSignUpRequestSchema }) { email, password }: AuthSignUpRequestDto,
  ): Promise<UserModel> {
    const user = await this.credentialsService.register(email, password);

    await this.signInService.signIn(user.id, { method: 'password' });
    await this.emailVerificationService.send(user);

    return user;
  }

  @Public()
  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  async signIn(
    @Body({ schema: authSignInRequestSchema }) { email, password }: AuthSignInRequestDto,
  ): Promise<AuthSignUpResponseDto> {
    const user = await this.credentialsService.verify(email, password);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { session } = await this.signInService.signIn(user.id, { method: 'password' });

    return { mfaRequired: session.mfa === 'pending' };
  }

  @Get('me')
  getMe(@CurrentUser() user: UserEntity): UserModel {
    return user;
  }

  // Called by the page the link opens, which POSTs the token from its URL.
  @Public()
  @Post('email/verify')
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
  @Post('email/verification')
  @HttpCode(202)
  async resend(@CurrentUser() user: UserEntity) {
    if (user.emailVerified) {
      throw new ConflictException('Email address already verified');
    }
    await this.emailVerificationService.send(user);
  }
}
