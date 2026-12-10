import type { OrchestrationError } from "@/orchestration/core/types/execution.types.js";

export type OrchestrationErrorCode =
  | "no_capability"
  | "invalid_input"
  | "blocked"
  | "budget_exceeded"
  | "llm_failed"
  | "invalid_output"
  | "timeout"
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
