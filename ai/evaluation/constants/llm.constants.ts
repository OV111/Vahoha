// Live runs
export const DEFAULT_LIVE_MODEL = "openai/gpt-oss-120b";
export const DEFAULT_LIVE_SMALL_MODEL = "openai/gpt-oss-20b";
export const LIVE_TIMEOUT_MS = 60_000;
export const LIVE_MAX_RETRIES = 2;

// Small enough that stream filters (SolutionGuard) see text split across chunks, as they do live.
export const CHUNK_CHARS = 24;
