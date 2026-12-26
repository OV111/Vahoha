import { loadLiveLlmConfig } from "@/evaluation/config/index.js";
import { createGate } from "@/infrastructure/llm/gate.js";
import { createLlmGateway } from "@/infrastructure/llm/gateway.js";
import { createGroqClient } from "@/infrastructure/llm/groq.client.js";
import type { LlmClient } from "@/shared/types/index.js";

export function createLiveLlm(): LlmClient {
  const client = createGroqClient(loadLiveLlmConfig());
  // Cases run one at a time, so the gate only matters for Groq's own 429s.
  return createLlmGateway(client, createGate({ tokensPerMinute: null, maxConcurrent: 1 }));
}
