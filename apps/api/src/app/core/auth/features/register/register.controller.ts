import { Body, Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { CredentialsService } from '../../shared/credentials/credentials.service';
import { EmailVerificationService, Public } from '@nestjs/authentication';
import { type AuthUserCreateRequest, authUserCreateRequestSchema, type UserModel } from '@banner-sweeper/schemas';
import { Can } from '@nestjs/authorization';
import { AUTH_HAS_EMAIL_VERIFICATION_KEY } from '../../shared/auth.config';
import { hours, SkipThrottle, Throttle } from '@nestjs/throttler';

@Can.Anyone()
@Controller('auth/register')
export class RegisterController {
  constructor(
    protected readonly credentialsService: CredentialsService,
    protected readonly emailVerificationService: EmailVerificationService,
    @Inject(AUTH_HAS_EMAIL_VERIFICATION_KEY) protected readonly hasEmailVerification: boolean,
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
      emailVerified: !this.hasEmailVerification,
    });

    if (this.hasEmailVerification) {
      await this.emailVerificationService.send(user);
    }

    return user;
  }
}
