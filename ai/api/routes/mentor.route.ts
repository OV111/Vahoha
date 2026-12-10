import { Router } from "express";
import { createMentorController } from "@/api/controllers/mentor.controller.js";
import { validateBody } from "@/api/middleware/validate.js";
import { mentorRequestSchema } from "@/api/schemas/mentor.schema.js";
import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";

// POST /api/ai/mentor → validateBody → controller → orchestrator → mentor capability.
export const createMentorRouter = (orchestrator: Orchestrator): Router => {
  const router = Router();
  router.post("/mentor", validateBody(mentorRequestSchema), createMentorController(orchestrator));
  return router;
};
