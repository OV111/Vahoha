import type { Capability } from "@/capabilities/capability.types.js";
import { buildVoiceExamMessages, parseVoiceExamReply } from "@/capabilities/voice-exam/prompt.js";
import {
  VOICE_EXAM_JSON_SCHEMA,
  voiceExamInputSchema,
  voiceExamOutputSchema,
  type VoiceExamInput,
  type VoiceExamOutput,
} from "@/capabilities/voice-exam/schema.js";

/**
 * Grades a spoken exam's transcript against a subtopic checklist. It only proposes
 * a status and a quote per row: the backend keeps a credit only if its quote really
 * appears in what the learner said, and decides the result.
 */
export const voiceExamCapability: Capability<VoiceExamInput, VoiceExamOutput> = {
  name: "voice-exam",
  input: voiceExamInputSchema,
  output: voiceExamOutputSchema,
  needs: { learner: false },
  model: {
    jsonSchema: { name: "voice_exam_grade", schema: VOICE_EXAM_JSON_SCHEMA },
    temperature: 0.1,
    maxTokens: 4096,
  },
  limits: { maxIterations: 2, maxDurationMs: 45_000, maxOutputTokens: 4096 },
  buildMessages: (input) => buildVoiceExamMessages(input),
  parse: parseVoiceExamReply,
};

export type { VoiceExamInput, VoiceExamOutput } from "@/capabilities/voice-exam/schema.js";
