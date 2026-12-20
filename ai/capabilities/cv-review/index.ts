import type { Capability } from "@/capabilities/capability.types.js";
import { buildCvMessages, parseCvReply } from "@/capabilities/cv-review/prompt.js";
import {
  CV_JSON_SCHEMA,
  cvReviewInputSchema,
  cvReviewOutputSchema,
  type CvReviewInput,
  type CvReviewOutput,
} from "@/capabilities/cv-review/schema.js";

/**
 * Extracts facts from the learner's CV for their Teams starting level. The CV is
 * named by a "document" ref and its text is read from the backend; the backend
 * turns the facts into a level by a fixed rule and stores them.
 */
export const cvReviewCapability: Capability<CvReviewInput, CvReviewOutput> = {
  name: "cv-review",
  input: cvReviewInputSchema,
  output: cvReviewOutputSchema,
  needs: { learner: false, cvText: true },
  model: {
    // Extracting facts is easy enough for the small model.
    fallback: "small",
    reasoningEffort: "low",
    jsonSchema: { name: "cv_extract", schema: CV_JSON_SCHEMA },
    temperature: 0,
    maxTokens: 2000,
  },
  limits: { maxIterations: 1, maxDurationMs: 45_000 },
  buildMessages: (_input, context) => buildCvMessages(context.cvText ?? ""),
  parse: parseCvReply,
};

export type { CvReviewInput, CvReviewOutput } from "@/capabilities/cv-review/schema.js";
