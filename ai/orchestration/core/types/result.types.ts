import type { OrchestrationError, OrchestrationStatus, Usage } from "@/orchestration/core/types/execution.types.js";

export interface OrchestrationResult<T = unknown> {
  output: T;
  usage: Usage;
}

export interface OrchestrationResponse<T = unknown> {
  requestId: string;
  runId: string;
  traceId: string;
  status: OrchestrationStatus;
  result?: OrchestrationResult<T>;
  error?: OrchestrationError;
  usage: Usage;
  createdAt: string;
  finishedAt?: string;
}
