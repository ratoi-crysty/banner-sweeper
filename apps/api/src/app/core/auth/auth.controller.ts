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
import {
  Authenticate,
  CurrentSession,
  CurrentUser,
  EmailVerificationService,
  IssuedSession,
  MfaService,
  MfaState,
  PasswordResetResult,
  PasswordResetService,
  Public,
  type SessionRecord,
  SessionService,
  SignInService,
  TokenPair,
  TokenService,
} from '@nestjs/authentication';
import {
  type AuthEmailRequest,
  authEmailRequestSchema,
  type AuthMfaConfirmResponse,
  authMfaConfirmResponseSchema,
  type AuthMfaDisableRequest,
  authMfaDisableRequestSchema,
  type AuthMfaEnrollResponse,
  type AuthMfaVerifyRequest,
  authMfaVerifyRequestSchema,
  type AuthTokenRefreshRequest,
  authTokenRefreshRequestSchema,
  type AuthResetPasswordRequest,
  authResetPasswordRequestSchema,
  type AuthSignInRequest,
  authSignInRequestSchema,
  type AuthSignInResponse,
  type AuthSignUpRequest,
  authSignUpRequestSchema,
  type AuthTokenIssueRequest,
  authTokenIssueRequestSchema,
  type AuthVerifyEmailRequest,
  authVerifyEmailRequestSchema,
  type AuthVerifyEmailResponse,
  type UserModel,
  userSchema,
} from '@banner-sweeper/schemas';
import { UserEntity } from '../../shared/user/user.entity';
import { UserCredentials } from '../../shared/user/user.types';

@Controller('auth')
export class AuthController {
  constructor(
    protected readonly credentialsService: CredentialsService,
    protected readonly signInService: SignInService,
    protected readonly emailVerificationService: EmailVerificationService,
    protected readonly passwordResetService: PasswordResetService,
    protected readonly tokenService: TokenService,
    protected readonly mfaService: MfaService,
    protected readonly sessionService: SessionService,
  ) {}

  @Public()
  @Post('sign-up')
  @HttpCode(HttpStatus.CREATED)
  async signUp(@Body({ schema: authSignUpRequestSchema }) { email, password }: AuthSignUpRequest): Promise<UserModel> {
    const user = await this.credentialsService.register(email, password);

    await this.signInService.signIn(user.id, { method: 'password' });
    await this.emailVerificationService.send(user);

    return user;
  }

  @Public()
  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  async signIn(
    @Body({ schema: authSignInRequestSchema }) { email, password }: AuthSignInRequest,
  ): Promise<AuthSignInResponse> {
    const user: UserCredentials = await this.getUserCredentials(email, password);

    const { session } = await this.signInService.signIn(user.id, { method: 'password' });

    return { mfa: session.mfa };
  }

  @Authenticate({ mfa: false, verifiedEmail: false })
  @Get('me')
  getMe(@CurrentUser({ schema: userSchema }) user: UserModel): UserModel {
    return user;
  }

  @Get('me-restricted')
  getMeRestricted(@CurrentUser() user: UserModel): UserModel {
    return user;
  }

  // Called by the page the link opens, which POSTs the token from its URL.
  @Public()
  @Post('email/verify')
  @HttpCode(200)
  async emailVerify(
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
  @Post('email/resend-verification')
  @HttpCode(202)
  async emailResendVerification(@CurrentUser() user: UserEntity) {
    if (user.emailVerified) {
      throw new ConflictException('Email address already verified');
    }
    await this.emailVerificationService.send(user);
  }

  @Public()
  @Post('password/forgot')
  @HttpCode(HttpStatus.ACCEPTED)
  passwordForgot(@Body({ schema: authEmailRequestSchema }) { email }: AuthEmailRequest): void {
    this.passwordResetService.request(email);
  }

  @Public()
  @Post('password/reset')
  @HttpCode(HttpStatus.ACCEPTED)
  async passwordReset(
    @Body({ schema: authResetPasswordRequestSchema }) { token, password }: AuthResetPasswordRequest,
  ): Promise<AuthSignInResponse> {
    const result: PasswordResetResult | null = await this.passwordResetService.reset(token, password, { signIn: true });

    if (!result) {
      throw new BadRequestException('Invalid or expired link');
    }

    return { mfa: result.signedIn?.session.mfa };
  }

  @Public()
  @Post('token/issue')
  async tokenIssue(
    @Body({ schema: authTokenIssueRequestSchema }) { email, password, recoveryCode, code }: AuthTokenIssueRequest,
  ): Promise<TokenPair> {
    const user: UserCredentials = await this.getUserCredentials(email, password);

    return this.tokenService.issue(user.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
      secondFactor: { recoveryCode, code },
    });
  }

  @Public()
  @Post('token/refresh')
  async tokenRefresh(
    @Body({ schema: authTokenRefreshRequestSchema }) { refreshToken }: AuthTokenRefreshRequest,
  ): Promise<TokenPair> {
    return this.tokenService.refresh(refreshToken);
  }

  @Post('mfa/enroll')
  mfaEnroll(@CurrentUser() user: UserEntity): Promise<AuthMfaEnrollResponse> {
    return this.mfaService.enroll(user.id, user.email);
  }

  @Authenticate({ mfa: true })
  @Post('mfa/replace')
  mfaReplace(@CurrentUser() user: UserEntity): Promise<AuthMfaEnrollResponse> {
    return this.mfaService.enroll(user.id, user.email, { replace: true });
  }

  @Post('mfa/confirm')
  async mfaConfirm(
    @CurrentUser() user: UserEntity,
    @Body({ schema: authMfaConfirmResponseSchema }) { code }: AuthMfaConfirmResponse,
  ): Promise<string[]> {
    const confirmed = await this.signInService.confirmMfa(user.id, code);

    if (!confirmed) {
      throw new UnauthorizedException('Invalid code');
    }

    return this.mfaService.generateRecoveryCodes(user.id);
  }

  @Public()
  @Post('mfa/verify')
  async verify(
    @Body({ schema: authMfaVerifyRequestSchema }) { code, recoveryCode }: AuthMfaVerifyRequest,
  ): Promise<AuthSignInResponse> {
    const issued: IssuedSession | null = await this.signInService.completeMfa({ code, recoveryCode });

    if (!issued) {
      throw new UnauthorizedException('Invalid code');
    }

    return { mfa: issued.session.mfa };
  }

  @Authenticate({ mfa: true })
  @Post('mfa/disable')
  @HttpCode(HttpStatus.ACCEPTED)
  async mfaDisable(
    @CurrentUser() user: UserEntity,
    @CurrentSession() session: SessionRecord,
    @Body({ schema: authMfaDisableRequestSchema }) { code }: AuthMfaDisableRequest,
  ) {
    const verifyStatus: boolean = await this.mfaService.verifyTotp(user.id, code);

    if (!verifyStatus) {
      throw new UnauthorizedException('Invalid code');
    }

    await this.mfaService.disable(user.id);
    await this.sessionService.revokeAll(user.id, { except: session.id });
    await this.tokenService.revokeAll(user.id);
  }

  protected mfaRequired(mfa?: MfaState): boolean {
    return mfa === 'pending';
  }

  protected async getUserCredentials(email: string, password: string): Promise<UserCredentials> {
    const user: UserCredentials | undefined = await this.credentialsService.verify(email, password);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return user;
  }
}
