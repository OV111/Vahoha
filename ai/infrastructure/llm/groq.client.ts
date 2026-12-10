import Groq from "groq-sdk";
import { env } from "@/config/env.js";
import type { CompleteRequest, CompleteResponse, LlmClient } from "@/infrastructure/llm/llm.types.js";

export class LlmError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

let client: Groq | null = null;

const getClient = (): Groq => {
  if (client) return client;

  const apiKey = env.groqApiKey;
  if (!apiKey) throw new LlmError("GROQ_API_KEY is not set");

  client = new Groq({
    apiKey,
    timeout: env.groqTimeoutMs,
    maxRetries: env.groqMaxRetries, // SDK retries 429/5xx with backoff
  });
  return client;
};

export const groqClient: LlmClient = {
  async complete(request: CompleteRequest): Promise<CompleteResponse> {
    let completion: Groq.Chat.ChatCompletion;

    try {
      completion = await getClient().chat.completions.create(
        {
          model: request.model ?? env.groqModel,
          messages: request.messages, // must be Groq.Chat.ChatCompletionMessageParam[]
          temperature: request.temperature,
          max_tokens: request.maxTokens,
          tools: request.tools?.length
            ? request.tools.map((t) => ({
                type: "function" as const,
                function: {
                  name: t.name,
                  description: t.description,
                  parameters: t.parameters,
                },
              }))
            : undefined,
          tool_choice: request.tools?.length
            ? (request.toolChoice ?? "auto")
            : undefined,
        },
        { signal: request.signal },
      );
    } catch (err) {
      const status = err instanceof Groq.APIError ? err.status : undefined;
      throw new LlmError(
        `Groq request failed${status ? ` (${status})` : ""}`,
        status,
        err,
      );
    }

    const choice = completion.choices[0];
    if (!choice) throw new LlmError("Groq returned no choices");

    return {
      text: choice.message.content ?? "",
      finishReason: choice.finish_reason,
      toolCalls: (choice.message.tool_calls ?? []).map((call) => ({
        id: call.id,
        type: "function",
        function: {
          name: call.function.name,
          arguments: call.function.arguments,
        },
      })),
      usage: completion.usage && {
        promptTokens: completion.usage.prompt_tokens,
        completionTokens: completion.usage.completion_tokens,
        totalTokens: completion.usage.total_tokens,
      },
    };
  },
};

export const complete = (request: CompleteRequest): Promise<CompleteResponse> =>
  groqClient.complete(request);
