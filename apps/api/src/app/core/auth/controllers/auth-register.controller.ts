import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CredentialsService } from '../services/credentials.service';
import { EmailVerificationService, Public } from '@nestjs/authentication';
import { type AuthSessionSignUpRequest, authSessionSignUpRequestSchema, type UserModel } from '@banner-sweeper/schemas';

@Controller('auth/register')
export class AuthRegisterController {
  constructor(
    protected readonly credentialsService: CredentialsService,
    protected readonly emailVerificationService: EmailVerificationService,
  ) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async signUp(
    @Body({ schema: authSessionSignUpRequestSchema }) { email, password }: AuthSessionSignUpRequest,
  ): Promise<UserModel> {
    const user = await this.credentialsService.register(email, password);

    await this.emailVerificationService.send(user);

    return user;
  }
}
