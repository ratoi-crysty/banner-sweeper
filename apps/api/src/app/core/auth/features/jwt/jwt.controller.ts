import { Body, Controller, Post } from '@nestjs/common';
import { Public, TokenPair, TokenService } from '@nestjs/authentication';
import {
  type AuthTokenIssueRequest,
  authTokenIssueRequestSchema,
  type AuthTokenRefreshRequest,
  authTokenRefreshRequestSchema,
} from '@banner-sweeper/schemas';
import { UserCredentials } from '../../../../shared/user/user.types';
import { CredentialsService } from '../../shared/credentials/credentials.service';
import { Can } from '@nestjs/authorization';

@Can.Anyone()
@Controller('auth/token')
export class JwtController {
  constructor(
    protected readonly credentialsService: CredentialsService,
    protected readonly tokenService: TokenService,
  ) {}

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
}
