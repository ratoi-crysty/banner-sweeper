import { createSdkMcpServer, query, SdkMcpToolDefinition, SDKMessage, tool } from '@anthropic-ai/claude-agent-sdk';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { AgentProvider, AgentProviderDetails } from '../../types/agent-provider';
import { AgentRunRequest, AgentRunResult, AgentRunResultBase } from '../../types/agent-run';
import { toJSONSchema, z } from 'zod';
import { AgentTool, AgentToolResultType } from '../../types/agent-tool';
import { type AgentConfig, agentConfigToken } from '../../agent.config';

type CallToolResult = Awaited<ReturnType<SdkMcpToolDefinition['handler']>>;

interface QueryResponse<S> {
  sessionId: string | undefined;
  result: AgentRunResult<S>;
}

@Injectable()
export class ClaudeCodeProviderService implements AgentProvider {
  protected readonly name = 'Claude Code';
  protected readonly logger = new Logger(ClaudeCodeProviderService.name);

  constructor(@Inject(agentConfigToken) protected readonly config: AgentConfig) {}

  async getDetails(): Promise<AgentProviderDetails> {
    return {
      name: this.name,
      usable: Boolean(this.config.claudeCode?.enabled),
      enabled: Boolean(this.config.claudeCode?.enabled),
    };
  }

  async run<S extends z.ZodType>(request: AgentRunRequest<S>): Promise<AgentRunResult<z.infer<S>>> {
    let nudges = 0;
    let res: QueryResponse<z.infer<S>> | undefined;
    let prompt = request.prompt;

    do {
      res = await this.query({ ...request, prompt }, res?.sessionId);

      if (!request.isDone || request.isDone()) {
        break;
      }

      nudges++;
      prompt =
        request.nudgePrompt ??
        'You have not finished the task. Continue with the next step of the procedure and call a tool.';
    } while (request.maxNudges && nudges < request.maxNudges);

    return res.result;
  }

  protected async query<S extends z.ZodType>(
    { prompt, maxIterations = 20, schema, systemPrompt, tools }: AgentRunRequest<S>,
    sessionId?: string,
  ): Promise<QueryResponse<z.infer<S>>> {
    const server = createSdkMcpServer({
      name: 'browser',
      tools: this.getTools(tools),
    });

    const queryResult = query({
      prompt,
      options: {
        resume: sessionId,
        pathToClaudeCodeExecutable: this.config.claudeCode?.cliPath,
        model: this.config.claudeCode?.model,
        systemPrompt,
        tools: [],
        mcpServers: { browser: server },
        allowedTools: tools.map((t) => `mcp__browser__${t.name}`), // no permission prompts
        maxTurns: maxIterations,
        settingSources: [], // ignore ~/.claude settings and CLAUDE.md files
        outputFormat: { type: 'json_schema', schema: this.toOutputJsonSchema(schema) },
        stderr: (d) => this.logger.debug(d),
      },
    });

    let output: z.infer<S> | undefined;
    let error: string | undefined;
    const models = [];
    const messages: SDKMessage[] = [];

    for await (const msg of queryResult) {
      messages.push(msg);
      sessionId = msg.session_id;

      if (msg.type !== 'result') {
        continue;
      }

      models.push(...Object.keys(msg.modelUsage));

      if (msg.subtype === 'success') {
        try {
          output = schema.parse(msg.structured_output);
        } catch (e) {
          error = e instanceof Error ? e.message : `${e}`;
        }
      } else if (msg.subtype === 'error_max_structured_output_retries') {
        error = "Agent couldn't produce output matching the schema";
      } else {
        error = 'Run ended without structured output';
      }
    }

    const result: AgentRunResultBase = {
      provider: this.name,
      models,
      messages,
    };

    const agentResult: AgentRunResult<z.infer<S>> = output
      ? {
          ...result,
          success: true,
          data: output,
        }
      : {
          ...result,
          success: false,
          error: error ?? 'Failed to generate output',
        };

    return {
      sessionId,
      result: agentResult,
    };
  }

  /**
   * The Claude Code CLI validates `--json-schema` with a validator that doesn't know the
   * draft 2020-12 meta-schema zod v4 emits by default, so target draft-07 and drop `$schema`.
   */
  protected toOutputJsonSchema(schema: z.ZodType): Record<string, unknown> {
    const jsonSchema: Record<string, unknown> = toJSONSchema(schema, { target: 'draft-07' });
    delete jsonSchema.$schema;

    return jsonSchema;
  }

  protected getTools(tools: Array<AgentTool<z.ZodObject>>): Array<SdkMcpToolDefinition<Record<string, z.ZodType>>> {
    return tools.map(
      (agentTool): SdkMcpToolDefinition<Record<string, z.ZodType>> =>
        tool(
          agentTool.name,
          agentTool.description,
          agentTool.schema.shape,
          async (args: z.infer<z.ZodObject>): Promise<CallToolResult> => {
            const result = await agentTool.handler(args);

            return {
              isError: false,
              content:
                result.type === AgentToolResultType.Text
                  ? [
                      {
                        type: 'text',
                        text: result.content,
                      },
                    ]
                  : [
                      {
                        type: 'text',
                        text: 'Generated image',
                      },
                      {
                        type: 'image',
                        data: result.content,
                        mimeType: 'image/png',
                      },
                    ],
            };
          },
        ),
    );
  }
}
