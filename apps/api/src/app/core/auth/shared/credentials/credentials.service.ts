import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserService } from '../../../../shared/user/user.service';
import { PasswordHasher, SessionService, TokenService } from '@nestjs/authentication';
import { UserRole } from '@banner-sweeper/schemas';
import { UserEntity } from '../../../../shared/user/user.entity';
import { UserCredentials } from '../../../../shared/user/user.types';

export interface CredentialsRegisterDetails {
  email: string;
  password: string;
  name: string;
  emailVerified?: boolean;
}

@Injectable()
export class CredentialsService {
  constructor(
    protected readonly userService: UserService,
    protected readonly passwordHasher: PasswordHasher,
    protected readonly tokenService: TokenService,
    protected readonly sessionService: SessionService,
  ) {}

  async register({ email, name, password, emailVerified = false }: CredentialsRegisterDetails): Promise<UserEntity> {
    const usersCount = await this.userService.count();
    const user = await this.userService.findByEmail(email);

    if (user) {
      throw new ConflictException('User already registered!');
    }

    const passwordHash = await this.passwordHasher.hash(password);

    const details: Omit<UserEntity, 'id' | 'toJSON'> = {
      email,
      name,
      emailVerified,
      passwordHash,
      roles: [UserRole.User],
    };

    // First user, requires no email-token verification and it's automatically an admin
    if (!usersCount) {
      details.emailVerified = true;
      details.roles.push(UserRole.Admin);
    }

    return this.userService.create(details);
  }

  async updatePassword(id: string, newPassword: string): Promise<void> {
    const passwordHash: string = await this.passwordHasher.hash(newPassword);

    await this.userService.patch(id, { passwordHash });
    await this.revokeAll(id);
  }

  async updateEmail(id: string, newEmail: string, emailVerified = false): Promise<void> {
    if (await this.userService.findByEmail(newEmail)) {
      throw new ConflictException('Email already registered');
    }

    await this.userService.patch(id, { email: newEmail, emailVerified });
    await this.revokeAll(id);
  }

  async deleteUser(id: string): Promise<void> {
    await this.userService.delete(id);
    await this.revokeAll(id);
  }

  async verify(email: string, password: string): Promise<UserCredentials | undefined> {
    const found = await this.userService.findCredentials(email);

    if (!found) {
      return;
    }

    const valid = await this.passwordHasher.verify(password, found.passwordHash);

    if (!valid) {
      return;
    }

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      const passwordHash: string = await this.passwordHasher.hash(password);
      await this.userService.patch(found.id, { passwordHash });
    }

    return found;
  }

  async getUserCredentials(email: string, password: string): Promise<UserCredentials> {
    const user: UserCredentials | undefined = await this.verify(email, password);

    if (!user) {
      throw new UnauthorizedException('Invalid email-token or password');
    }

    return user;
  }

  protected async revokeAll(id: string): Promise<void> {
    console.log('Revoke all', id);
    await Promise.all([this.tokenService.revokeAll(id), this.sessionService.revokeAll(id)]);
  }
}
