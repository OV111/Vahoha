import { OrchestrationFailure } from "@/orchestration/core/errors.js";
import type { ModelRequest, OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import type { OrchestrationContext } from "@/orchestration/core/types/execution.types.js";

// Same estimate the gateway uses for the gate; good enough for a ceiling.
const CHARS_PER_TOKEN = 3.5;

const estimateInputTokens = (request: ModelRequest): number =>
  Math.ceil(
    (JSON.stringify(request.messages).length + (request.tools ? JSON.stringify(request.tools).length : 0)) /
      CHARS_PER_TOKEN,
  );

/**
 * Enforces the run's input and cost limits (orchestrator defaults, then each
 * capability's `limits`) before every model round, so a runaway agent loop or an
 * oversized prompt stops with "budget_exceeded" instead of spending.
 */
export function createBudgetGuard(): OrchestrationMiddleware {
  return {
    name: "budget-guard",
    beforeModel: (run: OrchestrationContext, request: ModelRequest) => {
      if (run.usage.costUsd >= run.budget.maxCostUsd) {
        throw new OrchestrationFailure("budget_exceeded", "This request used up its AI budget", false, {
          costUsd: run.usage.costUsd,
        });
      }
      const inputTokens = estimateInputTokens(request);
      if (inputTokens > run.budget.maxInputTokens) {
        throw new OrchestrationFailure("budget_exceeded", "This request is too large for the AI", false, { inputTokens });
      }
    },
  };
}
