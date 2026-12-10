import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { rawBodyOf } from "@/api/middleware/raw-body.js";
import type { Principal } from "@/orchestration/core/types/principal.types.js";

/**
 * Only the Vahoha backend may call this service, and it names the learner.
 *
 * The backend signs every request:
 *   x-vahoha-timestamp: unix ms
 *   x-vahoha-learner:   the authenticated user's id (24 hex)
 *   x-vahoha-signature: hex HMAC-SHA256(secret, signingString)
 *   signingString = `${timestamp}.${METHOD}.${path}.${learnerId}.${sha256hex(rawBody)}`
 * The backend's signer must build exactly this string.
 *
 * The learner id is trusted only because it is inside the signature; a body
 * field could name anyone. Replays are limited to the timestamp window.
 */

const MAX_SKEW_MS = 60_000;
const LEARNER_ID = /^[a-f0-9]{24}$/i;
const SIGNATURE = /^[a-f0-9]{64}$/i;

export const signingString = (
  timestamp: string,
  method: string,
  path: string,
  learnerId: string,
  rawBody: Buffer,
): string =>
  [timestamp, method.toUpperCase(), path, learnerId, createHash("sha256").update(rawBody).digest("hex")].join(".");

const unauthorized = (res: Response): void => {
  res.status(401).json({ error: "Unauthorized" });
};

export const serviceAuth =
  (secret: string) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const timestamp = req.get("x-vahoha-timestamp") ?? "";
    const learnerId = req.get("x-vahoha-learner") ?? "";
    const signature = req.get("x-vahoha-signature") ?? "";

    const sentAt = Number(timestamp);
    if (!/^\d{13}$/.test(timestamp) || Math.abs(Date.now() - sentAt) > MAX_SKEW_MS) return unauthorized(res);
    if (!LEARNER_ID.test(learnerId) || !SIGNATURE.test(signature)) return unauthorized(res);

    const expected = createHmac("sha256", secret)
      .update(signingString(timestamp, req.method, req.originalUrl, learnerId, rawBodyOf(req)))
      .digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return unauthorized(res);

    const principal: Principal = { userId: learnerId.toLowerCase(), roles: [], permissions: [] };
    res.locals.principal = principal;
    next();
  };

/** Only valid behind serviceAuth. */
export const principalOf = (res: Response): Principal => res.locals.principal as Principal;
