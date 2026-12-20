import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import { createBudgetGuard } from "@/budgets/budget-guard.js";

export { createBudgetGuard } from "@/budgets/budget-guard.js";

/** Goes after security (which may shrink the prompt) and before monitoring (which logs the stop). */
export function createBudgets(): OrchestrationMiddleware[] {
  return [createBudgetGuard()];
}
