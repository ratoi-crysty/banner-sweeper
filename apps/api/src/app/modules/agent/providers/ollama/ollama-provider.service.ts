import { Inject, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { AgentProvider, AgentProviderDetails } from '../../types/agent-provider';
import { toJSONSchema, z } from 'zod';
import { AgentRunRequest, AgentRunResult, AgentRunResultBase } from '../../types/agent-run';
import { AgentTool, AgentToolResult } from '../../types/agent-tool';
import ollama, { Message, Tool, ToolCall } from 'ollama';
import { createImageParserTool, IMAGE_PARSER_INSTRUCTIONS } from './tools/image-parser.tool';
import { MetaDataContext } from '../../context/metadata.context';
import { type AgentConfig, agentConfigToken } from '../../agent.config';

@Injectable()
export class OllamaProviderService implements AgentProvider {
  protected readonly name = 'Ollama';
  protected readonly logger = new Logger(OllamaProviderService.name);

  constructor(@Inject(agentConfigToken) protected readonly config: AgentConfig) {}

  async getDetails(): Promise<AgentProviderDetails> {
    return {
      name: this.name,
      usable: Boolean(this.config.ollama?.enabled),
      enabled: Boolean(this.config.ollama?.enabled),
    };
  }

  async run<S extends z.ZodType>({
    prompt,
    tools,
    ctxList,
    schema,
    maxIterations = 20,
    systemPrompt,
    isDone,
    resultPrompt = 'Return the data based on the provided schema',
    nudgePrompt = 'You have not finished the task. Continue with the next step of the procedure and call a tool.',
    maxNudges = 2,
  }: AgentRunRequest<S>): Promise<AgentRunResult<z.infer<S>>> {
    const metadataContext: MetaDataContext | undefined = ctxList.find(
      (ctx: unknown): ctx is MetaDataContext => ctx instanceof MetaDataContext,
    );

    if (metadataContext) {
      tools = [...tools, this.getScreenShotParserTool(metadataContext)];
      systemPrompt = systemPrompt ? `${systemPrompt}\n\n${IMAGE_PARSER_INSTRUCTIONS}` : IMAGE_PARSER_INSTRUCTIONS;
    }

    const toolsSet = tools.reduce<Record<string, AgentTool<z.ZodObject>>>(
      (
        acc: Record<string, AgentTool<z.ZodObject>>,
        tool: AgentTool<z.ZodObject>,
      ): Record<string, AgentTool<z.ZodObject>> => {
        acc[tool.name] = tool;

        return acc;
      },
      {},
    );

    const agentTools: Tool[] = this.getAgentTools(tools);

    const messages: Message[] = [{ role: 'user', content: prompt }];

    if (systemPrompt) {
      messages.unshift({
        role: 'system',
        content: systemPrompt,
      });
    }

    let continues = 0;

    for (let i = 0; i < maxIterations; i++) {
      const result = await ollama.chat({
        model: this.getConfig().llmModel,
        messages,
        tools: agentTools,
        options: { num_ctx: this.getMaxCtx() },
      });

      this.logContextUsage(i, result.prompt_eval_count);

      messages.push(result.message);

      if (!result.message.tool_calls?.length) {
        if (!isDone || isDone() || continues >= maxNudges) {
          break;
        }

        continues++;
        messages.push({ role: 'user', content: nudgePrompt });
        continue;
      }

      for (const toolCall of result.message.tool_calls) {
        messages.push(await this.callTool(toolsSet, toolCall));
      }
    }

    messages.push({
      role: 'user',
      content: resultPrompt,
    });

    const final = await ollama.chat({
      model: this.getConfig().llmModel,
      messages,
      format: toJSONSchema(schema),
      options: { num_ctx: this.getMaxCtx() },
    });

    messages.push(final.message);

    const parsed = schema.safeParse(this.parseJson(final.message.content));

    const result: AgentRunResultBase = {
      provider: this.name,
      models: [this.getConfig().llmModel, this.getConfig().vlmModel],
      messages,
    };

    if (!parsed.success) {
      return {
        ...result,
        success: false,
        error: `Final result does not match the schema: ${z.prettifyError(parsed.error)}`,
      };
    }

    return {
      ...result,
      data: parsed.data,
      success: true,
      messages,
    };
  }

  protected getConfig(): Required<AgentConfig>['ollama'] {
    const config: AgentConfig['ollama'] = this.config['ollama'];

    if (!config) {
      throw new InternalServerErrorException('OllamaProviderService.config called without having one provided');
    }

    return config;
  }

  protected getMaxResultLength(): number {
    // One oversized tool result can push the instructions out of the window.
    return this.getConfig().maxResultLength ?? 6000;
  }

  protected getMaxCtx(): number {
    // Ollama defaults to a 4096-token window and silently drops the oldest messages (the system prompt first) beyond it.
    return this.getConfig().maxCtx ?? 16384;
  }

  protected async callTool(toolsSet: Record<string, AgentTool<z.ZodObject>>, toolCall: ToolCall): Promise<Message> {
    const { name, arguments: args } = toolCall.function;
    const tool: AgentTool<z.ZodObject> | undefined = toolsSet[name];

    if (!tool) {
      return {
        role: 'tool',
        tool_name: name,
        content: `Unknown tool "${name}". Available tools: ${Object.keys(toolsSet).join(', ')}`,
      };
    }

    const params = tool.schema.safeParse(args);

    if (!params.success) {
      return {
        role: 'tool',
        tool_name: name,
        content: `Invalid arguments for "${name}": ${z.prettifyError(params.error)}`,
      };
    }

    try {
      const toolResult: AgentToolResult = await tool.handler(params.data);

      return { role: 'tool', tool_name: name, content: this.truncate(toolResult.content) };
    } catch (e) {
      return {
        role: 'tool',
        tool_name: name,
        content: `Tool call failed: ${e instanceof Error ? e.message : e}`,
      };
    }
  }

  protected truncate(content: string): string {
    if (content.length <= this.getMaxResultLength()) {
      return content;
    }

    return `${content.slice(0, this.getMaxResultLength())}\n…[truncated ${content.length - this.getMaxResultLength()} chars; use a narrower selector]`;
  }

  protected logContextUsage(iteration: number, promptTokens: number): void {
    const usage = `${promptTokens}/${this.getMaxCtx()} prompt tokens`;

    if (promptTokens >= this.getMaxCtx() * 0.9) {
      this.logger.warn(
        `Iteration ${iteration}: ${usage}. Ollama is about to drop the oldest messages, including the system prompt`,
      );
    } else {
      this.logger.log(`Iteration ${iteration}: ${usage}`);
    }
  }

  protected parseJson(content: string): unknown {
    try {
      return JSON.parse(content);
    } catch {
      return undefined;
    }
  }

  protected getAgentTools(tools: AgentTool<z.ZodObject>[]): Tool[] {
    return tools.map((tool: AgentTool<z.ZodObject>): Tool => {
      return {
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          // `io: 'input'` keeps `.default()` fields optional; the default ('output') marks them required.
          parameters: tool.schema
            ? (z.toJSONSchema(tool.schema, { io: 'input' }) as Tool['function']['parameters'])
            : { type: 'object', properties: {} },
        },
      };
    });
  }

  protected getScreenShotParserTool(metadataContext: MetaDataContext): AgentTool<z.ZodObject> {
    return createImageParserTool(metadataContext, this.getConfig().vlmModel);
  }
}
