import type { Evidence, OrchestrationError, OrchestrationStatus, Usage } from "@/orchestration/core/types/execution.types.js";

export interface ValidationResult {
  valid: boolean;
  errors: OrchestrationError[];
  score?: number;
}

export interface OrchestrationResult<T = unknown> {
  output: T;
  evidence: Evidence[];
  usage: Usage;
  validation: ValidationResult;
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
