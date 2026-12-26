import { MAX_TOOL_ROUNDS as REPO_EXPLORER_ROUNDS } from "@/agents/repo-explorer/constants.js";
import { MAX_TOOL_ROUNDS } from "@/capabilities/mentor/tools.js";
import type { Budget } from "@/orchestration/core/types/index.js";

/**
 * What one run of each capability may use: the one place to change it.
 * Token limits are per model round; cost, time and rounds are for the whole run.
 */

/** Also the limits of a capability that is not in the table below. */
const DEFAULT_LIMITS: Budget = {
  maxInputTokens: 8000,
  maxOutputTokens: 2048,
  maxCostUsd: 0.02,
  // Room for one 20s model call (GROQ_TIMEOUT_MS) plus its retry or fallback.
  maxDurationMs: 45_000,
  // The answer plus one repair round. 1 = no repair.
  maxIterations: 2,
};

const LIMITS: Record<string, Partial<Budget>> = {
  mentor: {
    // Tool rounds plus the last round without tools.
    maxIterations: MAX_TOOL_ROUNDS + 1,
    maxDurationMs: 120_000,
    maxOutputTokens: 4096,
    // History is cut at 24k tokens; the system prompt, tools and tool results ride on top.
    maxInputTokens: 40_000,
    // A usual turn costs under $0.01. Six full rounds would cost about $0.05.
    maxCostUsd: 0.03,
  },
  "repo-explorer": {
    maxIterations: REPO_EXPLORER_ROUNDS + 1,
    maxDurationMs: 90_000,
    maxOutputTokens: 3000,
    // Room for 12 files of 5000 characters and the file list.
    maxInputTokens: 30_000,
  },
  "mentor-title": { maxIterations: 1, maxDurationMs: 10_000 },
  // A fold is up to 60 messages of 800 chars.
  "mentor-summary": { maxIterations: 1, maxDurationMs: 20_000, maxInputTokens: 16_000 },
  "cv-review": { maxIterations: 1 },
  "study-plan": { maxOutputTokens: 4096 },
  "teach-back": { maxOutputTokens: 4096 },
  "voice-exam": { maxOutputTokens: 4096 },
  "capstone-review": { maxDurationMs: 90_000, maxOutputTokens: 8000, maxInputTokens: 32_000 },
};

export const limitsFor = (capability: string): Budget => ({ ...DEFAULT_LIMITS, ...LIMITS[capability] });
