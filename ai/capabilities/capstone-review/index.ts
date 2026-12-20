import type { Capability } from "@/capabilities/capability.types.js";
import {
  buildCapstoneReviewMessages,
  checkCapstoneReview,
  parseCapstoneReviewReply,
} from "@/capabilities/capstone-review/prompt.js";
import {
  CAPSTONE_REVIEW_JSON_SCHEMA,
  capstoneReviewInputSchema,
  capstoneReviewOutputSchema,
  type CapstoneReviewInput,
  type CapstoneReviewOutput,
} from "@/capabilities/capstone-review/schema.js";

/**
 * Scores a capstone repository against the brief's rubric. It only suggests
 * per-criterion scores: the backend re-validates them, clamps evidence, computes
 * the weighted total and decides pass/fail.
 */
export const capstoneReviewCapability: Capability<CapstoneReviewInput, CapstoneReviewOutput> = {
  name: "capstone-review",
  input: capstoneReviewInputSchema,
  output: capstoneReviewOutputSchema,
  needs: { learner: false },
  model: {
    jsonSchema: { name: "capstone_review", schema: CAPSTONE_REVIEW_JSON_SCHEMA },
    temperature: 0.1,
    // Reasoning counts here too; a full rubric with evidence runs well past 2000 visible tokens.
    maxTokens: 8000,
  },
  limits: { maxIterations: 2, maxDurationMs: 90_000, maxOutputTokens: 8000, maxInputTokens: 32_000 },
  buildMessages: (input) => buildCapstoneReviewMessages(input),
  parse: parseCapstoneReviewReply,
  check: checkCapstoneReview,
};

export type { CapstoneReviewInput, CapstoneReviewOutput } from "@/capabilities/capstone-review/schema.js";
