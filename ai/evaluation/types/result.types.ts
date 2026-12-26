import type { Usage } from "@/orchestration/core/types/index.js";
import type { EvalMode } from "@/evaluation/types/run.types.js";

export interface CaseResult {
  name: string;
  capability: string;
  tags: string[];
  passed: boolean;
  failures: { check: string; reason: string }[];
  /** Checks not run in this mode. */
  skipped: number;
  usage: Usage;
  durationMs: number;
}

export interface EvalRunSummary {
  mode: EvalMode;
  startedAt: string;
  results: CaseResult[];
  passed: number;
  total: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  durationMs: number;
}
