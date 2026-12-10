import type { Budget } from "@/orchestration/core/types/budget.types.js";
import type { LearnerSnapshot } from "@/orchestration/core/types/learner.types.js";
import type { ExecutionPlan, Intent } from "@/orchestration/core/types/plan.types.js";
import type { PolicyDecision } from "@/orchestration/core/types/policy.types.js";
import type { OrchestrationRequest } from "@/orchestration/core/types/request.types.js";

export type OrchestrationStatus =
  | "received"
  | "understanding"
  | "planning"
  | "executing"
  | "validating"
  | "completed"
  | "failed"
  | "cancelled";

export type StepStatus = "pending" | "running" | "completed" | "failed" | "skipped";

export interface Usage {
  model?: string;
  inputTokens: number;
  outputTokens: number;
  cachedReadTokens?: number;
  costUsd: number;
  iterations: number;
  durationMs: number;
}

export interface Evidence {
  source: string;
  ref?: string;
  claim: string;
  score?: number;
}

export interface OrchestrationError {
  code: string;
  message: string;
  retryable: boolean;
  details?: Record<string, unknown>;
}

export interface StepResult {
  stepId: string;
  status: StepStatus;
  output?: unknown;
  evidence: Evidence[];
  usage: Usage;
  error?: OrchestrationError;
  startedAt?: string;
  finishedAt?: string;
}

export interface OrchestrationContext {
  runId: string;
  traceId: string;
  status: OrchestrationStatus;
  startedAt: string;
  request: OrchestrationRequest;
  intent?: Intent;
  plan?: ExecutionPlan;
  learner?: LearnerSnapshot;
  conversation?: unknown[];
  resources?: unknown[];
  stepResults: StepResult[];
  policy?: PolicyDecision;
  budget: Budget;
  /** Summed over every model round of the run. */
  usage: Usage;
}
