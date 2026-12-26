import type { OrchestrationMiddleware } from "@/orchestration/core/types/index.js";
import type {
  DocumentPort,
  LearnerViewPort,
  LlmClient,
  MentorBriefingPort,
  RepositoryPort,
  RubricPort,
  ToolPort,
} from "@/shared/types/index.js";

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
  repositories?: RepositoryPort;
  /** Runs the tools of agents that don't bring their own (AgentTurn.runTool). */
  tools?: ToolPort;
  /** Run in order on every hook. */
  middleware?: readonly OrchestrationMiddleware[];
}
