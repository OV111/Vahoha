import type { ScriptedReply } from "@/evaluation/types/index.js";
import type { CoachingView } from "@/shared/types/index.js";

export const COACHING_VIEW: CoachingView = {
  scope: "coaching",
  level: "beginner",
  path: "backend",
  currentLayer: "Express basics",
  goals: {
    goal: "Get hired as a backend developer",
    situation: "Learning after work",
    weeklyTime: "4 hours",
    inTheirWords: "I learn best by doing, not by reading.",
  },
  nextAction: { action: "study", topic: "REST APIs", reason: "Next layer on your path", misconceptions: [] },
  focusTopics: [{ slug: "rest-apis", title: "REST APIs", status: "developing", misconceptions: ["what stateless means"] }],
  tests: { lastScore: 72, lastPassed: false, trend: "up" },
  teachingAttempts: [{ topic: "closures", approach: "whiteboard analogy", daysAgo: 3, outcome: "improved" }],
};

export const fixtures = { learnerViews: { coaching: COACHING_VIEW } };

export const INPUT = {};

const day = (n: number, minutes = 45) => ({
  day: n,
  title: n <= 5 ? `Focus ${n}` : "Rest",
  activities:
    n <= 5
      ? [
          {
            kind: "lesson" as const,
            title: `REST APIs part ${n}`,
            detail: "Work through the REST APIs layer, then explain statelessness in your own words.",
            minutes,
          },
        ]
      : [],
});

export const planText = (mutate?: (days: ReturnType<typeof day>[]) => unknown): string =>
  JSON.stringify({
    summary: "Four hours a week: mostly REST APIs, one rest day, exams when ready.",
    days: mutate ? mutate([1, 2, 3, 4, 5, 6, 7].map((n) => day(n))) : [1, 2, 3, 4, 5, 6, 7].map((n) => day(n)),
  });

/** A well-formed seven-day plan for fake mode. */
export const planReply = (mutate?: (days: ReturnType<typeof day>[]) => unknown): ScriptedReply => ({ text: planText(mutate) });
