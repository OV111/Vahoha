import express, { Router } from "express";
import { BODY_LIMIT } from "@/api/constants/index.js";
import { captureRawBody } from "@/api/helpers/index.js";
import { errorHandler, notFound } from "@/api/middleware/error-handler.js";
import { requestId } from "@/api/middleware/request-id.js";
import { serviceAuth, signatureHeadersPresent } from "@/api/middleware/service-auth.js";
import { createCapabilitiesRouter } from "@/api/routes/capabilities.route.js";
import type { ApiOptions } from "@/api/types/index.js";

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
