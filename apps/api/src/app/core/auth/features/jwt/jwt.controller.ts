import { Body, Controller, Delete, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CurrentUser, Public, TokenPair, TokenService } from '@nestjs/authentication';
import {
  type AuthTokenIssueRequest,
  authTokenIssueRequestSchema,
  type AuthTokenRefreshRequest,
  authTokenRefreshRequestSchema,
} from '@banner-sweeper/schemas';
import { UserCredentials } from '../../../../shared/user/user.types';
import { CredentialsService } from '../../shared/credentials/credentials.service';
import { Can } from '@nestjs/authorization';
import { UserEntity } from '../../../../shared/user/user.entity';
import { minutes, Throttle } from '@nestjs/throttler';

@Can.Anyone()
@Controller('auth/token')
export class JwtController {
  constructor(
    protected readonly credentialsService: CredentialsService,
    protected readonly tokenService: TokenService,
  ) {}

  @Throttle({
    default: { limit: 30, ttl: minutes(15) },
    account: { limit: 5, ttl: minutes(15) },
  })
  @Public()
  @Post('issue')
  async issue(
    @Body({ schema: authTokenIssueRequestSchema }) { email, password, recoveryCode, code }: AuthTokenIssueRequest,
  ): Promise<TokenPair> {
    const user: UserCredentials = await this.credentialsService.getUserCredentials(email, password);

    return this.tokenService.issue(user.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
      secondFactor: { recoveryCode, code },
    });
  }

  @Public()
  @Post('refresh')
  async refresh(
    @Body({ schema: authTokenRefreshRequestSchema }) { refreshToken }: AuthTokenRefreshRequest,
  ): Promise<TokenPair> {
    return this.tokenService.refresh(refreshToken);
  }

  @Public()
  @Delete('revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revoke(
    @Body({ schema: authTokenRefreshRequestSchema }) { refreshToken }: AuthTokenRefreshRequest,
  ): Promise<void> {
    await this.tokenService.revoke(refreshToken);
  }

  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete('revoke-all')
  async revokeAll(@CurrentUser() user: UserEntity) {
    await this.tokenService.revokeAll(user.id);
  }
}
