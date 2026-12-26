import type { z } from "zod";
import type {
  CompleteResponse,
  LearnerScope,
  LlmJsonSchema,
  LlmMessage,
  LlmPriority,
  LlmTool,
  MentorBriefing,
  ModelTier,
  ReasoningEffort,
  RepositorySnapshot,
  Rubric,
  ToolRunResult,
} from "@/shared/types/index.js";

/** What the orchestrator must gather before it builds the prompt. */
export interface CapabilityNeeds {
  /**
   * Which view of the learner the job needs, read from the backend (shared/types/learner-view.types.ts).
   * false for grading: past scores would bias the grade. A missing view only weakens the answer.
   */
  learner: LearnerScope | false;
  /** Read from the backend for the request's turn; the run fails without it. */
  mentorBriefing?: boolean;
  /** The text of the CV named by the request's "document" ref, read by the backend; the run fails without it. */
  cvText?: boolean;
  /** The rubric named by the request's "rubric" ref; the run fails without it. */
  rubric?: boolean;
  /** The public repository named by the request's "repository" ref; the run fails without it. */
  repository?: boolean;
}

/** What the orchestrator gathered. */
export interface CapabilityContext {
  /** The fenced `<learner_context>` block (context/learner-view.render.ts), or null when not needed or unavailable. */
  learner: string | null;
  mentorBriefing: MentorBriefing | null;
  cvText: string | null;
  rubric: Rubric | null;
  repository: RepositorySnapshot | null;
}

export interface CapabilityModelSettings {
  /** Who waits on the answer. Defaults to "interactive"; "background" is skipped when the model is busy. */
  priority?: Exclude<LlmPriority, "continuation">;
  /** gpt-oss reasons before answering; "low" keeps a short job from spending maxTokens on thinking. */
  reasoningEffort?: ReasoningEffort;
  /** Strict JSON output. `parse` still has to read it from the response text. */
  jsonSchema?: LlmJsonSchema;
  temperature: number;
  /** Groq counts reasoning tokens here too, so leave room beyond the visible answer. */
  maxTokens: number;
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
  /** Runs the agent's own tools inside this service. Without it, tools run in the backend. */
  runTool?(name: string, args: Record<string, unknown>, signal: AbortSignal): Promise<ToolRunResult>;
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
  agent?: AgentSettings<In>;
  buildMessages?(input: In, context: CapabilityContext): LlmMessage[];
  /** Raw model response → candidate output. The orchestrator validates it with `output`. */
  parse?(response: CompleteResponse): unknown;
  /** Last checks on a valid output. May return a safer version of it. Not run for agents: their text is already sent. */
  check?(output: Out, input: In): CheckResult<Out>;
}

export type AnyCapability = Capability<any, any>;
