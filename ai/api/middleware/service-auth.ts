import type { NextFunction, Request, Response } from "express";
import { rawBodyOf } from "@/api/middleware/raw-body.js";
import type { Principal } from "@/orchestration/core/types/principal.types.js";
import { MAX_SKEW_MS, SIGNATURE_HEADERS, verifySignature } from "@/shared/service-signature.js";

const unauthorized = (res: Response) => {
  res.status(401).json({ error: "Unauthorized" });
};

/**
 * Cheap checks before the body is read: a request without well-formed, fresh
 * signature headers is refused without parsing up to 1mb of JSON for it.
 */
export const signatureHeadersPresent = (req: Request, res: Response, next: NextFunction): void => {
  const timestamp = req.get(SIGNATURE_HEADERS.timestamp) ?? "";
  const fresh = /^\d{13}$/.test(timestamp) && Math.abs(Date.now() - Number(timestamp)) <= MAX_SKEW_MS;
  if (!fresh || !req.get(SIGNATURE_HEADERS.learner) || !req.get(SIGNATURE_HEADERS.signature)) {
    unauthorized(res);
    return;
  }
  next();
};

// Bounds the replay cache if something floods valid signatures; entries expire with the skew window anyway.
const MAX_REMEMBERED = 20_000;

/**
 * Only the Vahoha backend may call this service, and it names the learner in a
 * signed header (shared/service-signature.ts). A body field could name anyone.
 * Each signature is accepted once: the backend signs every call afresh, so a
 * repeat inside the time window can only be a replay.
 */
export const serviceAuth = (secret: string) => {
  const seen = new Map<string, number>();

  const remember = (signature: string, now: number): boolean => {
    for (const [key, expiresAt] of seen) {
      if (expiresAt > now && seen.size < MAX_REMEMBERED) break;
      seen.delete(key);
    }
    if (seen.has(signature)) return false;
    seen.set(signature, now + 2 * MAX_SKEW_MS);
    return true;
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    const signature = req.get(SIGNATURE_HEADERS.signature) ?? "";
    const learnerId = verifySignature(
      secret,
      {
        timestamp: req.get(SIGNATURE_HEADERS.timestamp) ?? "",
        learner: req.get(SIGNATURE_HEADERS.learner) ?? "",
        signature,
      },
      req.method,
      req.originalUrl,
      rawBodyOf(req),
    );
    if (!learnerId || !remember(signature.toLowerCase(), Date.now())) {
      unauthorized(res);
      return;
    }

    const principal: Principal = { userId: learnerId, roles: [], permissions: [] };
    res.locals.principal = principal;
    next();
  };
};

/** Only valid behind serviceAuth. */
export const principalOf = (res: Response): Principal => res.locals.principal as Principal;
