import { randomUUID } from "node:crypto";

/**
 * Mentor turns that are running in the AI service right now.
 *
 * The AI service reads a turn's briefing and runs its tools through the internal
 * routes, naming the turn by id. The turn lives only while this process streams
 * it, so those routes work only for a live turn of the signed learner, and the
 * per-reply write budget is shared by every tool call in it. In memory, like
 * the rest of the stream state: one instance (see ADR 003).
 */

// Longer than the AI service's own limit for a mentor run (120s).
const TURN_TTL_MS = 3 * 60_000;
const turns = new Map();

const sweep = (now) => {
  for (const [id, turn] of turns) if (turn.expiresAt <= now) turns.delete(id);
};

/** @returns {string} the turn id to send to the AI service */
export const openTurn = (turn) => {
  const now = Date.now();
  sweep(now);
  const turnId = randomUUID();
  turns.set(turnId, { ...turn, expiresAt: now + TURN_TTL_MS });
  return turnId;
};

/** The live turn, only for the learner it belongs to. */
export const getTurn = (turnId, userId) => {
  const turn = typeof turnId === "string" ? turns.get(turnId) : undefined;
  if (!turn || turn.expiresAt <= Date.now() || turn.userId !== userId) return null;
  return turn;
};

export const closeTurn = (turnId) => {
  turns.delete(turnId);
};
