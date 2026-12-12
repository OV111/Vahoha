import { Router } from "express";
import { authenticate } from "../../../middleware/authenticate.js";
import { publicReadLimiter, toggleLimiter, userSearchLimiter } from "../../../middleware/rateLimits.js";
import { validate } from "../../../middleware/validate.js";
import { makeErrorHandler } from "../../../utils/respond.js";
import { leaderboardQuerySchema, listingBodySchema, peopleQuerySchema, spaceParamSchema } from "../schemas/community.schemas.js";
import { leaderboard, me, people, setListing, space, spaces } from "../controllers/community.controller.js";

const router = Router();

router.get("/spaces", publicReadLimiter, spaces);
router.get("/spaces/:id", publicReadLimiter, validate({ params: spaceParamSchema }), space);
router.get("/people", authenticate, userSearchLimiter, validate({ query: peopleQuerySchema }), people);
router.get("/leaderboard", authenticate, publicReadLimiter, validate({ query: leaderboardQuerySchema }), leaderboard);
router.get("/me", authenticate, me);
router.put("/me/listing", authenticate, toggleLimiter, validate({ body: listingBodySchema }), setListing);

router.use(makeErrorHandler("community", "Something went wrong in the community."));

export default router;
