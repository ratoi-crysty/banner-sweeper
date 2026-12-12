import { Module, OnModuleInit } from '@nestjs/common';
import { UserModule } from '../../shared/user/user.module';
import { CredentialsService } from './shared/credentials/credentials.service';
import { JwtAuthProvider } from './providers/jwt-auth.provider';
import { SessionController } from './features/session/session.controller';
import { AuthMeController } from './controllers/auth-me.controller';
import { AuthTokenController } from './controllers/auth-token.controller';
import { AuthPasswordController } from './controllers/auth-password.controller';
import { AuthMfaController } from './controllers/auth-mfa.controller';
import { RegisterController } from './features/register/register.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  MfaAuthenticatorEntity,
  MfaFailureEntity,
  MfaRecoveryCodeEntity,
  RefreshTokenEntity,
  SessionEntity,
} from './entities/authentication.entities';
import { AuthenticationStore } from './store/authentication.store';
import { UserService } from '../../shared/user/user.service';
import { UserRolePolicy } from './policies/user-role.policy';
import { InvitationModule } from './features/invitation/invitation.module';
import { EmailTokenModules } from './features/email-token/email-token.module';
import { RegisterModule } from './features/register/register.module';
import { CredentialsModule } from './shared/credentials/credentials.module';
import { SessionModule } from './features/session/session.module';

@Module({
  imports: [
    UserModule,
    TypeOrmModule.forFeature([
      SessionEntity,
      RefreshTokenEntity,
      MfaAuthenticatorEntity,
      MfaRecoveryCodeEntity,
      MfaFailureEntity,
    ]),
    EmailTokenModules,
    InvitationModule,
    RegisterModule,
    CredentialsModule,
    SessionModule,
  ],
  providers: [JwtAuthProvider, AuthenticationStore, UserRolePolicy],
  controllers: [
    SessionController,
    AuthMeController,
    AuthTokenController,
    AuthPasswordController,
    AuthMfaController,
    RegisterController,
  ],
})
export class AuthModule implements OnModuleInit {
  constructor(
    protected readonly userService: UserService,
    protected readonly credentialsService: CredentialsService,
  ) {}

  async onModuleInit(): Promise<void> {
    const usersCount: number = await this.userService.count();

    if (usersCount) {
      return;
    }

    const user = await this.credentialsService.register('admin@admin.com', 'Admin1234!');

    await this.userService.markAsVerified(user.id, user.email);
  }
}
