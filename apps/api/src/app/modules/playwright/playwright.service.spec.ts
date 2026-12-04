import { Test, TestingModule } from '@nestjs/testing';
import { PlaywrightService } from './playwright.service';
import { type PlaywrightConfig, playwrightConfigToken } from './playwright.config';

describe('PlaywrightService', () => {
  let service: PlaywrightService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PlaywrightService, { provide: playwrightConfigToken, useValue: {} satisfies PlaywrightConfig }],
    }).compile();

    service = module.get<PlaywrightService>(PlaywrightService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
