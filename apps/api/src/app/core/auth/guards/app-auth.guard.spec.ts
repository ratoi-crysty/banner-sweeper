import { Test, TestingModule } from '@nestjs/testing';
import { AuthenticationRegistry } from '@nestjs/authentication';
import { AppAuthGuard } from './app-auth.guard';

describe('AppAuthGuard', () => {
  let guard: AppAuthGuard;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AppAuthGuard, { provide: AuthenticationRegistry, useValue: {} }],
    }).compile();

    guard = module.get<AppAuthGuard>(AppAuthGuard);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });
});
