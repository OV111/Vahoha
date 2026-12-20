import express, { Router } from "express";
import { errorHandler, notFound } from "@/api/middleware/error-handler.js";
import { captureRawBody } from "@/api/middleware/raw-body.js";
import { requestId } from "@/api/middleware/request-id.js";
import { serviceAuth, signatureHeadersPresent } from "@/api/middleware/service-auth.js";
import { createCapabilitiesRouter } from "@/api/routes/capabilities.route.js";
import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";

export interface ApiOptions {
  orchestrator: Orchestrator;
  serviceSecret: string;
}

// A summary fold (60 messages of up to 8000 chars) does not fit Express's 100kb default.
const BODY_LIMIT = "1mb";

/**
 * Every route. Order matters on /api/ai: header check (cheap), then the body
 * (kept raw for the signature), then the signature itself, then the capability.
 */
export const createApiRouter = ({ orchestrator, serviceSecret }: ApiOptions): Router => {
  const router = Router();

  router.use(requestId);
  router.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
  router.use(
    "/api/ai",
    signatureHeadersPresent,
    express.json({ limit: BODY_LIMIT, verify: captureRawBody }),
    serviceAuth(serviceSecret),
    createCapabilitiesRouter(orchestrator),
  );
  router.use(notFound);
  router.use(errorHandler);

  return router;
};
