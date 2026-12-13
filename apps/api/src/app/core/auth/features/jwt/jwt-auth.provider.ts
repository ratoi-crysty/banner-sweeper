import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, JwtClaims } from '@nestjs/authentication';
import { UserEntity } from '../../../../shared/user/user.entity';
import { UserService } from '../../../../shared/user/user.service';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<UserEntity> {
  constructor(
    protected readonly userService: UserService,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'banner-sweeper-api' });

    registry.registerProvider(this, { order: 1 });
  }

  protected override validate(claims: JwtClaims): Promise<UserEntity | undefined> | null {
    return claims.sub ? this.userService.findItem(claims.sub) : null;
  }
}
