import { Test, TestingModule } from '@nestjs/testing';
import { CredentialsService } from './credentials.service';
import { PasswordHasher } from '@nestjs/authentication';
import { UserService } from '../../../shared/user/user.service';

describe('CredentialsService', () => {
  let service: CredentialsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CredentialsService,
        { provide: UserService, useValue: {} },
        { provide: PasswordHasher, useValue: {} },
      ],
    }).compile();

    service = module.get<CredentialsService>(CredentialsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
