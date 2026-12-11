import { Test, TestingModule } from '@nestjs/testing';
import { JwtAuthProvider } from './jwt-auth.provider';

describe('JwtAuthProvider', () => {
  let provider: JwtAuthProvider;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JwtAuthProvider],
    }).compile();

    provider = module.get<JwtAuthProvider>(JwtAuthProvider);
  });

  it('should be defined', () => {
    expect(provider).toBeDefined();
  });
});
