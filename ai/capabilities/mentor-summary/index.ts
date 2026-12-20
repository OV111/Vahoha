import type { Capability } from "@/capabilities/capability.types.js";
import { buildSummaryMessages, sanitizeSummary } from "@/capabilities/mentor-summary/prompt.js";
import {
  mentorSummaryInputSchema,
  mentorSummaryOutputSchema,
  type MentorSummaryInput,
  type MentorSummaryOutput,
} from "@/capabilities/mentor-summary/schema.js";

/** Folds old chat turns into running notes. On failure the backend keeps the previous notes. */
export const mentorSummaryCapability: Capability<MentorSummaryInput, MentorSummaryOutput> = {
  name: "mentor-summary",
  input: mentorSummaryInputSchema,
  output: mentorSummaryOutputSchema,
  needs: { learner: false },
  model: { tier: "small", priority: "background", reasoningEffort: "low", temperature: 0.2, maxTokens: 700 },
  // A fold is up to 60 messages of 800 chars.
  limits: { maxIterations: 1, maxDurationMs: 20_000, maxInputTokens: 16_000 },
  buildMessages: (input) => buildSummaryMessages(input),
  parse: (response) => ({ summary: sanitizeSummary(response.text) }),
  check: (output) => ({ ok: true, output }),
};

export type { MentorSummaryInput, MentorSummaryOutput } from "@/capabilities/mentor-summary/schema.js";
