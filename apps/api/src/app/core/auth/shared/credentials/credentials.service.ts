import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserService } from '../../../../shared/user/user.service';
import { PasswordHasher } from '@nestjs/authentication';
import { UserRole } from '@banner-sweeper/schemas';
import { UserEntity } from '../../../../shared/user/user.entity';
import { UserCredentials } from '../../../../shared/user/user.types';

@Injectable()
export class CredentialsService {
  constructor(
    protected readonly userService: UserService,
    protected readonly passwordHasher: PasswordHasher,
  ) {}

  async register(email: string, password: string): Promise<UserEntity> {
    const usersCount = await this.userService.count();
    const user = await this.userService.findByEmail(email);

    if (user) {
      throw new ConflictException('User already registered!');
    }

    const passwordHash = await this.passwordHasher.hash(password);

    const details: Omit<UserEntity, 'id' | 'toJSON'> = {
      email,
      emailVerified: false,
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

  async updatePassword(email: string, oldPassword: string, newPassword: string): Promise<void> {
    const verifyStatus: UserCredentials | undefined = await this.verify(email, oldPassword);

    if (!verifyStatus) {
      throw new UnauthorizedException('Invalid password!');
    }

    const passwordHash: string = await this.passwordHasher.hash(newPassword);

    await this.userService.updatePassword(verifyStatus.id, passwordHash);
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
      await this.userService.updatePassword(found.id, await this.passwordHasher.hash(password));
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
}
