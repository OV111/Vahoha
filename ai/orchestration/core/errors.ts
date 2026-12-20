import type { OrchestrationError } from "@/orchestration/core/types/execution.types.js";

export type OrchestrationErrorCode =
  | "no_capability"
  | "invalid_input"
  | "blocked"
  | "budget_exceeded"
  | "llm_failed"
  | "busy"
  | "invalid_output"
  | "timeout"
  | "context_failed"
  | "cancelled"
  | "internal";

/** Thrown by orchestration steps; the orchestrator turns it into a failed response. */
export class OrchestrationFailure extends Error {
  constructor(
    readonly code: OrchestrationErrorCode,
    message: string,
    readonly retryable = false,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "OrchestrationFailure";
  }
}

/** The run's signal fired: the caller went away, or the run hit its time limit. */
export function abortFailure(signal: AbortSignal): OrchestrationFailure {
  const timedOut = (signal.reason as { name?: string } | undefined)?.name === "TimeoutError";
  return timedOut
    ? new OrchestrationFailure("timeout", "The AI took too long to answer", true)
    : new OrchestrationFailure("cancelled", "The request was cancelled");
}

// Messages of unknown errors may carry internals (stack, driver text), so only
// OrchestrationFailure messages reach the caller.
export function toOrchestrationError(error: unknown): OrchestrationError {
  if (error instanceof OrchestrationFailure) {
    return {
      code: error.code,
      message: error.message,
      retryable: error.retryable,
      ...(error.details ? { details: error.details } : {}),
    };
  }
  return { code: "internal", message: "Orchestration failed", retryable: false };
}
