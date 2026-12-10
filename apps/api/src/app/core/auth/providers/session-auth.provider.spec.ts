import { Test, TestingModule } from '@nestjs/testing';
import { SessionAuthProvider } from './session-auth.provider';
import { AuthenticationRegistry, SessionService } from '@nestjs/authentication';
import { UserService } from '../../../shared/user/user.service';

describe('SessionAuthProvider', () => {
  let service: SessionAuthProvider;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionAuthProvider,
        { provide: UserService, useValue: {} },
        { provide: AuthenticationRegistry, useValue: { registerProvider: () => undefined } },
        { provide: SessionService, useValue: {} },
      ],
    }).compile();

    service = module.get<SessionAuthProvider>(SessionAuthProvider);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
