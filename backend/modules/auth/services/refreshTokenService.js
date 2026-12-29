import { ObjectId } from "mongodb";
import crypto from "node:crypto";
import { createAccessToken, createRefreshToken, REFRESH_TOKEN_TTL_MS } from "../../../utils/jwtToken.js";

// Tracks issued refresh tokens by their jti so logout / password-reset can
// actually revoke a session instead of just deleting the client-side copy.
// We store a hash of the jti, never the token itself.

// A refresh response can be lost (page reload, dropped network, client timeout) after the
// server has rotated. The browser then retries with the old cookie, so it must keep
// working briefly or the user is signed out.
const ROTATION_GRACE_MS = 60 * 1000;

const hashJti = (jti) => crypto.createHash("sha256").update(jti).digest("hex");

/**
 * Issues a fresh access + refresh token pair for a user and records the
 * refresh token's jti as valid until it is rotated or revoked. Every token
 * rotated from the same sign-in shares its sessionId.
 */
export const issueTokenPair = async (db, userId, sessionId = new ObjectId()) => {
  const collection = db.collection("refreshTokens");
  const { token: refreshToken, jti } = createRefreshToken({ id: userId });
  const accessToken = createAccessToken({ id: userId });

  await collection.insertOne({
    userId: new ObjectId(userId),
    sessionId,
    jtiHash: hashJti(jti),
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
  });

  return { accessToken, refreshToken };
};

/**
 * Exchanges a refresh token's jti for a new pair. The old token stays usable for
 * ROTATION_GRACE_MS after its first use; $min keeps a retry from extending that.
 * Returns null when the token is unknown, revoked or past its grace period.
 */
export const rotateRefreshToken = async (db, userId, jti) => {
  const now = Date.now();
  const existing = await db.collection("refreshTokens").findOneAndUpdate(
    { userId: new ObjectId(userId), jtiHash: hashJti(jti), expiresAt: { $gt: new Date(now) } },
    { $min: { expiresAt: new Date(now + ROTATION_GRACE_MS) } },
  );
  if (!existing) return null;

  // Tokens issued before sessionId existed use their own _id as the session.
  return issueTokenPair(db, userId, existing.sessionId ?? existing._id);
};

/**
 * Revokes the whole session behind a refresh token (used on logout), including
 * tokens still in their grace period.
 */
export const revokeRefreshToken = async (db, jti) => {
  const collection = db.collection("refreshTokens");
  const token = await collection.findOne({ jtiHash: hashJti(jti) });
  if (!token) return;
  const sessionId = token.sessionId ?? token._id;
  await collection.deleteMany({
    userId: token.userId,
    $or: [{ sessionId }, { _id: sessionId }],
  });
};

/** Revokes every refresh token for a user (used on password reset). */
export const revokeAllRefreshTokens = async (db, userId) => {
  const collection = db.collection("refreshTokens");
  await collection.deleteMany({ userId: new ObjectId(userId) });
};
