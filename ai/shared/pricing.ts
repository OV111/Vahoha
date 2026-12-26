import type { ModelTier } from "@/shared/types/index.js";

// USD per 1M tokens, Groq list prices for the models behind each tier (groq.com/pricing).
// Feeds usage.costUsd and the per-run cost cap; update when the models or prices change.
const PRICE_PER_M: Record<ModelTier, { input: number; output: number }> = {
  default: { input: 0.15, output: 0.6 },
  small: { input: 0.075, output: 0.3 },
};

export const costOf = (tier: ModelTier, inputTokens: number, outputTokens: number): number =>
  (inputTokens * PRICE_PER_M[tier].input + outputTokens * PRICE_PER_M[tier].output) / 1_000_000;
