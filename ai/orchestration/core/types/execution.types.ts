import type { Budget } from "@/orchestration/core/types/budget.types.js";
import type { OrchestrationRequest } from "@/orchestration/core/types/request.types.js";

export type OrchestrationStatus =
  | "received"
  | "understanding"
  | "planning"
  | "executing"
  | "validating"
  | "completed"
  | "failed"
  | "cancelled";

export interface Usage {
  model?: string;
  inputTokens: number;
  outputTokens: number;
  cachedReadTokens?: number;
  costUsd: number;
  iterations: number;
  /** True when a round reported no usage and its tokens were estimated from text length. */
  estimated?: boolean;
  durationMs: number;
}

export interface OrchestrationError {
  code: string;
  message: string;
  retryable: boolean;
  details?: Record<string, unknown>;
}

export interface OrchestrationContext {
  runId: string;
  traceId: string;
  status: OrchestrationStatus;
  startedAt: string;
  request: OrchestrationRequest;
  budget: Budget;
  /** Summed over every model round of the run. */
  usage: Usage;
}
