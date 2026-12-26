import type { LlmFinishReason, LlmUsage } from "@/shared/types/index.js";

/** One model call's answer in fake mode. */
export type ScriptedReply =
  | {
      text?: string;
      toolCalls?: { name: string; args: Record<string, unknown> }[];
      /** Defaults to "tool_calls" when there are tool calls, else "stop". */
      finishReason?: LlmFinishReason;
      /** Left out, the orchestrator estimates usage from text length. */
      usage?: LlmUsage;
    }
  /** The gate refused the call, as when Groq is rate limited. */
  | { busy: number }
  /** The provider failed: 5xx by default (an outage), or the given status. */
  | { fail: string; status?: number; retryAfterSec?: number };
