import express, { type Express } from "express";
import { createApiRouter } from "@/api/index.js";
import { captureRawBody } from "@/api/middleware/raw-body.js";
import { env } from "@/config/env.js";
import { closeMongo, connectMongo, createLearnerContextRepository, groqClient } from "@/infrastructure/index.js";
import { createOrchestrator, type Orchestrator } from "@/orchestration/core/orchestrator.service.js";

export const createApp = (orchestrator: Orchestrator, serviceSecret: string): Express => {
  const app = express();
  app.disable("x-powered-by");
  // 50 history turns of up to 8000 chars each do not fit Express's 100kb default.
  app.use(express.json({ limit: "1mb", verify: captureRawBody }));
  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use(createApiRouter({ orchestrator, serviceSecret }));
  return app;
};

const start = async (): Promise<void> => {
  const db = await connectMongo();
  const orchestrator = createOrchestrator({
    llm: groqClient,
    learnerContext: createLearnerContextRepository(db),
  });

  const server = createApp(orchestrator, env.serviceSecret).listen(env.port, () => {
    console.log(`vahoha-ai listening on :${env.port}`);
  });

  const shutdown = () => {
    server.close(() => {
      void closeMongo().finally(() => process.exit(0));
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
};

start().catch((error) => {
  console.error("vahoha-ai failed to start", error);
  process.exit(1);
});
