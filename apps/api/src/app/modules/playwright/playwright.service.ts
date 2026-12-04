import { Inject, Injectable } from '@nestjs/common';
import { PlaywrightContext } from './playwright-context';
import { Browser, chromium } from 'playwright-core';
import { AgentTool } from '../agent/types/agent-tool';
import { createPlaywrightGetContentTool } from './tools/playwright-get-content.tool';
import { createPlaywrightGoToPageTool } from './tools/playwright-go-to-page.tool';
import { createPlaywrightCheckWindowKeysTool } from './tools/playwright-check-window-keys.tool';
import { createPlaywrightTriggerActionTool } from './tools/playwright-trigger-action.tool';
import { createPlaywrightScrollTool } from './tools/playwright-scroll.tool';
import { createPlaywrightTakeScreenShotTool } from './tools/playwright-take-screen-shot.tool';
import { MetaDataContext } from '../agent/context/metadata.context';
import { z } from 'zod';
import { type PlaywrightConfig, playwrightConfigToken } from './playwright.config';

@Injectable()
export class PlaywrightService {
  protected browser?: Promise<Browser>;

  constructor(@Inject(playwrightConfigToken) protected config: PlaywrightConfig) {}

  getContext(): PlaywrightContext {
    return new PlaywrightContext(this.getBrowser);
  }

  getTools(metadataContext: MetaDataContext, context: PlaywrightContext): AgentTool<z.ZodObject>[] {
    return [
      createPlaywrightGoToPageTool(context),
      createPlaywrightGetContentTool(context),
      createPlaywrightCheckWindowKeysTool(context),
      createPlaywrightTriggerActionTool(context),
      createPlaywrightScrollTool(context),
      createPlaywrightTakeScreenShotTool(metadataContext, context),
    ];
  }

  protected readonly getBrowser = async (): Promise<Browser> => {
    if (!this.browser) {
      this.browser = chromium.launch({ headless: this.config.headless });
      // Relaunch on the next request if the browser crashes or is closed.
      this.browser.then(
        (browser: Browser) => browser.on('disconnected', () => (this.browser = undefined)),
        () => (this.browser = undefined),
      );
    }

    return this.browser;
  };
}
