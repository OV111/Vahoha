import { Router } from "express";
import { publicReadLimiter } from "../../../middleware/rateLimits.js";
import { validate } from "../../../middleware/validate.js";
import { makeErrorHandler } from "../../../utils/respond.js";
import { topicParamsSchema } from "../schemas/topic.schemas.js";
import { getTopic } from "../controllers/topic.controller.js";

const router = Router();

// Public and without auth on purpose: an Authorization header would stop the CDN caching it.
router.get("/topics/:topicId", publicReadLimiter, validate({ params: topicParamsSchema }), getTopic);

router.use(makeErrorHandler("learn", "Something went wrong loading this lesson."));

export default router;
