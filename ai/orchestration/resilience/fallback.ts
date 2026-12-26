import { createCircuit, type Circuit, type CircuitOptions, type CircuitState } from "@/orchestration/resilience/circuit.js";
import { isProviderOutage, LlmBusyError, LlmUnavailableError } from "@/shared/errors.js";
import type { CompleteRequest, CompleteResponse, LlmClient, LlmStreamChunk, ModelTier } from "@/shared/types/index.js";

export type ResilienceEvent =
  | { type: "circuit"; tier: ModelTier; state: CircuitState }
  | { type: "fallback"; from: ModelTier; to: ModelTier; reason: "outage" | "circuit_open" }
  | { type: "retry"; tier: ModelTier };

export interface ResilienceOptions {
  circuit?: Omit<CircuitOptions, "onChange">;
  onEvent?(event: ResilienceEvent): void;
}

type Outcome = "up" | "down" | "unknown";

// Aborts and busy gates say nothing about the provider; a 4xx means it answered.
const outcomeOf = (error: unknown, request: CompleteRequest): Outcome => {
  if (request.signal?.aborted) return "unknown";
  if (isProviderOutage(error)) return "down";
  return error instanceof LlmBusyError ? "unknown" : "up";
};

const settle = (circuit: Circuit, outcome: Outcome) => {
  if (outcome === "up") circuit.success();
  else if (outcome === "down") circuit.failure();
  else circuit.release();
};

/**
 * Wraps the LLM gateway. One circuit per tier. After an outage the call gets one
 * second chance: the request's `fallbackTier` if it names one, else the same tier
 * once more (through the gate, unlike the SDK's own retries). An open circuit
 * skips straight to the fallback, or fails fast without one. A stream gets its
 * second chance only before its first chunk: text already sent cannot be taken back.
 */
export function createResilientLlm(llm: LlmClient, options: ResilienceOptions = {}): LlmClient {
  const circuits = new Map<ModelTier, Circuit>();
  const circuitFor = (tier: ModelTier) => {
    let circuit = circuits.get(tier);
    if (!circuit) {
      circuit = createCircuit({ ...options.circuit, onChange: (state) => options.onEvent?.({ type: "circuit", tier, state }) });
      circuits.set(tier, circuit);
    }
    return circuit;
  };

  const plan = (request: CompleteRequest) => {
    const primary = request.tier ?? "default";
    const fallback = request.fallbackTier && request.fallbackTier !== primary ? request.fallbackTier : null;
    const second = fallback ?? primary;
    const secondRequest = fallback ? { ...request, tier: fallback, fallbackTier: undefined } : request;
    return { primary, fallback, second, secondRequest };
  };

  const announce = (primary: ModelTier, fallback: ModelTier | null, reason: "outage" | "circuit_open") =>
    options.onEvent?.(fallback ? { type: "fallback", from: primary, to: fallback, reason } : { type: "retry", tier: primary });

  const unavailable = (tier: ModelTier) => new LlmUnavailableError(circuitFor(tier).retryAfterSec());

  return {
    async complete(request): Promise<CompleteResponse> {
      const { primary, fallback, second, secondRequest } = plan(request);
      const main = circuitFor(primary);
      let reason: "outage" | "circuit_open" = "circuit_open";

      if (main.allow()) {
        try {
          const response = await llm.complete(request);
          main.success();
          return response;
        } catch (error) {
          const outcome = outcomeOf(error, request);
          settle(main, outcome);
          if (outcome !== "down") throw error;
          reason = "outage";
        }
      } else if (!fallback) {
        throw unavailable(primary);
      }

      const backup = circuitFor(second);
      if (!backup.allow()) throw unavailable(second);
      announce(primary, fallback, reason);
      try {
        const response = await llm.complete(secondRequest);
        backup.success();
        return fallback ? { ...response, tier: fallback } : response;
      } catch (error) {
        settle(backup, outcomeOf(error, request));
        throw error;
      }
    },

    async *stream(request): AsyncIterable<LlmStreamChunk> {
      const { primary, fallback, second, secondRequest } = plan(request);

      // Streams one request. Returns false when it failed before its first chunk with an outage.
      async function* attempt(req: CompleteRequest, circuit: Circuit, canRetry: boolean) {
        const tier = req.tier ?? "default";
        let started = false;
        let outcome: Outcome = "unknown";
        try {
          for await (const chunk of llm.stream(req)) {
            started = true;
            yield tier === primary ? chunk : { ...chunk, tier };
          }
          outcome = "up";
          return true;
        } catch (error) {
          outcome = outcomeOf(error, request);
          if (outcome === "down" && !started && canRetry) return false;
          throw error;
        } finally {
          // Also runs when the reader stops early (the learner left).
          settle(circuit, outcome);
        }
      }

      const main = circuitFor(primary);
      let reason: "outage" | "circuit_open" = "circuit_open";
      if (main.allow()) {
        const done = yield* attempt(request, main, true);
        if (done) return;
        reason = "outage";
      } else if (!fallback) {
        throw unavailable(primary);
      }

      const backup = circuitFor(second);
      if (!backup.allow()) throw unavailable(second);
      announce(primary, fallback, reason);
      yield* attempt(secondRequest, backup, false);
    },
  };
}
