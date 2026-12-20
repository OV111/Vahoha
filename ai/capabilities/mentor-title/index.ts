import type { Capability } from "@/capabilities/capability.types.js";
import { buildTitleMessages, sanitizeTitle } from "@/capabilities/mentor-title/prompt.js";
import {
  mentorTitleInputSchema,
  mentorTitleOutputSchema,
  type MentorTitleInput,
  type MentorTitleOutput,
} from "@/capabilities/mentor-title/schema.js";

/** Names a chat from its first message. Cosmetic: on failure the backend keeps its placeholder. */
export const mentorTitleCapability: Capability<MentorTitleInput, MentorTitleOutput> = {
  name: "mentor-title",
  input: mentorTitleInputSchema,
  output: mentorTitleOutputSchema,
  needs: { learner: false },
  // max_tokens covers the reasoning as well as the four-word title.
  model: { tier: "small", priority: "background", reasoningEffort: "low", temperature: 0.3, maxTokens: 80 },
  limits: { maxIterations: 1, maxDurationMs: 10_000 },
  buildMessages: (input) => buildTitleMessages(input),
  parse: (response) => ({ title: sanitizeTitle(response.text) }),
  check: (output) => ({ ok: true, output }),
};

export type { MentorTitleInput, MentorTitleOutput } from "@/capabilities/mentor-title/schema.js";
