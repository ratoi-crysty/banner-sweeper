import { Browser, BrowserContext, ElementHandle, Frame, Page } from 'playwright-core';
import { BadRequestException } from '@nestjs/common';

export class PlaywrightContext {
  protected isInitialized = false;
  protected context?: BrowserContext;
  protected mainPage?: Page;

  constructor(protected readonly getBrowser: () => Promise<Browser>) {}

  async init(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    this.isInitialized = true;

    await this.tearUp();
  }
  async destroy(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    this.isInitialized = false;

    await this.tearDown();
  }

  getPage(): Page {
    if (!this.mainPage) {
      throw new Error('PlaywrightContext was not initialized while reading the page');
    }

    return this.mainPage;
  }

  /**
   * Returns the main page, or the frame of the `<iframe>` matched by the CSS `frameSelector`.
   */
  async getTarget(frameSelector?: string): Promise<Page | Frame> {
    const page: Page = this.getPage();

    if (!frameSelector) {
      return page;
    }

    const handle: ElementHandle | null = await page.waitForSelector(frameSelector, { timeout: 5000 }).catch(() => null);
    const frame: Frame | null = (await handle?.contentFrame()) ?? null;

    if (!frame) {
      throw new BadRequestException(`No iframe found using this CSS selector: ${frameSelector}`);
    }

    return frame;
  }

  getContext(): BrowserContext {
    if (!this.context) {
      throw new Error('PlaywrightContext was not initialized while reading the context');
    }

    return this.context;
  }

  async reset(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    await this.tearDown();
    await this.tearUp();
  }

  protected async tearUp(): Promise<void> {
    const browser: Browser = await this.getBrowser();

    this.context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      locale: 'en-US',
      userAgent:
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36',
    });
    this.mainPage = await this.context.newPage();
  }

  // The browser is shared by every request (see PlaywrightService), so only this request's context is closed.
  protected async tearDown(): Promise<void> {
    await this.context?.close();

    this.context = undefined;
    this.mainPage = undefined;
  }
}
