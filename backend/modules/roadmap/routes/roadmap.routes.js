import { Router } from "express";
import { authenticate } from "../../../middleware/authenticate.js";
import { validate } from "../../../middleware/validate.js";
import { makeErrorHandler } from "../../../utils/respond.js";
import { startedPathSchema } from "../schemas/roadmap.schemas.js";
import { getProgress, startPath, recordStartedPath, saveProgress } from "../controllers/roadmap.controller.js";

const router = Router();

// GET /api/roadmaps/progress — fetch user's persisted layer progress
router.get("/progress", authenticate, getProgress);

// POST /api/roadmaps/start — set active path (first pick or switch)
router.post("/start", authenticate, startPath);

// POST /api/roadmaps/started — remember a path the learner opened a lesson on
router.post("/started", authenticate, validate({ body: startedPathSchema }), recordStartedPath);

// POST /api/roadmaps/progress — persist layer status map
router.post("/progress", authenticate, saveProgress);

router.use(makeErrorHandler("roadmap"));

export default router;
