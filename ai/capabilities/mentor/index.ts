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
  model: { temperature: 0.7, maxTokens: 4096 },
  agent: {
    tools: MENTOR_TOOLS,
    maxToolRounds: MAX_TOOL_ROUNDS,
    createTurn: createMentorTurn,
  },
};

export type { MentorInput, MentorOutput } from "@/capabilities/mentor/schema.js";
