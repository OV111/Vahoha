import {
  DEFAULT_LIVE_MODEL,
  DEFAULT_LIVE_SMALL_MODEL,
  LIVE_MAX_RETRIES,
  LIVE_TIMEOUT_MS,
} from "@/evaluation/constants/index.js";

/** Read apart from config/env.ts, so a live eval needs only the Groq key and not the service's other vars. */
export function loadLiveLlmConfig(source: NodeJS.ProcessEnv = process.env) {
  const apiKey = source.GROQ_API_KEY;
  if (!apiKey) throw new Error("--live needs GROQ_API_KEY (ai/.env)");
  return {
    apiKey,
    model: source.GROQ_MODEL || DEFAULT_LIVE_MODEL,
    smallModel: source.GROQ_SMALL_MODEL || DEFAULT_LIVE_SMALL_MODEL,
    timeoutMs: LIVE_TIMEOUT_MS,
    maxRetries: LIVE_MAX_RETRIES,
  };
}
