import { ConflictException, Injectable } from '@nestjs/common';
import { UserService } from '../../shared/user/user.service';
import { PasswordHasher } from '@nestjs/authentication';
import { UserRole } from '@banner-sweeper/schemas';
import { UserEntity } from '../../shared/user/user.entity';
import { UserCredentials } from '../../shared/user/user.types';

@Injectable()
export class CredentialsService {
  constructor(
    protected readonly userService: UserService,
    protected readonly passwordHasher: PasswordHasher,
  ) {}

  async register(email: string, password: string): Promise<UserEntity> {
    const user = await this.userService.findByEmail(email);

    if (user) {
      throw new ConflictException('User already registered!');
    }

    const passwordHash = await this.passwordHasher.hash(password);

    return this.userService.create({ email, emailVerified: false, passwordHash, roles: [UserRole.User] });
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
}
