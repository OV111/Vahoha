import { randomUUID } from "node:crypto";
import { createExecutionContext } from "@/orchestration/core/execution-context.js";
import type { Budget } from "@/orchestration/core/types/budget.types.js";
import type { Usage } from "@/orchestration/core/types/execution.types.js";
import type { OrchestrationRequest } from "@/orchestration/core/types/request.types.js";
import type { OrchestrationResponse } from "@/orchestration/core/types/result.types.js";

const DEFAULT_BUDGET: Budget = {
  maxInputTokens: 8000,
  maxOutputTokens: 2000,
  maxCostUsd: 0.1,
  maxDurationMs: 30_000,
  maxIterations: 5,
};

export const runOrchestration = async (
  request: OrchestrationRequest,
): Promise<OrchestrationResponse> => {
  const startedMs = Date.now();
  const context = createExecutionContext({
    runId: randomUUID(),
    traceId: randomUUID(),
    request,
    budget: {
      ...DEFAULT_BUDGET,
      ...request.options?.budget,
    },
  });

  context.status = "completed";

  const usage: Usage = {
    inputTokens: 0,
    outputTokens: 0,
    costUsd: 0,
    iterations: 0,
    durationMs: Date.now() - startedMs,
  };

  return {
    requestId: request.requestId,
    runId: context.runId,
    traceId: context.traceId,
    status: context.status,
    result: {
      output: {
        acknowledged: true,
      },
      evidence: [],
      usage,
      validation: {
        valid: true,
        errors: [],
      },
    },
    usage,
    createdAt: context.startedAt,
    finishedAt: new Date().toISOString(),
  };
};
