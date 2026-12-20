import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import type { LlmClient } from "@/shared/llm.js";
import type { DocumentPort, LearnerViewPort, MentorBriefingPort, RubricPort, ToolPort } from "@/shared/ports.js";

/**
 * Everything the orchestrator needs from outside, passed in rather than
 * imported, so tests and evals can run it with fakes.
 */
export interface OrchestratorDeps {
  llm: LlmClient;
  /** The learner, as the backend lets one kind of job see them. */
  learnerView?: LearnerViewPort;
  mentorBriefing?: MentorBriefingPort;
  documents?: DocumentPort;
  rubrics?: RubricPort;
  /** Runs the tools agent capabilities call. */
  tools?: ToolPort;
  /** Run in order on every hook. */
  middleware?: readonly OrchestrationMiddleware[];
}
