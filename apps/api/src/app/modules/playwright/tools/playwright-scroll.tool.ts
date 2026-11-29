import { defineTool } from '../../agent/agent.utils';
import { PlaywrightContext } from '../playwright-context';
import { z } from 'zod';
import { getFrameSelector } from '../utils/schema.utils';
import { AgentToolResult, AgentToolResultType } from '../../agent/types/agent-tool';

export const createPlaywrightScrollTool = (context: PlaywrightContext) =>
  defineTool({
    name: 'playwright_scroll',
    description: 'Use playwright to scroll the page on both X,Y axis or to a locator.',
    schema: z.object({
      x: z.number().default(0).describe('X axis used with page.evaluate(() => window.scrollBy)'),
      y: z.number().default(0).describe('Y axis used with page.evaluate(() => window.scrollBy)'),
      selector: z.string().optional().describe('Playwright locator. Used for page.locator().scrollIntoViewIfNeeded'),
      selectorTimeout: z.number().default(3000).describe('Timeout for scrollIntoViewIfNeeded'),
      frameSelector: getFrameSelector(),
    }),
    handler: async ({ selector, selectorTimeout, x = 0, y = 0, frameSelector }): Promise<AgentToolResult> => {
      const page = await context.getTarget(frameSelector);

      if (selector) {
        const locator = page.locator(selector);

        await locator.scrollIntoViewIfNeeded({ timeout: selectorTimeout });
      }

      if (x || y) {
        await page.evaluate(
          ({ x, y }) => {
            window.scrollBy(x, y);
          },
          { x, y },
        );
      }

      return {
        type: AgentToolResultType.Text,
        content: 'Completed',
      };
    },
  });
