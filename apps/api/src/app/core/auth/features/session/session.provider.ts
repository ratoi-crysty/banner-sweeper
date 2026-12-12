import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, SessionCookieProvider, SessionRecord } from '@nestjs/authentication';
import { UserEntity } from '../../../../shared/user/user.entity';
import { UserService } from '../../../../shared/user/user.service';

@Injectable()
export class SessionProvider extends SessionCookieProvider<UserEntity> {
  constructor(
    protected readonly userService: UserService,
    registry: AuthenticationRegistry,
  ) {
    super();

    registry.registerProvider(this);
  }

  protected override validate(session: SessionRecord): UserEntity | Promise<UserEntity | undefined> {
    return this.userService.findItem(session.userId);
  }
}
