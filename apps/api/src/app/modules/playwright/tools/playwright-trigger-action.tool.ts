import { defineTool } from '../../agent/agent.utils';
import { PlaywrightContext } from '../playwright-context';
import { z } from 'zod';
import { Frame, Page } from 'playwright-core';
import { BadRequestException } from '@nestjs/common';
import { getFrameSelector } from '../utils/schema.utils';
import { AgentToolResult, AgentToolResultType } from '../../agent/types/agent-tool';

enum PlaywrightTriggerActionType {
  Click = 'click',
  Hover = 'hover',
  Input = 'input',
}

export const createPlaywrightTriggerActionTool = (context: PlaywrightContext) =>
  defineTool({
    name: 'playwright_trigger_action',
    description: 'Trigger a DOM action using a selector and action type.',
    schema: z.object({
      selector: z.string().describe('The selector used by: page.click, page.hover, page.fill'),
      action: z.enum(PlaywrightTriggerActionType).describe('Type of action that will be triggered'),
      input: z.string().optional().describe('Required by "input" type action'),
      frameSelector: getFrameSelector(),
    }),
    handler: async ({ selector, action, frameSelector, input }): Promise<AgentToolResult> => {
      const page: Page | Frame = await context.getTarget(frameSelector);

      switch (action) {
        case PlaywrightTriggerActionType.Click:
          await page.click(selector);
          break;
        case PlaywrightTriggerActionType.Hover:
          await page.hover(selector);
          break;
        case PlaywrightTriggerActionType.Input:
          if (!input) {
            throw new BadRequestException('"input" param is required for action type "input"');
          }
          await page.fill(selector, input);
          break;
      }

      return {
        type: AgentToolResultType.Text,
        content: 'Completed',
      };
    },
  });
