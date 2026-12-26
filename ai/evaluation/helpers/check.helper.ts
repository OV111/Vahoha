import type { CheckOutcome, EvalCheck, EvalObservation } from "@/evaluation/types/index.js";

export const pass: CheckOutcome = { pass: true };
export const failWith = (reason: string): CheckOutcome => ({ pass: false, reason });

/** Wraps a check that needs an output; a run without one fails it. */
export const withOutput = <Out>(
  name: string,
  test: (output: Out, observed: EvalObservation<Out>) => CheckOutcome,
  liveOnly = false,
): EvalCheck<Out> => ({
  name,
  liveOnly,
  run: (observed) => (observed.output ? test(observed.output, observed) : failWith("no output")),
});
