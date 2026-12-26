import type { OrchestrationError, StreamEvent, Usage } from "@/orchestration/core/types/index.js";
import type { CompleteRequest } from "@/shared/types/index.js";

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
