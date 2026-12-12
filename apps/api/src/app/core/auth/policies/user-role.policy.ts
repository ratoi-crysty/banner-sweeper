import { Can, Policy } from '@nestjs/authorization';
import { UserEntity } from '../../../shared/user/user.entity';
import { UserRole } from '@banner-sweeper/schemas';

@Policy()
export class UserRolePolicy {
  user(user: UserEntity | null) {
    return this.hasRole(user, UserRole.User);
  }

  admin(user: UserEntity | null) {
    return this.hasRole(user, UserRole.Admin);
  }

  protected hasRole(user: UserEntity | null, role: UserRole): boolean {
    if (!user) {
      return false;
    }

    return user.roles.includes(role);
  }
}

export const CanAdmin = () => Can(UserRolePolicy, 'admin');
