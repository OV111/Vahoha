export type PlanStepKind = "capability" | "workflow" | "agent" | "tool" | "llm" | "validation";

export type RouteTargetKind = Exclude<PlanStepKind, "validation">;

export interface Intent {
  kind: string;
  confidence: number;
  entities: Record<string, unknown>;
}

export interface StepBudget {
  maxTokens?: number;
  maxDurationMs?: number;
  maxRetries?: number;
}

export interface RouteTarget {
  kind: RouteTargetKind;
  name: string;
  ref: string;
}

export interface PlanStep {
  id: string;
  kind: PlanStepKind;
  name: string;
  input: unknown;
  dependsOn: string[];
  target?: RouteTarget;
  budget?: StepBudget;
}

export interface ExecutionPlan {
  goal: string;
  intent: Intent;
  steps: PlanStep[];
  policyTags: string[];
}
