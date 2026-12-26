import type { Budget } from "@/orchestration/core/types/budget.types.js";
import type { Principal } from "@/orchestration/core/types/principal.types.js";
import type { RequestSurface } from "@/shared/types/index.js";

export type { RequestSurface };

export type ContextRefKind =
  | "learner"
  | "progress"
  | "mastery"
  | "assessment"
  | "conversation"
  | "layer"
  | "challenge"
  | "capstone"
  | "resource"
  | "document"
  /** A live backend turn (mentor stream); its id unlocks the backend's internal routes for that turn. */
  | "turn"
  /** A grading rubric, read from the backend by id. */
  | "rubric"
  /** A public GitHub repository, by its URL. */
  | "repository"
  /** A topic (title or slug) that narrows a learner view to one topic. */
  | "topic";

/** For in-process callers (evals) only: the HTTP API never sets it, so a caller cannot lift its own limits. */
export interface RequestOptions {
  budget?: Partial<Budget>;
}

export interface ContextRef {
  kind: ContextRefKind;
  id: string;
  version?: string;
}

export interface OrchestrationRequest {
  requestId: string;
  idempotencyKey?: string;
  principal: Principal;
  /** The capability to run, by name (capabilities/registry.ts or agents/registry.ts). */
  capability: string;
  /** Where the request came from in the product. */
  surface: RequestSurface;
  input: unknown;
  contextRefs: ContextRef[];
  options?: RequestOptions;
  metadata?: Record<string, unknown>;
}
