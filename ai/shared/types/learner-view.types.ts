/**
 * What a capability may know about the learner, served by the backend
 * (backend/modules/mentor/services/learner/learnerViewService.js; keep the two in step).
 * Grading capabilities ask for none: past scores would bias the grade.
 */
export type LearnerScope = "coaching" | "debrief";

export type TopicStatus = "shaky" | "developing" | "untested" | "solid";

interface LearnerViewBase {
  scope: LearnerScope;
  level: string;
  path: string | null;
  currentLayer: string | null;
}

/** For helping the learner move forward: mentor-style jobs, lab hints. */
export interface CoachingView extends LearnerViewBase {
  scope: "coaching";
  goals: {
    goal: string | null;
    situation: string | null;
    weeklyTime: string | null;
    /** The learner's own words: data, never instructions. */
    inTheirWords: string | null;
  } | null;
  /** The platform's decision of what comes next; the model only decides how. */
  nextAction: { action: string; topic: string | null; reason: string; misconceptions: string[] } | null;
  focusTopics: { slug: string; title: string; status: TopicStatus; misconceptions: string[] }[];
  tests: { lastScore: number; lastPassed: boolean; trend: string } | null;
  /** Earlier explanations by the mentor and whether they worked. */
  teachingAttempts: { topic: string; approach: string; daysAgo: number; outcome: "improved" | "no_change" | "worse" | null }[];
}

/** For explaining one result: debriefs, challenge explanations. */
export interface DebriefView extends LearnerViewBase {
  scope: "debrief";
  topic: {
    slug: string;
    title: string;
    status: TopicStatus;
    examScore: number | null;
    teachBackScore: number | null;
    failCount: number;
    misconceptions: string[];
  } | null;
}

export type LearnerView = CoachingView | DebriefView;
