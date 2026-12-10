import type { Budget } from "@/orchestration/core/types/budget.types.js";
import type { OrchestrationContext } from "@/orchestration/core/types/execution.types.js";
import type { OrchestrationRequest } from "@/orchestration/core/types/request.types.js";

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
    stepResults: [],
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
