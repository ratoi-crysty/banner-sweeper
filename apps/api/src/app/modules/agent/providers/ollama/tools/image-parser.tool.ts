import { defineTool } from '../../../agent.utils';
import { z } from 'zod';
import ollama from 'ollama';
import { MetaDataContext } from '../../../context/metadata.context';
import { InternalServerErrorException } from '@nestjs/common';
import { AgentToolResult, AgentToolResultType } from '../../../types/agent-tool';

export const IMAGE_PARSER_TOOL_NAME = 'image_parser_tool';

// Appended to the system prompt whenever the image parser tool is registered, so callers don't have to know about it.
export const IMAGE_PARSER_INSTRUCTIONS = `Images: you cannot see images directly.
When a tool (for example a screenshot tool) stores an image and returns a storageKey, call ${IMAGE_PARSER_TOOL_NAME} with that storageKey and a prompt saying what you need to know about the image.
If a tool can either store an image or return it as raw base64, choose the storage key.`;

export const createImageParserTool = (context: MetaDataContext, model: string) =>
  defineTool({
    name: IMAGE_PARSER_TOOL_NAME,
    description: 'Return the details of a provided base64 image',
    schema: z.object({
      storageKey: z.string().describe('The storage context key containing the base64 image'),
      prompt: z
        .string()
        .default(
          'Find and return the cookie banner details from the image. Return the buttons (ex: accept, decline) texts and other information that can be used by an LLM to detect the banner using playwright',
        ),
    }),
    handler: async ({ storageKey, prompt }): Promise<AgentToolResult> => {
      const image = context.get<string>(storageKey);

      if (!image) {
        throw new InternalServerErrorException(`No image not found in storage context for key: ${storageKey}`);
      }

      const response = await ollama.chat({
        model,
        messages: [{ role: 'user', content: prompt, images: [image] }],
      });

      return {
        type: AgentToolResultType.Text,
        content: response.message.content,
      };
    },
  });
