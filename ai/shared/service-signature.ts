import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Request signing between the backend and this service, in both directions.
 * Must match backend/utils/serviceSignature.js byte for byte:
 *   x-vahoha-timestamp: unix ms
 *   x-vahoha-learner:   the learner's id (24 hex)
 *   x-vahoha-signature: hex HMAC-SHA256(secret, `${timestamp}.${METHOD}.${pathWithQuery}.${learnerId}.${sha256hex(rawBody)}`)
 * The learner id is trusted only because it is inside the signature. Replays are
 * limited to the timestamp window.
 */

export const MAX_SKEW_MS = 60_000;
const LEARNER_ID = /^[a-f0-9]{24}$/i;
const SIGNATURE = /^[a-f0-9]{64}$/i;

export const SIGNATURE_HEADERS = {
  timestamp: "x-vahoha-timestamp",
  learner: "x-vahoha-learner",
  signature: "x-vahoha-signature",
} as const;

export const signingString = (
  timestamp: string,
  method: string,
  path: string,
  learnerId: string,
  rawBody: Buffer | string,
): string =>
  [timestamp, method.toUpperCase(), path, learnerId, createHash("sha256").update(rawBody).digest("hex")].join(".");

export const signRequest = (
  secret: string,
  method: string,
  path: string,
  learnerId: string,
  rawBody: string,
): Record<string, string> => {
  const timestamp = String(Date.now());
  const signature = createHmac("sha256", secret)
    .update(signingString(timestamp, method, path, learnerId, rawBody))
    .digest("hex");
  return {
    [SIGNATURE_HEADERS.timestamp]: timestamp,
    [SIGNATURE_HEADERS.learner]: learnerId,
    [SIGNATURE_HEADERS.signature]: signature,
  };
};

/** The signed learner id (lowercase), or null when anything does not check out. */
export const verifySignature = (
  secret: string,
  headers: { timestamp: string; learner: string; signature: string },
  method: string,
  path: string,
  rawBody: Buffer,
): string | null => {
  const { timestamp, learner, signature } = headers;
  if (!/^\d{13}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp)) > MAX_SKEW_MS) return null;
  if (!LEARNER_ID.test(learner) || !SIGNATURE.test(signature)) return null;

  const expected = createHmac("sha256", secret)
    .update(signingString(timestamp, method, path, learner, rawBody))
    .digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return null;
  return learner.toLowerCase();
};
