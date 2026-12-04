import { defineTool } from '../../agent/agent.utils';
import { PlaywrightContext } from '../playwright-context';
import { z } from 'zod';
import { getFrameSelector } from '../utils/schema.utils';
import { MetaDataContext } from '../../agent/context/metadata.context';
import { AgentToolResult, AgentToolResultType } from '../../agent/types/agent-tool';

export enum PlaywrightTakeScreenShotToolResultType {
  StorageKey = 'storage-key',
  Base64 = 'base64',
}

export const createPlaywrightTakeScreenShotTool = (
  metadataContext: MetaDataContext,
  playwrightContext: PlaywrightContext,
) =>
  defineTool({
    name: 'playwright_take_screen_shot',
    description:
      'Use playwright to take a screenshot of the page (or of one iframe) and either stores it or returns the raw base64. If it returns a storage key, another image parser tool needs to be used with the storage key.',
    schema: z.object({
      responseType: z
        .enum(PlaywrightTakeScreenShotToolResultType)
        .describe(
          'Either return the raw base64 image or store it and return the storage key, to be used by another tool',
        ),
      frameSelector: getFrameSelector().describe('CSS selector of an <iframe>. If set, only that iframe is captured'),
      fullPage: z.boolean().optional().describe('Either or not the screenshot takes the entire page'),
    }),
    handler: async ({ fullPage, frameSelector, responseType }): Promise<AgentToolResult> => {
      const page = playwrightContext.getPage();

      const screenShot: Buffer = frameSelector
        ? await page.locator(frameSelector).first().screenshot()
        : await page.screenshot({ fullPage });

      const image = screenShot.toString('base64');

      return responseType === PlaywrightTakeScreenShotToolResultType.Base64
        ? {
            type: AgentToolResultType.Text,
            content: image,
          }
        : {
            type: AgentToolResultType.Text,
            content: `storageKey: ${metadataContext.store(image)}`,
          };
    },
  });
