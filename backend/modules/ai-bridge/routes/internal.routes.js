import express, { Router } from "express";
import { Buffer } from "node:buffer";
import process from "node:process";
import { getLearnerView, getMentorBriefing, runMentorTool } from "../../mentor/index.js";
import { getCvTextForAi } from "../../teams/index.js";
import { getRubricForAi } from "../../../services/mastery/rubricService.js";
import { MAX_SKEW_MS, SIGNATURE_HEADERS, verifySignature } from "../../../utils/serviceSignature.js";
import { dbOf, makeErrorHandler } from "../../../utils/respond.js";
import { fail } from "../../../utils/httpErrors.js";

// Plain bodies: the AI service reads these answers as they are, not wrapped in { success, data }.
const answer = (run) => async (req, res, next) => {
  try {
    res.json(await run(req));
  } catch (err) {
    next(err);
  }
};

// Bounds the replay memory if valid signatures flood in; entries expire with the time window anyway.
const MAX_REMEMBERED = 20_000;
const seenSignatures = new Map();

// The AI service signs every call afresh (tool calls carry their call id), so a
// repeat inside the window can only be a replay. Per process: fine on one instance.
const firstUse = (signature, now = Date.now()) => {
  for (const [key, expiresAt] of seenSignatures) {
    if (expiresAt > now && seenSignatures.size < MAX_REMEMBERED) break;
    seenSignatures.delete(key);
  }
  if (seenSignatures.has(signature)) return false;
  seenSignatures.set(signature, now + 2 * MAX_SKEW_MS);
  return true;
};

const verifyAiService = (req, res, next) => {
  const secret = process.env.AI_SERVICE_SECRET ?? "";
  // Off unless configured: nothing here exists for anyone else.
  if (secret.length < 32) return res.status(404).json({ message: "Not found" });

  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  const learnerId = verifySignature(
    secret,
    {
      timestamp: req.get(SIGNATURE_HEADERS.timestamp),
      learner: req.get(SIGNATURE_HEADERS.learner),
      signature: req.get(SIGNATURE_HEADERS.signature),
    },
    req.method,
    req.originalUrl,
    rawBody,
  );
  if (!learnerId || !firstUse(req.get(SIGNATURE_HEADERS.signature).toLowerCase())) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    req.body = rawBody.length ? JSON.parse(rawBody.toString("utf8")) : {};
  } catch {
    return res.status(400).json({ message: "Invalid JSON" });
  }
  req.aiLearnerId = learnerId;
  next();
};

const router = Router();

router.use(express.raw({ type: "application/json", limit: "64kb" }), verifyAiService);
router.post("/mentor/briefing", answer((req) => getMentorBriefing(req.aiLearnerId, req.body.turnId)));
router.post(
  "/mentor/tools",
  answer((req) => runMentorTool(req.aiLearnerId, req.body.turnId, req.body.name, req.body.args)),
);
router.post(
  "/cv/text",
  answer((req) => {
    const { cvUrl } = req.body;
    if (typeof cvUrl !== "string" || cvUrl.length > 500) fail(400, "Invalid cvUrl");
    return getCvTextForAi(dbOf(req), req.aiLearnerId, cvUrl);
  }),
);
router.post(
  "/learner/view",
  answer((req) => getLearnerView(dbOf(req), req.aiLearnerId, req.body.scope, { topic: req.body.topic ?? null })),
);
router.post(
  "/teach-back/rubric",
  answer((req) => getRubricForAi(dbOf(req), req.body.rubricId)),
);
router.use(makeErrorHandler("ai-bridge"));

export default router;
