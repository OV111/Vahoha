import type { Budget, OrchestrationContext, OrchestrationRequest } from "@/orchestration/core/types/index.js";

export interface CreateExecutionContextInput {
  runId: string;
  traceId: string;
  request: OrchestrationRequest;
  budget: Budget;
  startedAt?: string;
}

export function createExecutionContext(input: CreateExecutionContextInput): OrchestrationContext {
  return {
    runId: input.runId,
    traceId: input.traceId,
    status: "received",
    startedAt: input.startedAt ?? new Date().toISOString(),
    request: input.request,
    budget: input.budget,
    usage: {
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
      iterations: 0,
      durationMs: 0,
    },
  };
}
