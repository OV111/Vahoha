import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import type { LlmClient } from "@/shared/llm.js";
import type { LearnerContextPort } from "@/shared/ports.js";

/**
 * Everything the orchestrator needs from outside, passed in rather than
 * imported, so tests and evals can run it with fakes.
 */
export interface OrchestratorDeps {
  llm: LlmClient;
  learnerContext: LearnerContextPort;
  /** Run in order on every hook. */
  middleware?: readonly OrchestrationMiddleware[];
}
