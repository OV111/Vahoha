import type { CompleteResponse } from "@/shared/llm.js";
import type { ModelRequest } from "@/orchestration/core/middleware/middleware.types.js";
import { runHooks } from "@/orchestration/core/middleware/run-hooks.js";
import { OrchestrationFailure } from "@/orchestration/core/errors.js";
import type { OrchestratorDeps } from "@/orchestration/core/deps.js";
import type { OrchestrationContext } from "@/orchestration/core/types/execution.types.js";

/** One model round. Adds its usage to the run and enforces the run's limits. */
export async function callModel(
  deps: OrchestratorDeps,
  run: OrchestrationContext,
  request: ModelRequest,
  signal: AbortSignal,
): Promise<CompleteResponse> {
  if (run.usage.iterations >= run.budget.maxIterations) {
    throw new OrchestrationFailure("internal", "Too many model rounds for one request");
  }
  if (signal.aborted) throw new OrchestrationFailure("timeout", "The AI took too long to answer", true);

  const middleware = deps.middleware ?? [];
  await runHooks(middleware, "beforeModel", run, request);
  run.usage.iterations += 1;

  let response: CompleteResponse;
  try {
    response = await deps.llm.complete({ ...request, signal });
  } catch (error) {
    if (signal.aborted) throw new OrchestrationFailure("timeout", "The AI took too long to answer", true);
    console.error(`orchestration ${run.request.requestId}: model call failed`, error);
    throw new OrchestrationFailure("llm_failed", "The AI is unavailable right now", true);
  }

  run.usage.inputTokens += response.usage?.promptTokens ?? 0;
  run.usage.outputTokens += response.usage?.completionTokens ?? 0;
  await runHooks(middleware, "afterModel", run, response);
  return response;
}
