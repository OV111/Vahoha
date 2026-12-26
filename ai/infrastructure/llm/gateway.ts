import type { LlmGate } from "@/infrastructure/llm/gate.js";
import { CHARS_PER_TOKEN } from "@/shared/constants.js";
import { LlmError } from "@/shared/errors.js";
import type { CompleteRequest, LlmClient, LlmPriority } from "@/shared/types/index.js";

/**
 * Every model call goes through here: it waits its turn at the gate, frees its
 * slot when it ends (a stream after its last chunk) and pauses the gate when
 * the provider says 429. The orchestrator never sees the gate.
 */

// How long each kind of call may wait for its turn. Background work is skipped, not queued.
const MAX_WAIT_MS: Record<LlmPriority, number> = { continuation: 20_000, interactive: 10_000, background: 0 };
const DEFAULT_OUTPUT_TOKENS = 2000;
const DEFAULT_RETRY_AFTER_SEC = 5;
const MAX_RETRY_AFTER_SEC = 60;

const estimateTokens = (request: CompleteRequest): number =>
  Math.ceil((JSON.stringify(request.messages).length + (request.tools ? JSON.stringify(request.tools).length : 0)) / CHARS_PER_TOKEN) +
  (request.maxTokens ?? DEFAULT_OUTPUT_TOKENS);

export function createLlmGateway(client: LlmClient, gate: LlmGate): LlmClient {
  const noteRateLimit = (error: unknown) => {
    if (error instanceof LlmError && error.status === 429) {
      gate.pause(Math.min(error.retryAfterSec ?? DEFAULT_RETRY_AFTER_SEC, MAX_RETRY_AFTER_SEC));
    }
  };

  const admit = (request: CompleteRequest) => {
    const priority = request.priority ?? "interactive";
    return gate.acquire({ cost: estimateTokens(request), priority, maxWaitMs: MAX_WAIT_MS[priority] });
  };

  return {
    async complete(request) {
      const permit = await admit(request);
      try {
        const response = await client.complete(request);
        permit.done(response.usage?.totalTokens);
        return response;
      } catch (error) {
        permit.done();
        noteRateLimit(error);
        throw error;
      }
    },

    async *stream(request) {
      const permit = await admit(request);
      let used: number | undefined;
      try {
        for await (const chunk of client.stream(request)) {
          if (chunk.usage?.totalTokens) used = chunk.usage.totalTokens;
          yield chunk;
        }
      } catch (error) {
        noteRateLimit(error);
        throw error;
      } finally {
        // Also runs when the consumer stops reading (the learner left).
        permit.done(used);
      }
    },
  };
}
