import type { Capability } from "@/capabilities/capability.types.js";
import { buildTeachBackMessages, parseTeachBackReply } from "@/capabilities/teach-back/prompt.js";
import {
  TEACH_BACK_JSON_SCHEMA,
  teachBackInputSchema,
  teachBackOutputSchema,
  type TeachBackInput,
  type TeachBackOutput,
} from "@/capabilities/teach-back/schema.js";
import { OrchestrationFailure } from "@/orchestration/core/errors.js";

/**
 * Grades a learner's own explanation against a rubric named by a "rubric" ref, and
 * asks one follow-up about the weakest criterion in the same call. It only suggests:
 * the backend clamps the scores, decides the pass and records mastery.
 */
export const teachBackCapability: Capability<TeachBackInput, TeachBackOutput> = {
  name: "teach-back",
  input: teachBackInputSchema,
  output: teachBackOutputSchema,
  needs: { learner: false, rubric: true },
  // No fallback: a weaker model would grade learners by a different standard.
  model: {
    jsonSchema: { name: "teach_back_grade", schema: TEACH_BACK_JSON_SCHEMA },
    temperature: 0.1,
    // Reasoning counts here too; a full rubric with evidence runs near 1500 visible tokens.
    maxTokens: 4096,
  },
  limits: { maxIterations: 2, maxDurationMs: 45_000, maxOutputTokens: 4096 },
  buildMessages: (input, context) => {
    const messages = context.rubric ? buildTeachBackMessages(input, context.rubric) : null;
    if (!messages) throw new OrchestrationFailure("invalid_input", "That criterion is not in this rubric");
    return messages;
  },
  parse: parseTeachBackReply,
};

export type { TeachBackInput, TeachBackOutput } from "@/capabilities/teach-back/schema.js";
