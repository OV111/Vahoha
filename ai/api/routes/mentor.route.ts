import { Router } from "express";
import { mentorController } from "@/api/controllers/mentor.controller.js";
import { errorHandler } from "@/api/middleware/error-handler.js";
import { validateBody } from "@/api/middleware/validate.js";
import { mentorRequestSchema } from "@/api/schemas/mentor.schema.js";

export const mentorRouter = Router();

// Future chain: POST /api/ai/mentor → validateBody → mentorController → orchestration → context/Groq.
mentorRouter.post("/mentor", validateBody(mentorRequestSchema), mentorController);

// Future: this will normalize validation, orchestration, and provider errors.
mentorRouter.use(errorHandler);
