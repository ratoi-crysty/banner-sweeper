import { AuthenticationModuleForRootOptions } from '@nestjs/authentication';
import { AuthUserCreateRequest } from '@banner-sweeper/schemas';

export type RegisterType = 'open' | 'invitation';

export interface AuthModuleConfig extends AuthenticationModuleForRootOptions {
  registerType: RegisterType;
  adminDetails?: AuthUserCreateRequest;
  invitation?: {
    url: string;
  };
}
