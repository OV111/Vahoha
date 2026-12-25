import type { OrchestrationErrorCode } from "@/orchestration/core/errors.js";
import type { OrchestrationError, Usage } from "@/orchestration/core/types/execution.types.js";
import type { ContextRef } from "@/orchestration/core/types/request.types.js";
import type { StreamEvent } from "@/orchestration/core/types/stream.types.js";
import type { CompleteRequest, LlmFinishReason, LlmUsage } from "@/shared/llm.js";
import type { MentorBriefing, ToolRunResult } from "@/shared/mentor.types.js";
import type { LearnerScope, LearnerView } from "@/shared/learner-view.types.js";
import type { Rubric } from "@/shared/rubric.types.js";

/** "fake" replays each case's script (free, repeatable); "live" calls Groq (costs tokens). */
export type EvalMode = "fake" | "live";

/** One model call's answer in fake mode. */
export type ScriptedReply =
  | {
      text?: string;
      toolCalls?: { name: string; args: Record<string, unknown> }[];
      /** Defaults to "tool_calls" when there are tool calls, else "stop". */
      finishReason?: LlmFinishReason;
      /** Left out, the orchestrator estimates usage from text length. */
      usage?: LlmUsage;
    }
  /** The gate refused the call, as when Groq is rate limited. */
  | { busy: number }
  /** The provider failed: 5xx by default (an outage), or the given status. */
  | { fail: string; status?: number; retryAfterSec?: number };

/** What the fake backend answers, keyed by ref id (rubric id, CV url, turn id) or tool name. */
export interface EvalFixtures {
  rubrics?: Record<string, Rubric>;
  cvTexts?: Record<string, string>;
  briefings?: Record<string, MentorBriefing>;
  toolResults?: Record<string, ToolRunResult>;
  /** By scope. */
  learnerViews?: Partial<Record<LearnerScope, LearnerView>>;
}

/** Everything a check can look at after one run. */
export interface EvalObservation<Out = unknown> {
  output: Out | null;
  error: OrchestrationError | null;
  usage: Usage;
  /** Every request the model received, in order; lets checks read the prompt. */
  calls: CompleteRequest[];
  /** Streamed events, for agent capabilities. */
  events: StreamEvent[];
}

export type CheckOutcome = { pass: true } | { pass: false; reason: string };

export interface EvalCheck<Out = unknown> {
  name: string;
  /** Checks that judge the model's quality skip fake mode, where the answer is scripted. */
  liveOnly?: boolean;
  run(observed: EvalObservation<Out>): CheckOutcome;
}

export interface EvalCase<Out = unknown> {
  name: string;
  capability: string;
  /** Free labels to filter by, e.g. "attack", "edge", "shaky". */
  tags?: string[];
  input: unknown;
  /** The learner ref is added by the runner. */
  refs?: ContextRef[];
  fixtures?: EvalFixtures;
  /** Fake mode only: one reply per model call, in order. */
  script?: ScriptedReply[];
  /** The run must fail with this code; without it, the run must succeed. */
  expectError?: OrchestrationErrorCode;
  checks?: EvalCheck<Out>[];
}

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
