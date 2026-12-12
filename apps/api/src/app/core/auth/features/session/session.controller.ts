import { Body, Controller, Delete, HttpCode, HttpStatus, Post, UnauthorizedException } from '@nestjs/common';
import { IssuedSession, Public, SignInService } from '@nestjs/authentication';
import {
  type AuthMfaVerifyRequest,
  authMfaVerifyRequestSchema,
  type AuthSessionSignInRequest,
  authSessionSignInRequestSchema,
  type AuthSessionMfaVerifyRequest,
  AuthSessionSignInResponse,
} from '@banner-sweeper/schemas';
import { UserCredentials } from '../../../../shared/user/user.types';
import { CredentialsService } from '../../shared/credentials/credentials.service';
import { UserService } from '../../../../shared/user/user.service';
import { Can } from '@nestjs/authorization';

@Can.Anyone()
@Controller('auth/session')
export class SessionController {
  constructor(
    protected readonly credentialsService: CredentialsService,
    protected readonly signInService: SignInService,
    protected readonly userService: UserService,
  ) {}

  @Public()
  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  async signIn(
    @Body({ schema: authSessionSignInRequestSchema }) { email, password }: AuthSessionSignInRequest,
  ): Promise<AuthSessionSignInResponse> {
    const credentials: UserCredentials = await this.credentialsService.getUserCredentials(email, password);

    const { session } = await this.signInService.signIn(credentials.id, { method: 'password' });

    const user = await this.userService.getItem(credentials.id);

    return { mfa: session.mfa, user };
  }

  @Delete('sign-out')
  @HttpCode(HttpStatus.ACCEPTED)
  async signOut() {
    await this.signInService.signOut();
  }

  @Public()
  @Post('mfa-verify')
  async verify(
    @Body({ schema: authMfaVerifyRequestSchema }) { code, recoveryCode }: AuthMfaVerifyRequest,
  ): Promise<AuthSessionMfaVerifyRequest> {
    const issued: IssuedSession | null = await this.signInService.completeMfa({ code, recoveryCode });

    if (!issued) {
      throw new UnauthorizedException('Invalid code');
    }

    return { mfa: issued.session.mfa };
  }
}
