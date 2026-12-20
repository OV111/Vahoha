import type { Capability } from "@/capabilities/capability.types.js";
import {
  mentorInputSchema,
  mentorOutputSchema,
  type MentorInput,
  type MentorOutput,
} from "@/capabilities/mentor/schema.js";
import { MAX_TOOL_ROUNDS, MENTOR_TOOLS } from "@/capabilities/mentor/tools.js";
import { createMentorTurn } from "@/capabilities/mentor/turn.js";

/**
 * The Socratic mentor: a streamed answer with tools. Sessions, limits, the exam
 * pause and saving the turn stay in the backend; the chat and the learner's state
 * are read from it (the briefing), and its tools run there.
 */
export const mentorCapability: Capability<MentorInput, MentorOutput> = {
  name: "mentor",
  input: mentorInputSchema,
  output: mentorOutputSchema,
  needs: { learner: false, mentorBriefing: true },
  // A weaker mentor beats none while the main model is down; SolutionGuard still applies.
  model: { fallback: "small", temperature: 0.7, maxTokens: 4096 },
  // Tool rounds plus the last round without tools.
  // History is cut at 24k tokens; the system prompt, tools and tool results ride on top.
  limits: { maxIterations: MAX_TOOL_ROUNDS + 1, maxDurationMs: 120_000, maxOutputTokens: 4096, maxInputTokens: 40_000 },
  agent: {
    tools: MENTOR_TOOLS,
    maxToolRounds: MAX_TOOL_ROUNDS,
    createTurn: createMentorTurn,
  },
};

export type { MentorInput, MentorOutput } from "@/capabilities/mentor/schema.js";
