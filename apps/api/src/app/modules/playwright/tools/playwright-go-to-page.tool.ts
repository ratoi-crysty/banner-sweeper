import { defineTool } from '../../agent/agent.utils';
import { PlaywrightContext } from '../playwright-context';
import { z } from 'zod';
import { AgentToolResult, AgentToolResultType } from '../../agent/types/agent-tool';
import { InternalServerErrorException } from '@nestjs/common';

export const createPlaywrightGoToPageTool = (context: PlaywrightContext) =>
  defineTool({
    name: 'playwright_go_to_page',
    description: 'Use playwright instance to go to a page.',
    schema: z.object({
      url: z.string().describe('The page URL'),
      resetContext: z.boolean().default(false).describe('Resets the playwright context and page'),
    }),
    handler: async ({ url, resetContext }): Promise<AgentToolResult> => {
      if (new URL(url).protocol !== 'https:') {
        throw new InternalServerErrorException('Invalid protocol provided to playwright goToPage tool');
      }

      if (resetContext) {
        await context.reset();
      }

      await context.getPage().goto(url);

      return {
        type: AgentToolResultType.Text,
        content: `Navigated to ${url}`,
      };
    },
  });
