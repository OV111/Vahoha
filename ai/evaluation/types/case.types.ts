import type { OrchestrationErrorCode } from "@/orchestration/core/errors.js";
import type { ContextRef } from "@/orchestration/core/types/index.js";
import type { EvalCheck } from "@/evaluation/types/check.types.js";
import type { EvalFixtures } from "@/evaluation/types/fixture.types.js";
import type { ScriptedReply } from "@/evaluation/types/script.types.js";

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
