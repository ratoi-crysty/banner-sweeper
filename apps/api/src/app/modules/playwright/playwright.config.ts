export const playwrightConfigToken = Symbol('Playwright.configToken');

export interface PlaywrightConfig {
  headless?: boolean;
}
