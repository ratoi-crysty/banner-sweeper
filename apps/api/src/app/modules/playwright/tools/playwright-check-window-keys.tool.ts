import { defineTool } from '../../agent/agent.utils';
import { PlaywrightContext } from '../playwright-context';
import { z } from 'zod';
import { getFrameSelector } from '../utils/schema.utils';
import { AgentToolResult, AgentToolResultType } from '../../agent/types/agent-tool';

export const createPlaywrightCheckWindowKeysTool = (context: PlaywrightContext) =>
  defineTool({
    name: 'playwright_check_window_keys',
    description: 'Use playwright to check keys on window object. It will return the list of keys that are present.',
    schema: z.object({
      keys: z.array(z.string()).describe('Keys to be checked on window object'),
      frameSelector: getFrameSelector(),
    }),
    handler: async ({ keys, frameSelector }): Promise<AgentToolResult> => {
      const foundKeys = await (
        await context.getTarget(frameSelector)
      ).evaluate(({ keys }) => keys.filter((key) => key in window), { keys });

      return {
        type: AgentToolResultType.Text,
        content: foundKeys.toString(),
      };
    },
  });
