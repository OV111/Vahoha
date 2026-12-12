import { Router } from "express";
import { makeErrorHandler } from "../../../utils/respond.js";
import { authenticate } from "../../../middleware/authenticate.js";
import { mapWriteLimiter } from "../../../middleware/rateLimits.js";
import { validate } from "../../../middleware/validate.js";
import { choiceBodySchema, mapParamSchema, runParamSchema, startBodySchema } from "../schemas/cases.schemas.js";
import { choose, listCases, startCase } from "../controllers/cases.controller.js";

const router = Router();

router.post("/case-runs/:runId/choices", authenticate, mapWriteLimiter, validate({ params: runParamSchema, body: choiceBodySchema }), choose);
router.get("/:id/cases", authenticate, validate({ params: mapParamSchema }), listCases);
router.post("/:id/cases", authenticate, mapWriteLimiter, validate({ params: mapParamSchema, body: startBodySchema }), startCase);

router.use(makeErrorHandler("system-map cases", "Something went wrong with your case."));

export default router;
