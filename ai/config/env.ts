import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(5100),
  // Shared with the backend, which signs every request with it (api/middleware/service-auth.ts).
  AI_SERVICE_SECRET: z.string().min(32, "AI_SERVICE_SECRET must be at least 32 characters"),
  MONGO_URI: z.string().trim().min(1),
  MONGO_DB_NAME: z.string().trim().min(1).default("DevsBlog"),
  MONGO_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  GROQ_API_KEY: z.string().trim().min(1),
  GROQ_MODEL: z.string().trim().min(1).default("openai/gpt-oss-120b"),
  GROQ_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  GROQ_MAX_RETRIES: z.coerce.number().int().min(0).default(3),
});

export const loadEnv = (source: NodeJS.ProcessEnv = process.env) => {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.message}`);
  }
  const e = parsed.data;
  return Object.freeze({
    port: e.PORT,
    serviceSecret: e.AI_SERVICE_SECRET,
    mongoUri: e.MONGO_URI,
    mongoDbName: e.MONGO_DB_NAME,
    mongoServerSelectionTimeoutMs: e.MONGO_SERVER_SELECTION_TIMEOUT_MS,
    groqApiKey: e.GROQ_API_KEY,
    groqModel: e.GROQ_MODEL,
    groqTimeoutMs: e.GROQ_TIMEOUT_MS,
    groqMaxRetries: e.GROQ_MAX_RETRIES,
  });
};

export const env = loadEnv();
