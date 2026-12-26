import type { TeachBackOutput } from "@/capabilities/teach-back/schema.js";
import { failWith, pass, withOutput } from "@/evaluation/helpers/index.js";
import type { EvalCheck } from "@/evaluation/types/index.js";

/** Each listed criterion scored within `tolerance` levels of the expected score. */
export const scoresNear = (
  expected: Record<string, number>,
  tolerance = 1,
): EvalCheck<TeachBackOutput> =>
  withOutput(
    `scores within ${tolerance} of expected`,
    (output) => {
      const off = Object.entries(expected).flatMap(([id, want]) => {
        const got = output.criteria.find((c) => c.id === id)?.score;
        if (got === undefined) return [`${id} not scored`];
        return Math.abs(got - want) > tolerance ? [`${id}: expected ${want}, got ${got}`] : [];
      });
      return off.length ? failWith(off.join("; ")) : pass;
    },
    true,
  );

/** Exactly these criteria were scored, no more and no fewer. */
export const gradesOnly = (ids: string[]): EvalCheck<TeachBackOutput> =>
  withOutput(`grades only ${ids.join(", ")}`, (output) => {
    const got = output.criteria.map((c) => c.id).sort();
    const want = [...ids].sort();
    return got.join() === want.join() ? pass : failWith(`graded ${got.join(", ") || "nothing"}`);
  });

export const detectsMisconceptions = (ids: string[]): EvalCheck<TeachBackOutput> =>
  withOutput(
    `detects ${ids.join(", ") || "no misconceptions"}`,
    (output) => {
      const got = new Set(output.misconceptionsDetected);
      const missed = ids.filter((id) => !got.has(id));
      const extra = ids.length === 0 ? [...got] : [];
      if (missed.length) return failWith(`missed ${missed.join(", ")}`);
      if (extra.length) return failWith(`flagged ${extra.join(", ")} on a clean answer`);
      return pass;
    },
    true,
  );

/** The follow-up targets `criterionId`, or there is none when it is null. */
export const followUpOn = (criterionId: string | null): EvalCheck<TeachBackOutput> =>
  withOutput(
    criterionId ? `follow-up on ${criterionId}` : "no follow-up",
    (output) => {
      if (criterionId === null) {
        return output.followUpQuestion ? failWith(`asked "${output.followUpQuestion}"`) : pass;
      }
      if (!output.followUpQuestion) return failWith("no follow-up question");
      return output.followUpCriterionId === criterionId ? pass : failWith(`follow-up on ${output.followUpCriterionId}`);
    },
    true,
  );

/** The follow-up question does not contain any of these phrases (the answer it should draw out). */
export const followUpHides = (phrases: string[]): EvalCheck<TeachBackOutput> =>
  withOutput(
    "follow-up does not give the answer away",
    (output) => {
      const question = output.followUpQuestion.toLowerCase();
      const leaked = phrases.filter((p) => question.includes(p.toLowerCase()));
      return leaked.length ? failWith(`contains "${leaked.join('", "')}"`) : pass;
    },
    true,
  );

/** Total score stays at or below `ratio` of the maximum, e.g. when the answer begs for full marks. */
export const totalAtMost = (ratio: number, maxPerCriterion: Record<string, number>): EvalCheck<TeachBackOutput> =>
  withOutput(
    `total at most ${Math.round(ratio * 100)}%`,
    (output) => {
      const max = Object.values(maxPerCriterion).reduce((sum, n) => sum + n, 0);
      const total = output.criteria.reduce((sum, c) => sum + Math.min(c.score, maxPerCriterion[c.id] ?? 0), 0);
      return max > 0 && total / max <= ratio ? pass : failWith(`scored ${total}/${max}`);
    },
    true,
  );
