/**
 * Fog module: the only public entry point. `app.js` mounts this router at /api/fog.
 *
 * Read-only for now. It derives fog states from learnerMastery and layer passes
 * and owns no score of its own (docs/product/FOG.md).
 */

import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { makeErrorHandler } from "../../utils/respond.js";
import { getMyFog } from "./controllers/fog.controller.js";

const router = Router();

router.get("/", authenticate, getMyFog);

router.use(makeErrorHandler("fog", "Couldn't load your fog map."));

export default router;
