import { estimateInputTokens } from "@/budgets/helpers.js";
import { OrchestrationFailure } from "@/orchestration/core/errors.js";
import type { ModelRequest, OrchestrationContext, OrchestrationMiddleware } from "@/orchestration/core/types/index.js";

/**
 * Enforces the run's input and cost limits (budgets/limits.ts) before every model round, so a runaway agent loop or an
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

/** Goes after security (which may shrink the prompt) and before monitoring (which logs the stop). */
export function createBudgets(): OrchestrationMiddleware[] {
  return [createBudgetGuard()];
}
