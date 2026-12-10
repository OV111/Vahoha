import type { z } from "zod";
import type { CompleteResponse, LlmMessage } from "@/shared/llm.js";

/** What the orchestrator must gather before it builds the prompt. */
export interface CapabilityNeeds {
  learner: boolean;
}

/** What the orchestrator gathered, already rendered for the prompt. */
export interface CapabilityContext {
  /** The fenced `<learner_context>` block, or null when not needed or unavailable. */
  learner: string | null;
}

export interface CapabilityModelSettings {
  temperature: number;
  /** Groq counts reasoning tokens here too, so leave room beyond the visible answer. */
  maxTokens: number;
}

export type CheckResult<Out> = { ok: true; output: Out } | { ok: false; reason: string };

/**
 * One AI job. A capability only describes the job: it never calls the model,
 * Mongo or the backend. The orchestrator runs it in this order:
 * input.parse → gather `needs` → buildMessages → model → parse → output.parse → check.
 */
export interface Capability<In, Out> {
  name: string;
  input: z.ZodType<In, z.ZodTypeDef, unknown>;
  output: z.ZodType<Out, z.ZodTypeDef, unknown>;
  needs: CapabilityNeeds;
  model: CapabilityModelSettings;
  buildMessages(input: In, context: CapabilityContext): LlmMessage[];
  /** Raw model response → candidate output. The orchestrator validates it with `output`. */
  parse(response: CompleteResponse): unknown;
  /** Last checks on a valid output. May return a safer version of it. */
  check(output: Out, input: In): CheckResult<Out>;
}

export type AnyCapability = Capability<any, any>;
