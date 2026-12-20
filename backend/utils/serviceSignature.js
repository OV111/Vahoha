import { Buffer } from "node:buffer";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Request signing between this backend and the AI service, in both directions.
 * Must match ai/shared/service-signature.ts byte for byte:
 *   x-vahoha-timestamp: unix ms
 *   x-vahoha-learner:   the learner's id (24 hex)
 *   x-vahoha-signature: hex HMAC-SHA256(secret, `${timestamp}.${METHOD}.${pathWithQuery}.${learnerId}.${sha256hex(rawBody)}`)
 * The learner id is trusted only because it is inside the signature. Each receiver
 * accepts a signature once inside the timestamp window, so a captured request
 * cannot be replayed.
 */

export const MAX_SKEW_MS = 60_000;
const LEARNER_ID = /^[a-f0-9]{24}$/i;
const SIGNATURE = /^[a-f0-9]{64}$/i;

export const SIGNATURE_HEADERS = Object.freeze({
  timestamp: "x-vahoha-timestamp",
  learner: "x-vahoha-learner",
  signature: "x-vahoha-signature",
});

const signingString = (timestamp, method, path, learnerId, rawBody) =>
  [timestamp, method.toUpperCase(), path, learnerId, createHash("sha256").update(rawBody).digest("hex")].join(".");

export const signRequest = (secret, method, path, learnerId, rawBody) => {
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
export const verifySignature = (secret, { timestamp = "", learner = "", signature = "" }, method, path, rawBody) => {
  if (!/^\d{13}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp)) > MAX_SKEW_MS) return null;
  if (!LEARNER_ID.test(learner) || !SIGNATURE.test(signature)) return null;

  const expected = createHmac("sha256", secret)
    .update(signingString(timestamp, method, path, learner, rawBody))
    .digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return null;
  return learner.toLowerCase();
};
