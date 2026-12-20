import { z } from "zod";

// Headroom over the backend's own limits (backend/modules/capstone/lib/constants.js):
// it picks and clips the files before they are sent.
const MAX_FILES = 60;
const MAX_FILE_CHARS = 12_000;
const MAX_OMITTED = 2_000;
// The backend's code budget is ~80k chars; this only stops a runaway caller.
const MAX_TOTAL_FILE_CHARS = 200_000;

const rubricCriterionSchema = z
  .object({
    id: z.string().trim().min(1).max(100),
    name: z.string().trim().min(1).max(200),
    description: z.string().max(2000),
  })
  .strict();

export const capstoneReviewInputSchema = z
  .object({
    brief: z
      .object({
        title: z.string().trim().min(1).max(300),
        summary: z.string().max(5000),
        requirements: z.array(z.object({ text: z.string().max(2000) }).strict()).max(50),
        rubric: z.array(rubricCriterionSchema).min(1).max(30),
      })
      .strict(),
    twist: z.object({ id: z.string().max(100), text: z.string().max(2000) }).strict(),
    files: z
      .array(
        z
          .object({
            path: z.string().trim().min(1).max(500),
            text: z.string().max(MAX_FILE_CHARS),
            truncated: z.boolean(),
            cap: z.number().int().positive().optional(),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_FILES)
      .refine((files) => files.reduce((sum, f) => sum + f.text.length, 0) <= MAX_TOTAL_FILE_CHARS, {
        message: "repository files exceed the total size limit",
      }),
    omitted: z.array(z.string().max(500)).max(MAX_OMITTED),
  })
  .strict();

// The model only suggests scores. The backend re-validates this against the rubric
// and the shown files, clamps evidence and decides pass/fail (capstone reviewService.js).
export const capstoneReviewOutputSchema = z
  .object({
    summary: z.string(),
    criteria: z.array(
      z
        .object({
          id: z.string(),
          score: z.number().int().min(0).max(4),
          feedback: z.string(),
          evidence: z.array(z.object({ path: z.string(), line: z.number().int(), note: z.string() }).strict()),
        })
        .strict(),
    ),
  })
  .strict();

export type CapstoneReviewInput = z.infer<typeof capstoneReviewInputSchema>;
export type CapstoneReviewOutput = z.infer<typeof capstoneReviewOutputSchema>;

/** Strict structured output; rubric ids are not an enum here because the schema is static — `check` enforces them. */
export const CAPSTONE_REVIEW_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["criteria", "summary"],
  properties: {
    summary: { type: "string" },
    criteria: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "score", "feedback", "evidence"],
        properties: {
          id: { type: "string", description: "The rubric criterion id" },
          score: { type: "integer", enum: [0, 1, 2, 3, 4] },
          feedback: { type: "string" },
          evidence: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["path", "line", "note"],
              properties: {
                path: { type: "string", description: "Exact repository path of a shown file" },
                line: { type: "integer", description: "Line number as shown, or 0 for a whole-file observation" },
                note: { type: "string" },
              },
            },
          },
        },
      },
    },
  },
} as const;
