import { z } from "zod";

// Everything the plan needs comes from the coaching learner view; the input stays empty.
export const studyPlanInputSchema = z.object({}).strict();

const ACTIVITY_KINDS = ["lesson", "practice", "exam", "review", "challenge"] as const;

const activitySchema = z
  .object({
    kind: z.enum(ACTIVITY_KINDS),
    title: z.string().trim().min(1).max(120),
    detail: z.string().trim().min(1).max(400),
    minutes: z.number().int().min(10).max(240),
  })
  .strict();

export const studyPlanOutputSchema = z
  .object({
    summary: z.string().max(600),
    days: z
      .array(
        z
          .object({
            /** 1–7, in order; day 1 is the first day of the plan. */
            day: z.number().int().min(1).max(7),
            title: z.string().trim().min(1).max(120),
            /** Empty means a deliberate rest day. */
            activities: z.array(activitySchema).max(5),
          })
          .strict(),
      )
      .length(7),
  })
  .strict();

export type StudyPlanInput = z.infer<typeof studyPlanInputSchema>;
export type StudyPlanOutput = z.infer<typeof studyPlanOutputSchema>;

/** Strict structured output. */
export const STUDY_PLAN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "days"],
  properties: {
    summary: { type: "string", description: "One or two sentences on how the week is shaped and why" },
    days: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "title", "activities"],
        properties: {
          day: { type: "integer", description: "1 through 7, in order" },
          title: { type: "string", description: "Short focus label for the day" },
          activities: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["kind", "title", "detail", "minutes"],
              properties: {
                kind: { type: "string", enum: ["lesson", "practice", "exam", "review", "challenge"] },
                title: { type: "string" },
                detail: { type: "string", description: "Exactly what to do, naming the topic or layer when known" },
                minutes: { type: "integer", description: "Estimated minutes, 10-240" },
              },
            },
          },
        },
      },
    },
  },
} as const;
