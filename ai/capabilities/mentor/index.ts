import type { Capability } from "@/capabilities/capability.types.js";
import { checkMentorOutput } from "@/capabilities/mentor/guard.js";
import { buildMentorMessages } from "@/capabilities/mentor/prompt.js";
import {
  mentorInputSchema,
  mentorOutputSchema,
  type MentorInput,
  type MentorOutput,
} from "@/capabilities/mentor/schema.js";

export const mentorCapability: Capability<MentorInput, MentorOutput> = {
  name: "mentor",
  input: mentorInputSchema,
  output: mentorOutputSchema,
  needs: { learner: true },
  model: { temperature: 0.5, maxTokens: 2048 },
  buildMessages: buildMentorMessages,
  parse: (response) => ({ reply: response.text }),
  check: (output) => checkMentorOutput(output),
};

export type { MentorInput, MentorOutput } from "@/capabilities/mentor/schema.js";
