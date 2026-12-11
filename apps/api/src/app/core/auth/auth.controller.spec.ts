import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { CredentialsService } from './credentials.service';
import {
  EmailVerificationService,
  MfaService,
  PasswordResetService,
  SessionService,
  SignInService,
  TokenService,
} from '@nestjs/authentication';

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: CredentialsService, useValue: {} },
        { provide: SignInService, useValue: {} },
        { provide: EmailVerificationService, useValue: {} },
        { provide: PasswordResetService, useValue: {} },
        { provide: TokenService, useValue: {} },
        { provide: MfaService, useValue: {} },
        { provide: SessionService, useValue: {} },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
