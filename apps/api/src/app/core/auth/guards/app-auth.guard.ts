import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthenticateOptions, AuthenticationGuard } from '@nestjs/authentication';

@Injectable()
// @ts-expect-error TS2415
export class AppAuthGuard extends AuthenticationGuard {
  protected override route(context: ExecutionContext): AuthenticateOptions {
    const superValue: AuthenticateOptions = super['route'](context);

    return {
      verifiedEmail: true,
      ...superValue,
    };
  }
}
