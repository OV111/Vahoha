import type { z } from "zod";
import type { CompleteResponse, LlmJsonSchema, LlmMessage, LlmPriority, LlmTool, ModelTier, ReasoningEffort } from "@/shared/llm.js";
import type { MentorBriefing } from "@/shared/mentor.types.js";
import type { Rubric } from "@/shared/rubric.types.js";
import type { LearnerScope } from "@/shared/learner-view.types.js";

/** What the orchestrator must gather before it builds the prompt. */
export interface CapabilityNeeds {
  /**
   * Which view of the learner the job needs, read from the backend (shared/learner-view.types.ts).
   * false for grading: past scores would bias the grade. A missing view only weakens the answer.
   */
  learner: LearnerScope | false;
  /** Read from the backend for the request's turn; the run fails without it. */
  mentorBriefing?: boolean;
  /** The text of the CV named by the request's "document" ref, read by the backend; the run fails without it. */
  cvText?: boolean;
  /** The rubric named by the request's "rubric" ref; the run fails without it. */
  rubric?: boolean;
}

/** What the orchestrator gathered. */
export interface CapabilityContext {
  /** The fenced `<learner_context>` block (context/learner-view.render.ts), or null when not needed or unavailable. */
  learner: string | null;
  mentorBriefing: MentorBriefing | null;
  cvText: string | null;
  rubric: Rubric | null;
}

export interface CapabilityModelSettings {
  /** Defaults to "default". The caller never picks the model; the capability does. */
  tier?: ModelTier;
  /** Who waits on the answer. Defaults to "interactive"; "background" is skipped when the model is busy. */
  priority?: Exclude<LlmPriority, "continuation">;
  /**
   * The small model may answer when the main one is down. Leave unset where a
   * weaker answer is worse than none, as in grading.
   */
  fallback?: "small";
  /** gpt-oss reasons before answering; "low" keeps a short job from spending maxTokens on thinking. */
  reasoningEffort?: ReasoningEffort;
  /** Strict JSON output. `parse` still has to read it from the response text. */
  jsonSchema?: LlmJsonSchema;
  temperature: number;
  /** Groq counts reasoning tokens here too, so leave room beyond the visible answer. */
  maxTokens: number;
}

/** Limits that differ from the orchestrator's defaults. */
export interface CapabilityLimits {
  /** Model rounds per run. 1 = no repair round. */
  maxIterations?: number;
  maxDurationMs?: number;
  /** Per model round. */
  maxOutputTokens?: number;
  /** Per model round, estimated from the prompt's length. */
  maxInputTokens?: number;
}

export type CheckResult<Out> = { ok: true; output: Out } | { ok: false; reason: string };

/** Rewrites streamed text before it leaves the service (e.g. SolutionGuard). */
export interface TextFilter {
  push(chunk: string): string;
  flush(): string;
}

/**
 * One streamed answer with tools. The orchestrator owns the loop (model ⇄ tools);
 * the turn owns what changes inside it.
 */
export interface AgentTurn {
  /** Rebuilt before every round, so state a tool call changed applies to the next one. */
  systemPrompt(): string;
  /** History plus the new message, without the system message. */
  messages: LlmMessage[];
  /** A fresh filter per round, or null to stream text as is. */
  createTextFilter(): TextFilter | null;
  onToolCall(name: string, args: Record<string, unknown>): void;
  /** Sent when the model ends the turn without any text. */
  fallbackText: string;
  /** Output fields besides `reply`. */
  extras(): Record<string, unknown>;
}

export interface AgentSettings<In> {
  tools: LlmTool[];
  /** Rounds that may call tools; one more round without tools follows if the model is still calling them. */
  maxToolRounds: number;
  createTurn(input: In, context: CapabilityContext): AgentTurn;
}

/**
 * One AI job. A capability only describes the job: it never calls the model,
 * Mongo or the backend. The orchestrator runs it in this order:
 * input.parse → gather `needs` → buildMessages → model → parse → output.parse → check.
 * An agent capability (with `agent`) streams instead: createTurn → model ⇄ tools → output.parse.
 */
export interface Capability<In, Out> {
  name: string;
  input: z.ZodType<In, unknown>;
  output: z.ZodType<Out, unknown>;
  needs: CapabilityNeeds;
  model: CapabilityModelSettings;
  limits?: CapabilityLimits;
  agent?: AgentSettings<In>;
  buildMessages?(input: In, context: CapabilityContext): LlmMessage[];
  /** Raw model response → candidate output. The orchestrator validates it with `output`. */
  parse?(response: CompleteResponse): unknown;
  /** Last checks on a valid output. May return a safer version of it. Not run for agents: their text is already sent. */
  check?(output: Out, input: In): CheckResult<Out>;
}

export type AnyCapability = Capability<any, any>;
