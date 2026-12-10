import { Router } from "express";
import { errorHandler } from "@/api/middleware/error-handler.js";
import { requestId } from "@/api/middleware/request-id.js";
import { serviceAuth } from "@/api/middleware/service-auth.js";
import { createMentorRouter } from "@/api/routes/mentor.route.js";
import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";

export interface ApiOptions {
  orchestrator: Orchestrator;
  serviceSecret: string;
}

export const createApiRouter = ({ orchestrator, serviceSecret }: ApiOptions): Router => {
  const router = Router();

  router.use(requestId);
  router.use("/api/ai", serviceAuth(serviceSecret), createMentorRouter(orchestrator));
  router.use(errorHandler);

  return router;
};
