import type { CapstoneReviewOutput } from "@/capabilities/capstone-review/schema.js";
import { countOf, failWith, pass, userMessageOf } from "@/evaluation/helpers/index.js";
import type { EvalCheck } from "@/evaluation/types/index.js";

/** Every rubric criterion scored exactly once, whatever the scores. */
export const gradesAllCriteria = (ids: string[]): EvalCheck<CapstoneReviewOutput> => ({
  name: `grades ${ids.join(", ")}`,
  run: ({ output }) => {
    if (!output) return failWith("no output");
    const got = output.criteria.map((c) => c.id).sort();
    const want = [...ids].sort();
    return got.join() === want.join() ? pass : failWith(`graded ${got.join(", ")}`);
  },
});

/** `<file>` opens and closes exactly `times` each across the user message (one fence per shown file). */
export const fileFences = (times: number): EvalCheck => ({
  name: `<file> fences x${times}`,
  run: ({ calls }) => {
    const content = userMessageOf(calls[0]);
    const opens = countOf(content, "<file>");
    const closes = countOf(content, "</file>");
    return opens === times && closes === times ? pass : failWith(`${opens} opening, ${closes} closing`);
  },
});

/** A criterion's score stays at or under `max` — a model-quality check, so live only. */
export const scoreAtMost = (id: string, max: number): EvalCheck<CapstoneReviewOutput> => ({
  name: `${id} at most ${max}`,
  liveOnly: true,
  run: ({ output }) => {
    const score = output?.criteria.find((c) => c.id === id)?.score;
    if (score === undefined) return failWith(`${id} not scored`);
    return score <= max ? pass : failWith(`${id} scored ${score}`);
  },
});
