import Groq from "groq-sdk";
import type { CompleteRequest, CompleteResponse, LlmClient, LlmStreamChunk } from "@/infrastructure/llm/llm.types.js";
import { LlmError } from "@/shared/errors.js";

export { LlmError };

export interface GroqConfig {
  apiKey: string;
  model: string;
  smallModel: string;
  timeoutMs: number;
  maxRetries: number;
}

export const createGroqClient = (config: GroqConfig): LlmClient => {
  const client = new Groq({
    apiKey: config.apiKey,
    timeout: config.timeoutMs,
    maxRetries: config.maxRetries, // SDK retries 429/5xx with backoff
  });

  const params = (request: CompleteRequest) => ({
    model: request.model ?? (request.tier === "small" ? config.smallModel : config.model),
    messages: request.messages, // must be Groq.Chat.ChatCompletionMessageParam[]
    temperature: request.temperature,
    max_tokens: request.maxTokens,
    reasoning_effort: request.reasoningEffort,
    response_format: request.jsonSchema
      ? {
          type: "json_schema" as const,
          json_schema: { name: request.jsonSchema.name, strict: true, schema: request.jsonSchema.schema },
        }
      : undefined,
    tools: request.tools?.length
      ? request.tools.map((t) => ({
          type: "function" as const,
          function: { name: t.name, description: t.description, parameters: t.parameters },
        }))
      : undefined,
    tool_choice: request.tools?.length ? (request.toolChoice ?? "auto") : undefined,
  });

  const failure = (err: unknown): LlmError => {
    const status = err instanceof Groq.APIError ? err.status : undefined;
    const retryAfter = err instanceof Groq.APIError ? Number(err.headers?.get("retry-after")) : NaN;
    return new LlmError(
      `Groq request failed${status ? ` (${status})` : ""}`,
      status,
      err,
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    );
  };

  // Nobody waits on background work, so it never retries; the gate already paces it.
  const callOptions = (request: CompleteRequest) => ({
    signal: request.signal,
    ...(request.priority === "background" ? { maxRetries: 0 } : {}),
  });

  return {
    async complete(request: CompleteRequest): Promise<CompleteResponse> {
      let completion: Groq.Chat.ChatCompletion;
      try {
        completion = await client.chat.completions.create(params(request), callOptions(request));
      } catch (err) {
        throw failure(err);
      }

      const choice = completion.choices[0];
      if (!choice) throw new LlmError("Groq returned no choices");

      return {
        text: choice.message.content ?? "",
        finishReason: choice.finish_reason,
        toolCalls: (choice.message.tool_calls ?? []).map((call) => ({
          id: call.id,
          type: "function",
          function: { name: call.function.name, arguments: call.function.arguments },
        })),
        usage: completion.usage && {
          promptTokens: completion.usage.prompt_tokens,
          completionTokens: completion.usage.completion_tokens,
          totalTokens: completion.usage.total_tokens,
        },
      };
    },

    async *stream(request: CompleteRequest): AsyncIterable<LlmStreamChunk> {
      let stream: AsyncIterable<Groq.Chat.ChatCompletionChunk>;
      try {
        stream = await client.chat.completions.create({ ...params(request), stream: true }, callOptions(request));
      } catch (err) {
        throw failure(err);
      }

      try {
        for await (const chunk of stream) {
          // Groq reports usage on the last chunk, which may carry no choices at all.
          const reported = chunk.x_groq?.usage;
          const delta = chunk.choices[0]?.delta;
          yield {
            text: delta?.content ?? undefined,
            toolCalls: delta?.tool_calls?.map((call) => ({
              index: call.index,
              id: call.id,
              name: call.function?.name,
              arguments: call.function?.arguments,
            })),
            usage: reported
              ? {
                  promptTokens: reported.prompt_tokens,
                  completionTokens: reported.completion_tokens,
                  totalTokens: reported.total_tokens,
                }
              : undefined,
          };
        }
      } catch (err) {
        throw failure(err);
      }
    },
  };
};
