import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(5100),
  // Shared with the backend, which signs every request with it (api/middleware/service-auth.ts).
  AI_SERVICE_SECRET: z.string().min(32, "AI_SERVICE_SECRET must be at least 32 characters"),
  // The backend's base URL, for the signed internal routes the mentor reads and runs tools through.
  BACKEND_URL: z.string().trim().url(),
  BACKEND_TIMEOUT_MS: z.coerce.number().int().positive().default(20_000),
  // Optional: only the "learner" context need reads Mongo directly, and no capability uses it now.
  MONGO_URI: z.string().trim().min(1).optional(),
  MONGO_DB_NAME: z.string().trim().min(1).default("DevsBlog"),
  MONGO_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  GROQ_API_KEY: z.string().trim().min(1),
  GROQ_MODEL: z.string().trim().min(1).default("openai/gpt-oss-120b"),
  GROQ_SMALL_MODEL: z.string().trim().min(1).default("openai/gpt-oss-20b"),
  // Below the 45s run budget, so a hung call leaves time for a retry or fallback.
  GROQ_TIMEOUT_MS: z.coerce.number().int().positive().default(20_000),
  // 0: the gate, circuit and resilience retry, so a retry waits its turn and the circuit sees every failure.
  GROQ_MAX_RETRIES: z.coerce.number().int().min(0).default(0),
  // The key's tokens per minute for this service's share; unset = no token bucket.
  GROQ_GATE_TPM: z.coerce.number().int().positive().optional(),
  GROQ_GATE_CONCURRENCY: z.coerce.number().int().positive().default(8),
  // Optional: raises GitHub's limit from 60 to 5000 requests an hour. A token with no scopes is enough.
  GITHUB_TOKEN: z.string().trim().min(1).optional(),
  NODE_ENV: z.string().trim().min(1).default("development"),
  // Optional: without it, runs are only logged to stdout.
  SENTRY_DSN: z.string().trim().url().optional(),
  // Render sets RENDER_GIT_COMMIT on every deploy, as for the backend.
  SENTRY_RELEASE: z.string().trim().min(1).optional(),
  RENDER_GIT_COMMIT: z.string().trim().min(1).optional(),
});

export const loadEnv = (source: NodeJS.ProcessEnv = process.env) => {
  // "KEY=" in a .env file or a blank Render field means "not set", not an empty value.
  const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value?.trim()));
  const parsed = schema.safeParse(present);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.message}`);
  }
  const e = parsed.data;
  return Object.freeze({
    port: e.PORT,
    serviceSecret: e.AI_SERVICE_SECRET,
    backendUrl: e.BACKEND_URL,
    backendTimeoutMs: e.BACKEND_TIMEOUT_MS,
    mongoUri: e.MONGO_URI,
    mongoDbName: e.MONGO_DB_NAME,
    mongoServerSelectionTimeoutMs: e.MONGO_SERVER_SELECTION_TIMEOUT_MS,
    groqApiKey: e.GROQ_API_KEY,
    groqModel: e.GROQ_MODEL,
    groqSmallModel: e.GROQ_SMALL_MODEL,
    groqTimeoutMs: e.GROQ_TIMEOUT_MS,
    groqMaxRetries: e.GROQ_MAX_RETRIES,
    groqGateTpm: e.GROQ_GATE_TPM ?? null,
    groqGateConcurrency: e.GROQ_GATE_CONCURRENCY,
    githubToken: e.GITHUB_TOKEN ?? null,
    sentry: e.SENTRY_DSN
      ? { dsn: e.SENTRY_DSN, environment: e.NODE_ENV, release: e.SENTRY_RELEASE ?? e.RENDER_GIT_COMMIT }
      : null,
  });
};

export type Env = ReturnType<typeof loadEnv>;
