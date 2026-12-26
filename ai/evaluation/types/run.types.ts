import type { LlmClient } from "@/shared/types/index.js";

/** "fake" replays each case's script (free, repeatable); "live" calls Groq (costs tokens). */
export type EvalMode = "fake" | "live";

export interface EvalOptions {
  mode: EvalMode;
  capability: string | null;
  tag: string | null;
  verbose: boolean;
}

export interface RunCaseOptions {
  /** The model to call; null replays the case's script. */
  liveLlm: LlmClient | null;
  verbose: boolean;
}
