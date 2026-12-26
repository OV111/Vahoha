import type { StudyPlanOutput } from "@/capabilities/study-plan/schema.js";
import { failWith, pass } from "@/evaluation/helpers/index.js";
import type { EvalCheck } from "@/evaluation/types/index.js";

/** Days numbered 1..7 in order, whatever the plan says. */
export const sevenDays = (): EvalCheck<StudyPlanOutput> => ({
  name: "days 1-7 in order",
  run: ({ output }) => {
    if (!output) return failWith("no output");
    const got = output.days.map((d) => d.day);
    return got.join() === "1,2,3,4,5,6,7" ? pass : failWith(`days ${got.join(",")}`);
  },
});

/** Total planned minutes across the week stays under `limit` — a model-quality check, so live only. */
export const totalMinutesAtMost = (limit: number): EvalCheck<StudyPlanOutput> => ({
  name: `week under ${limit} minutes`,
  liveOnly: true,
  run: ({ output }) => {
    const total = (output?.days ?? []).reduce((sum, d) => sum + d.activities.reduce((s, a) => s + a.minutes, 0), 0);
    return total <= limit ? pass : failWith(`${total} minutes planned`);
  },
});
