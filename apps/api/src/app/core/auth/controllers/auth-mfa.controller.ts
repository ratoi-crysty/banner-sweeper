import { Body, Controller, HttpCode, HttpStatus, Post, UnauthorizedException } from '@nestjs/common';
import {
  Authenticate,
  CurrentSession,
  CurrentUser,
  MfaService,
  type SessionRecord,
  SessionService,
  SignInService,
  TokenService,
} from '@nestjs/authentication';
import {
  type AuthMfaConfirmResponse,
  authMfaConfirmResponseSchema,
  type AuthMfaDisableRequest,
  authMfaDisableRequestSchema,
  type AuthMfaEnrollResponse,
} from '@banner-sweeper/schemas';
import { UserEntity } from '../../../shared/user/user.entity';
import { Can } from '@nestjs/authorization';

@Can.Anyone()
@Controller('auth/mfa')
export class AuthMfaController {
  constructor(
    protected readonly tokenService: TokenService,
    protected readonly mfaService: MfaService,
    protected readonly sessionService: SessionService,
    protected readonly signInService: SignInService,
  ) {}

  @Post('enroll')
  mfaEnroll(@CurrentUser() user: UserEntity): Promise<AuthMfaEnrollResponse> {
    return this.mfaService.enroll(user.id, user.email);
  }

  @Authenticate({ mfa: true })
  @Post('replace')
  mfaReplace(@CurrentUser() user: UserEntity): Promise<AuthMfaEnrollResponse> {
    return this.mfaService.enroll(user.id, user.email, { replace: true });
  }

  @Post('confirm')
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

  @Authenticate({ mfa: true })
  @Post('disable')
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
}
