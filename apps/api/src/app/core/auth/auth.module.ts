import { Module, OnModuleInit } from '@nestjs/common';
import { UserModule } from '../../shared/user/user.module';
import { CredentialsService } from './shared/credentials/credentials.service';
import { AuthController } from './auth.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from '../../shared/user/user.service';
import { UserRolePolicy } from './policies/user-role.policy';
import { InvitationModule } from './features/invitation/invitation.module';
import { EmailTokenModules } from './features/email-token/email-token.module';
import { RegisterModule } from './features/register/register.module';
import { CredentialsModule } from './shared/credentials/credentials.module';
import { SessionModule } from './features/session/session.module';
import { JwtModule } from './features/jwt/jwt.module';
import { RefreshTokenEntity } from './features/jwt/refresh.entity';
import { MfaModule } from './features/mfa/mfa.module';

@Module({
  imports: [
    UserModule,
    TypeOrmModule.forFeature([RefreshTokenEntity]),
    EmailTokenModules,
    InvitationModule,
    RegisterModule,
    CredentialsModule,
    SessionModule,
    JwtModule,
    MfaModule,
  ],
  providers: [UserRolePolicy],
  controllers: [AuthController],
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
