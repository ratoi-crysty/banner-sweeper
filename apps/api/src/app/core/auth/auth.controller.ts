import { Body, Controller, HttpCode, HttpStatus, Post, UnauthorizedException } from '@nestjs/common';
import { CredentialsService } from './credentials.service';
import { Public, SignInService } from '@nestjs/authentication';
import {
  type AuthSignInRequestDto,
  authSignInRequestSchema,
  type AuthSignUpRequestDto,
  authSignUpRequestSchema,
  AuthSignUpResponseDto,
  UserModel,
} from '@banner-sweeper/schemas';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    protected credentialsService: CredentialsService,
    protected readonly signInService: SignInService,
  ) {}

  @Post('sign-up')
  @HttpCode(HttpStatus.CREATED)
  async signUp(
    @Body({ schema: authSignUpRequestSchema }) { email, password }: AuthSignUpRequestDto,
  ): Promise<UserModel> {
    const user = await this.credentialsService.register(email, password);

    await this.signInService.signIn(user.id, { method: 'password' });

    return user;
  }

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
}
