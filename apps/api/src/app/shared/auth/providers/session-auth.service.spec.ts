import { Test, TestingModule } from '@nestjs/testing';
import { SessionAuthService } from './session-auth.service';
import { AuthenticationRegistry, SessionService } from '@nestjs/authentication';
import { UserService } from '../../user/user.service';

describe('SessionAuthService', () => {
  let service: SessionAuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionAuthService,
        { provide: UserService, useValue: {} },
        { provide: AuthenticationRegistry, useValue: { registerProvider: () => undefined } },
        { provide: SessionService, useValue: {} },
      ],
    }).compile();

    service = module.get<SessionAuthService>(SessionAuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
