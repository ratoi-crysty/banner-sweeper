import { registerAs } from '@nestjs/config';
import { PlaywrightConfig, playwrightConfigToken } from '../app/modules/playwright/playwright.config';

export const playwrightConfigFactory = (): PlaywrightConfig => ({
  headless: process.env['PLAYWRIGHT_HEADLESS'] && JSON.parse(process.env['PLAYWRIGHT_HEADLESS']),
});

export const playwrightConfig = registerAs(playwrightConfigToken, playwrightConfigFactory);
