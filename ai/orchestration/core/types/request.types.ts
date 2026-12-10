import type { Budget } from "@/orchestration/core/types/budget.types.js";
import type { Principal } from "@/orchestration/core/types/principal.types.js";

export type RequestSurface =
  | "mentor"
  | "challenge"
  | "exam"
  | "voice"
  | "capstone"
  | "roadmap"
  | "api"
  | "internal";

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
  | "document";

export interface RequestOptions {
  model?: string;
  budget?: Partial<Budget>;
  dryRun?: boolean;
  stream?: boolean;
  locale?: string;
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
  surface: RequestSurface;
  input: unknown;
  contextRefs: ContextRef[];
  options?: RequestOptions;
  metadata?: Record<string, unknown>;
}
