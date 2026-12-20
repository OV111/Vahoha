import { z } from "zod";

export const ANSWER_MAX_CHARS = 8000;

export const teachBackInputSchema = z
  .object({
    answerText: z.string().trim().min(1).max(ANSWER_MAX_CHARS),
    /** A follow-up answer: grade this one criterion only. */
    focusCriterionId: z.string().trim().min(1).max(100).optional(),
  })
  .strict();

// The model only suggests scores. The backend drops unknown ids, clamps each score
// to its criterion's range and decides pass/fail (examEngineService.js).
export const teachBackOutputSchema = z
  .object({
    criteria: z
      .array(
        z
          .object({
            id: z.string().max(100),
            score: z.number(),
            evidence: z.string().max(2000),
            feedback: z.string().max(1000),
          })
          .strict(),
      )
      .max(30),
    misconceptionsDetected: z.array(z.string().max(100)).max(30),
    /** Empty strings when no criterion is weak, or when grading a follow-up. */
    followUpCriterionId: z.string().max(100),
    followUpQuestion: z.string().max(1000),
  })
  .strict();

export type TeachBackInput = z.infer<typeof teachBackInputSchema>;
export type TeachBackOutput = z.infer<typeof teachBackOutputSchema>;

/** Strict structured output; empty strings stand for "no follow-up" because strict mode has no optional fields. */
export const TEACH_BACK_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["criteria", "misconceptionsDetected", "followUpCriterionId", "followUpQuestion"],
  properties: {
    criteria: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "score", "evidence", "feedback"],
        properties: {
          id: { type: "string", description: "The criterion id from the rubric" },
          score: { type: "integer", description: "One of the criterion's listed level scores" },
          evidence: { type: "string", description: "Quote or paraphrase from the answer that justifies the score" },
          feedback: { type: "string", description: "One sentence" },
        },
      },
    },
    misconceptionsDetected: { type: "array", items: { type: "string" }, description: "Ids from the misconceptions list" },
    followUpCriterionId: { type: "string", description: "Id of the weakest criterion, or empty" },
    followUpQuestion: { type: "string", description: "One probing question about that criterion, or empty" },
  },
};
