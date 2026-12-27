import { PATH_SETUP, ABOUT_MAX } from "#shared/pathSetup.js";
import { toTopicSlug } from "../../../../utils/topicKey.js";
import { fail } from "../../../../utils/httpErrors.js";
import { getLearnerContext } from "./learnerContextService.js";

/**
 * The learner, as the AI service may see them: a projection of getLearnerContext
 * cut to what one kind of job needs. Must match ai/shared/types/learner-view.types.ts.
 *
 * Data minimisation happens here, at the source: the id, XP, streak, activity
 * times and team stats never leave, and a scope gets only its own fields.
 * Grading capabilities get no view at all: past scores would bias the grade.
 */

export const LEARNER_SCOPES = ["coaching", "debrief"];

const MAX_FOCUS_TOPICS = 5;
const MAX_MISCONCEPTIONS = 3;
const MAX_ATTEMPTS = 5;
const DAY_MS = 86_400_000;
const RANK = { shaky: 0, developing: 1, untested: 1, solid: 2 };

const misconceptionsOf = (topic) => (topic?.misconceptions ?? []).slice(0, MAX_MISCONCEPTIONS);

const outcomeOf = (was, now) => {
  if (!was || !now) return null;
  if (RANK[now] > RANK[was]) return "improved";
  return RANK[now] === RANK[was] ? "no_change" : "worse";
};

const goalsOf = (setup) =>
  setup
    ? {
        goal: PATH_SETUP.goal[setup.goal] ?? null,
        situation: PATH_SETUP.background[setup.background] ?? null,
        weeklyTime: PATH_SETUP.weeklyTime[setup.weeklyTime] ?? null,
        inTheirWords: typeof setup.about === "string" && setup.about ? setup.about.slice(0, ABOUT_MAX) : null,
      }
    : null;

const coachingView = (ctx, now) => {
  const statusBySlug = new Map(ctx.topics.map((t) => [t.slug, t.status]));
  const next = ctx.nextAction;
  return {
    goals: goalsOf(ctx.profile.setup),
    nextAction: next
      ? { action: next.action, topic: next.title ?? null, reason: next.reason, misconceptions: misconceptionsOf(next) }
      : null,
    focusTopics: ctx.topics
      .filter((t) => t.status !== "solid")
      .slice(0, MAX_FOCUS_TOPICS)
      .map((t) => ({ slug: t.slug, title: t.title, status: t.status, misconceptions: misconceptionsOf(t) })),
    tests:
      ctx.exams.lastScore === null
        ? null
        : { lastScore: ctx.exams.lastScore, lastPassed: ctx.exams.lastPassed, trend: ctx.exams.trend },
    teachingAttempts: (ctx.teachingAttempts ?? []).slice(0, MAX_ATTEMPTS).map((a) => ({
      topic: a.slug,
      approach: a.approach,
      daysAgo: Math.max(0, Math.round((now - new Date(a.at).getTime()) / DAY_MS)),
      outcome: outcomeOf(a.statusAtTime, statusBySlug.get(a.slug)),
    })),
  };
};

const debriefView = (ctx, topic) => {
  const slug = toTopicSlug(topic ?? "");
  const entry = slug ? ctx.topics.find((t) => t.slug === slug) : null;
  return {
    topic: entry
      ? {
          slug: entry.slug,
          title: entry.title,
          status: entry.status,
          examScore: entry.examScore ?? null,
          teachBackScore: entry.teachBackScore ?? null,
          failCount: entry.failCount ?? 0,
          misconceptions: misconceptionsOf(entry),
        }
      : null,
  };
};

/** One learner's view for `scope`; `topic` (a title or slug) narrows a debrief to one topic. */
export const getLearnerView = async (db, userId, scope, { topic = null, now = Date.now() } = {}) => {
  if (!LEARNER_SCOPES.includes(scope)) fail(400, "Unknown learner scope");
  if (topic !== null && (typeof topic !== "string" || topic.length > 120)) fail(400, "Invalid topic");

  const ctx = await getLearnerContext(db, userId);
  return {
    scope,
    level: ctx.profile.skillLevel,
    path: ctx.profile.activePath,
    currentLayer: ctx.profile.currentLayer,
    ...(scope === "coaching" ? coachingView(ctx, now) : debriefView(ctx, topic)),
  };
};
