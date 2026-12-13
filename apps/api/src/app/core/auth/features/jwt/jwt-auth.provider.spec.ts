import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthProvider } from './jwt-auth.provider';
import { AuthenticationRegistry } from '@nestjs/authentication';
import { UserService } from '../../../../shared/user/user.service';

describe('JwtAuthProvider', () => {
  let provider: JwtAuthProvider;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtAuthProvider,
        { provide: UserService, useValue: {} },
        { provide: AuthenticationRegistry, useValue: { registerProvider: () => undefined } },
      ],
    }).compile();

    provider = module.get<JwtAuthProvider>(JwtAuthProvider);
  });

  it('should be defined', () => {
    expect(provider).toBeDefined();
  });
});
