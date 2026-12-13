import { respond, dbOf } from "../../../utils/respond.js";
import { getFogMap } from "../services/fogService.js";

/** GET /api/fog: the signed-in learner's fog map. */
export const getMyFog = respond((req) => getFogMap(dbOf(req), req.user._id));
