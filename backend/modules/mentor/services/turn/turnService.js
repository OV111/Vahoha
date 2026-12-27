import { ObjectId } from "mongodb";
import { getUserPlan } from "../../../billing/index.js";
import {
  addUsageTokens,
  appendMessages,
  createSession,
  dailyMessageCapFor,
  getSession,
  getUserTimezone,
  lockSessionChallenge,
  releaseDailyMessage,
  reserveDailyMessage,
} from "../chat/sessionService.js";
import { composeUserMessage } from "./streamService.js";
import { foldConversation } from "../chat/summaryService.js";
import { recordUsageEvent } from "../chat/usageService.js";

/** The database steps around one mentor turn: reserve the message, open the chat, save the answer. */

// The slug goes into the system prompt, so one that came from the model is checked before it is stored.
const CHALLENGE_SLUG = /^[a-z0-9-]{1,80}$/;

/** Takes one of today's messages, before the model runs: counting afterwards would let parallel requests pass the cap. */
export const takeDailyMessage = async (db, userId) => {
  const [tz, plan] = await Promise.all([getUserTimezone(db, userId), getUserPlan(db, userId)]);
  const cap = dailyMessageCapFor(plan);
  const { allowed, resetAt, date } = await reserveDailyMessage(db, userId, tz, cap);
  const refund = () =>
    releaseDailyMessage(db, userId, tz, date).catch((err) =>
      console.error("could not refund the reserved message:", err),
    );
  return { allowed, resetAt, date, tz, plan, cap, refund };
};

/**
 * The learner's chat, or a new one. Once a chat has touched a challenge it stays
 * locked to it, even if a later request leaves `activity` out.
 */
export const openChat = async (db, userId, { sessionId, message, activity }) => {
  const found = sessionId ? await getSession(db, userId, sessionId) : null;
  const session = found ?? (await createSession(db, userId, message.slice(0, 60)));

  const lockedSlug = session.challengeSlug ?? null;
  const requestedSlug = activity?.surface === "challenge" ? activity.challengeSlug : null;
  if (!requestedSlug || requestedSlug === lockedSlug) return { ...session, challengeSlug: lockedSlug };

  await lockSessionChallenge(db, userId, session._id.toString(), requestedSlug);
  return { ...session, challengeSlug: requestedSlug };
};

/**
 * Saves a finished or stopped turn.
 * @returns {Promise<string|null>} the saved answer's id, or null when there was no answer text
 */
export const saveTurn = async (db, userId, { session, history, message, attachments, answer, quota }) => {
  const { content, aborted, usage, challengeSlug } = answer;
  const sessionId = session._id.toString();
  const answerId = content ? new ObjectId().toHexString() : null;

  await addUsageTokens(db, userId, usage, quota.tz, quota.date);

  // An empty reply is never saved: replayed next turn, the provider can reject it.
  if (content || aborted) {
    // With the file contents, so "now refactor that file" still works next turn.
    const userContent = composeUserMessage(message, attachments);
    await appendMessages(db, sessionId, userContent, content, usage, answerId, aborted);

    // Not awaited: the notes are for the next message and must not hold this stream open.
    void foldConversation(db, session, [
      ...history,
      { role: "user", content: userContent },
      ...(content ? [{ role: "assistant", content }] : []),
    ]);
  }
  await recordUsageEvent(db, userId, sessionId, usage, quota.tz, quota.date);

  const isNewSlug = typeof challengeSlug === "string" && challengeSlug !== session.challengeSlug;
  if (isNewSlug && CHALLENGE_SLUG.test(challengeSlug)) {
    await lockSessionChallenge(db, userId, sessionId, challengeSlug);
  }
  return answerId;
};
