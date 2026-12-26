import type { ModelTier } from "@/shared/types/index.js";

export interface ModelRoute {
  tier: ModelTier;
  /** May answer when `tier` is down. Unset where a weaker answer is worse than none. */
  fallback?: ModelTier;
}

/**
 * Which model answers each capability: the one place to change it. The caller
 * never picks the model. Grading never falls back, because a weaker model would
 * grade learners by a different standard.
 */
const ROUTES: Record<string, ModelRoute> = {
  // A weaker mentor beats none while the main model is down; SolutionGuard still applies.
  mentor: { tier: "default", fallback: "small" },
  "mentor-title": { tier: "small" },
  "mentor-summary": { tier: "small" },
  // Extracting facts is easy enough for the small model.
  "cv-review": { tier: "default", fallback: "small" },
  "teach-back": { tier: "default" },
  "voice-exam": { tier: "default" },
  "capstone-review": { tier: "default" },
};

// Main model, no fallback: the safe choice for a capability that has no route yet, such as a new grader.
const DEFAULT_ROUTE: ModelRoute = { tier: "default" };

export const routeModel = (capability: string): ModelRoute => ROUTES[capability] ?? DEFAULT_ROUTE;
