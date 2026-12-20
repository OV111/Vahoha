import { createBudgets } from "@/budgets/index.js";
import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import { createSecurity } from "@/security/index.js";

/**
 * The rules every run passes, in order: security cleans the prompt first, so the
 * budget guard measures what is really sent.
 */
export const createPolicies = (): OrchestrationMiddleware[] => [...createSecurity(), ...createBudgets()];
