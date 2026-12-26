import { Router } from "express";
import { createCapabilityController } from "@/api/controllers/capability.controller.js";
import { createStreamController } from "@/api/controllers/stream.controller.js";
import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";

// Every body is { input, refs } (api/schemas/request-body.schema.ts); each capability validates its own input.
export const createCapabilitiesRouter = (orchestrator: Orchestrator): Router => {
  const router = Router();
  router.post("/mentor/stream", createStreamController(orchestrator, "mentor", "mentor"));
  router.post("/mentor-title", createCapabilityController(orchestrator, "mentor-title", "mentor"));
  router.post("/mentor-summary", createCapabilityController(orchestrator, "mentor-summary", "mentor"));
  router.post("/cv-review", createCapabilityController(orchestrator, "cv-review", "api"));
  router.post("/teach-back", createCapabilityController(orchestrator, "teach-back", "exam"));
  router.post("/voice-exam", createCapabilityController(orchestrator, "voice-exam", "exam"));
  router.post("/capstone-review", createCapabilityController(orchestrator, "capstone-review", "exam"));
  router.post("/study-plan", createCapabilityController(orchestrator, "study-plan", "roadmap"));
  router.post("/repo-explorer/stream", createStreamController(orchestrator, "repo-explorer", "api"));
  return router;
};
