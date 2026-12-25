import type { ScriptedReply } from "@/evaluation/eval.types.js";
import {
  LlmBusyError,
  LlmError,
  type CompleteRequest,
  type CompleteResponse,
  type LlmClient,
  type LlmStreamChunk,
  type LlmToolCall,
} from "@/shared/llm.js";

export interface FakeLlm extends LlmClient {
  /** Every request received, in order, without its abort signal. */
  readonly calls: CompleteRequest[];
}

// Small enough that stream filters (SolutionGuard) see text split across chunks, as they do live.
const CHUNK_CHARS = 24;

/**
 * A model that answers from a script, one reply per call, and records what it was
 * asked. Running past the end of the script is a broken case, so it throws.
 */
export function createFakeLlm(script: readonly ScriptedReply[]): FakeLlm {
  const calls: CompleteRequest[] = [];
  let next = 0;
  let callIds = 0;

  const take = (request: CompleteRequest) => {
    request.signal?.throwIfAborted();
    const { signal: _signal, ...recorded } = request;
    calls.push(recorded);

    const reply = script[next++];
    if (!reply) throw new Error(`fake llm: no scripted reply for call ${next}`);
    if ("busy" in reply) throw new LlmBusyError(reply.busy);
    if ("fail" in reply) throw new LlmError(reply.fail, reply.status ?? 503, undefined, reply.retryAfterSec);

    const toolCalls: LlmToolCall[] = (reply.toolCalls ?? []).map((call) => ({
      id: `call_${++callIds}`,
      type: "function",
      function: { name: call.name, arguments: JSON.stringify(call.args) },
    }));
    return {
      text: reply.text ?? "",
      toolCalls,
      finishReason: reply.finishReason ?? (toolCalls.length ? "tool_calls" : "stop"),
      usage: reply.usage,
    };
  };

  return {
    calls,

    async complete(request): Promise<CompleteResponse> {
      const reply = take(request);
      return {
        text: reply.text,
        finishReason: reply.finishReason,
        toolCalls: reply.toolCalls.length ? reply.toolCalls : undefined,
        usage: reply.usage,
      };
    },

    async *stream(request): AsyncIterable<LlmStreamChunk> {
      const reply = take(request);
      for (let i = 0; i < reply.text.length; i += CHUNK_CHARS) {
        request.signal?.throwIfAborted();
        yield { text: reply.text.slice(i, i + CHUNK_CHARS) };
      }
      if (reply.toolCalls.length) {
        yield {
          toolCalls: reply.toolCalls.map((call, index) => ({
            index,
            id: call.id,
            name: call.function.name,
            arguments: call.function.arguments,
          })),
        };
      }
      if (reply.usage) yield { usage: reply.usage };
    },
  };
}
