import express, { type Express } from "express";
import { createApiRouter } from "@/api/index.js";
import { loadEnv } from "@/config/env.js";
import {
  createBackendClient,
  createGate,
  createGithubRepository,
  createGroqClient,
  createLlmGateway,
} from "@/infrastructure/index.js";
import { createOrchestrator, type Orchestrator } from "@/orchestration/core/orchestrator.service.js";
import { createMonitoring, logResilienceEvent } from "@/orchestration/monitoring/index.js";
import { createResilientLlm } from "@/orchestration/resilience/index.js";
import { createPolicies } from "@/orchestration/policies/index.js";

export const createApp = (orchestrator: Orchestrator, serviceSecret: string): Express => {
  const app = express();
  app.disable("x-powered-by");
  app.use(createApiRouter({ orchestrator, serviceSecret }));
  return app;
};

const start = async (): Promise<void> => {
  const env = loadEnv();
  // No database: every learner fact comes through the backend's signed routes.
  const backend = createBackendClient({
    baseUrl: env.backendUrl,
    secret: env.serviceSecret,
    timeoutMs: env.backendTimeoutMs,
  });
  // Built before the LLM: createMonitoring sets up Sentry, which the resilience log reports to.
  // Runs after the policies, so a run they blocked is still logged.
  const middleware = [...createPolicies(), ...createMonitoring({ sentry: env.sentry })];
  const gateway = createLlmGateway(
    createGroqClient({
      apiKey: env.groqApiKey,
      model: env.groqModel,
      smallModel: env.groqSmallModel,
      timeoutMs: env.groqTimeoutMs,
      maxRetries: env.groqMaxRetries,
    }),
    createGate({ tokensPerMinute: env.groqGateTpm, maxConcurrent: env.groqGateConcurrency }),
  );
  const llm = createResilientLlm(gateway, { onEvent: logResilienceEvent });
  const orchestrator = createOrchestrator({
    llm,
    learnerView: backend,
    mentorBriefing: backend,
    documents: backend,
    rubrics: backend,
    repositories: createGithubRepository({ token: env.githubToken }),
    tools: backend,
    middleware,
  });

  const server = createApp(orchestrator, env.serviceSecret).listen(env.port, () => {
    console.log(`vahoha-ai listening on :${env.port}`);
  });
  // Longer than the proxy's idle timeout in front (Render), so it never reuses a closed socket.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
};

start().catch((error) => {
  console.error("vahoha-ai failed to start", error);
  process.exit(1);
});
