export type LlmRole = "system" | "developer" | "user" | "assistant" | "tool";

export interface LlmToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export type LlmMessage =
  | { role: "system" | "developer"; content: string; name?: string }
  | { role: "user"; content: string; name?: string }
  | {
      role: "assistant";
      content?: string | null;
      name?: string;
      tool_calls?: LlmToolCall[];
    }
  | { role: "tool"; content: string; tool_call_id: string };

export interface LlmTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export type LlmToolChoice =
  | "auto"
  | "none"
  | "required"
  | { type: "function"; function: { name: string } };

export interface LlmUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export type LlmFinishReason =
  | "stop"
  | "length"
  | "tool_calls"
  | "function_call"
  | null;

/** "small" is a faster, cheaper model for trivial jobs (titles, notes). */
export type ModelTier = "default" | "small";

/**
 * Who is waiting on a call: a reply already under way (continuation), a learner
 * (interactive), or nobody (background, skipped when the model is busy).
 */
export type LlmPriority = "continuation" | "interactive" | "background";

/** The model could not take the call in time; nothing was sent. */
export class LlmBusyError extends Error {
  constructor(readonly retryAfterSec: number) {
    super("The AI is busy right now.");
    this.name = "LlmBusyError";
  }
}

/** The provider answered with an error, or could not be reached (status undefined). */
export class LlmError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly cause?: unknown,
    /** From the provider's retry-after header on a 429. */
    readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

/** Unreachable, timed out or a 5xx: the provider is down, not the request at fault. A 429 is pacing, not an outage. */
export const isProviderOutage = (error: unknown): boolean =>
  error instanceof LlmError && (error.status === undefined || error.status >= 500);

/** The model is known to be down (circuit open); nothing was sent. */
export class LlmUnavailableError extends Error {
  constructor(readonly retryAfterSec: number) {
    super("The AI is unavailable right now.");
    this.name = "LlmUnavailableError";
  }
}

/** Reasoning models spend completion tokens thinking before they answer. */
export type ReasoningEffort = "low" | "medium" | "high";

/** Makes the model answer with JSON that matches `schema` (Groq strict structured output). */
export interface LlmJsonSchema {
  name: string;
  schema: Record<string, unknown>;
}

export interface CompleteRequest {
  model?: string;
  jsonSchema?: LlmJsonSchema;
  tier?: ModelTier;
  /** Defaults to "interactive". */
  priority?: LlmPriority;
  /** A weaker tier that may answer when `tier` is down. Unset: no fallback. */
  fallbackTier?: ModelTier;
  reasoningEffort?: ReasoningEffort;
  messages: LlmMessage[];
  temperature?: number;
  maxTokens?: number;
  tools?: LlmTool[];
  toolChoice?: LlmToolChoice;
  signal?: AbortSignal;
}

export interface CompleteResponse {
  text: string;
  finishReason?: LlmFinishReason;
  toolCalls?: LlmToolCall[];
  usage?: LlmUsage;
  /** Set when a different tier than the one asked for answered (a fallback). */
  tier?: ModelTier;
  raw?: unknown;
}

/** A piece of a tool call; the full call is assembled by index across chunks. */
export interface LlmToolCallDelta {
  index: number;
  id?: string;
  name?: string;
  arguments?: string;
}

export interface LlmStreamChunk {
  text?: string;
  toolCalls?: LlmToolCallDelta[];
  /** Sent once, usually on the last chunk. */
  usage?: LlmUsage;
  /** Set when a different tier than the one asked for answers (a fallback). */
  tier?: ModelTier;
}

export interface LlmClient {
  complete(request: CompleteRequest): Promise<CompleteResponse>;
  stream(request: CompleteRequest): AsyncIterable<LlmStreamChunk>;
}
