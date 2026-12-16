import { Body, Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { CredentialsService } from '../../shared/credentials/credentials.service';
import { EmailVerificationService, Public } from '@nestjs/authentication';
import { type AuthUserCreateRequest, authUserCreateRequestSchema, type UserModel } from '@banner-sweeper/schemas';
import { Can } from '@nestjs/authorization';
import { hours, SkipThrottle, Throttle } from '@nestjs/throttler';
import { AUTH_CONFIG_KEY } from '../../shared/config/auth-config.consts';
import type { AuthModuleConfig } from '../../shared/config/auth-config.types';

@Can.Anyone()
@Controller('auth/register')
export class RegisterController {
  constructor(
    protected readonly credentialsService: CredentialsService,
    protected readonly emailVerificationService: EmailVerificationService,
    @Inject(AUTH_CONFIG_KEY) protected readonly config: AuthModuleConfig,
  ) {}

  @SkipThrottle({ account: true })
  @Throttle({ default: { limit: 10, ttl: hours(1) } })
  @Public()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body({ schema: authUserCreateRequestSchema }) { email, name, password }: AuthUserCreateRequest,
  ): Promise<UserModel> {
    const user = await this.credentialsService.register({
      email,
      name,
      password,
      emailVerified: !this.config.emailVerification,
    });

    if (this.config.emailVerification) {
      await this.emailVerificationService.send(user);
    }

    return user;
  }
}
