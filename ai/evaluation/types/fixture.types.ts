import type {
  DocumentPort,
  LearnerScope,
  LearnerView,
  LearnerViewPort,
  MentorBriefing,
  MentorBriefingPort,
  RepositoryPort,
  Rubric,
  RubricPort,
  ToolPort,
  ToolRunResult,
} from "@/shared/types/index.js";

/** What the fake backend answers, keyed by ref id (rubric id, CV url, turn id) or tool name. */
export interface EvalFixtures {
  rubrics?: Record<string, Rubric>;
  cvTexts?: Record<string, string>;
  briefings?: Record<string, MentorBriefing>;
  toolResults?: Record<string, ToolRunResult>;
  /** By scope. */
  learnerViews?: Partial<Record<LearnerScope, LearnerView>>;
  /** By URL: each file's text by its path, or how GitHub fails. */
  repositories?: Record<string, Record<string, string> | "not_found" | "unavailable">;
}

export type FixturePorts = MentorBriefingPort & DocumentPort & RubricPort & ToolPort & LearnerViewPort & RepositoryPort;
