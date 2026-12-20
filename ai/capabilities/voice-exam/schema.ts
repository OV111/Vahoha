import { z } from "zod";

// Headroom over the backend's own limits: it builds the checklist and the turns.
const MAX_SUBTOPICS = 20;
const MAX_TURNS = 6;
const MAX_ANSWER_CHARS = 12_000;

export const voiceExamInputSchema = z
  .object({
    /** The checklist, from the backend's rubric for this topic. */
    subtopics: z
      .array(z.object({ title: z.string().trim().min(1).max(200), description: z.string().trim().max(1000) }).strict())
      .min(1)
      .max(MAX_SUBTOPICS),
    /** Each question asked and the learner's transcribed answer. */
    turns: z
      .array(z.object({ prompt: z.string().trim().min(1).max(1000), text: z.string().max(MAX_ANSWER_CHARS) }).strict())
      .min(1)
      .max(MAX_TURNS),
  })
  .strict();

export const voiceExamOutputSchema = z
  .object({
    subtopics: z.array(
      z
        .object({
          n: z.number().int().min(1),
          status: z.enum(["solid", "shallow", "missing"]),
          quote: z.string(),
        })
        .strict(),
    ),
  })
  .strict();

export const VOICE_EXAM_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["subtopics"],
  properties: {
    subtopics: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["n", "status", "quote"],
        properties: {
          n: { type: "integer" },
          status: { type: "string", enum: ["solid", "shallow", "missing"] },
          quote: { type: "string" },
        },
      },
    },
  },
} as const;

export type VoiceExamInput = z.infer<typeof voiceExamInputSchema>;
export type VoiceExamOutput = z.infer<typeof voiceExamOutputSchema>;
