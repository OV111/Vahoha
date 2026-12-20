import type { Capability } from "@/capabilities/capability.types.js";
import { OrchestrationFailure } from "@/orchestration/core/errors.js";
import { buildStudyPlanMessages, checkStudyPlan, parseStudyPlanReply } from "@/capabilities/study-plan/prompt.js";
import {
  STUDY_PLAN_JSON_SCHEMA,
  studyPlanInputSchema,
  studyPlanOutputSchema,
  type StudyPlanInput,
  type StudyPlanOutput,
} from "@/capabilities/study-plan/schema.js";

/**
 * Builds a seven-day study plan from the learner's coaching view. It only
 * suggests the schedule: whatever consumes it decides and saves.
 */
export const studyPlanCapability: Capability<StudyPlanInput, StudyPlanOutput> = {
  name: "study-plan",
  input: studyPlanInputSchema,
  output: studyPlanOutputSchema,
  needs: { learner: "coaching" },
  model: {
    jsonSchema: { name: "study_plan", schema: STUDY_PLAN_JSON_SCHEMA },
    temperature: 0.4,
    maxTokens: 4096,
  },
  limits: { maxIterations: 2, maxDurationMs: 45_000, maxOutputTokens: 4096, maxInputTokens: 8_000 },
  buildMessages: (_input, context) => {
    // Without the coaching view there is nothing to plan from.
    if (!context.learner) throw new OrchestrationFailure("context_failed", "The learner's coaching view is unavailable", true);
    return buildStudyPlanMessages(context.learner);
  },
  parse: parseStudyPlanReply,
  check: checkStudyPlan,
};

export type { StudyPlanInput, StudyPlanOutput } from "@/capabilities/study-plan/schema.js";
