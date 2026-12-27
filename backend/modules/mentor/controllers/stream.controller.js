import { trackEvent } from "../../../services/activity/eventService.js";
import { aiServiceServes } from "../../../services/ai/aiServiceClient.js";
import { dbOf } from "../../../utils/respond.js";
import { needsTitle, titleInTime } from "../helpers/chatTitle.js";
import { openEventStream } from "../helpers/eventStream.js";
import { errorEvent, usageEvent } from "../helpers/streamMessages.js";
import { streamViaAiService } from "../services/ai-service/aiMentorStream.js";
import { findMentorPause } from "../services/turn/mentorPause.js";
import { updateSession } from "../services/chat/sessionService.js";
import { streamAgentResponse } from "../services/turn/streamService.js";
import { liveMessages } from "../services/chat/summaryService.js";
import { generateTitle } from "../services/chat/titleService.js";
import { openChat, saveTurn, takeDailyMessage } from "../services/turn/turnService.js";

const NO_USAGE = { promptTokens: 0, completionTokens: 0, totalTokens: 0, rounds: 0, estimated: true };

/** POST /api/mentor/stream: one mentor message in, the answer out as server-sent events. */
export const stream = async (req, res) => {
  const db = dbOf(req);
  const userId = req.user._id.toString();
  const { sessionId, message, attachments = [], activity = null } = req.body;

  const pause = await findMentorPause(db, userId);
  if (pause) return res.status(423).json(pause);

  const quota = await takeDailyMessage(db, userId);
  if (!quota.allowed) {
    const { resetAt, cap, plan } = quota;
    return res.status(429).json({ message: "Daily message limit reached.", resetAt, cap, plan });
  }

  let session;
  try {
    await trackEvent(db, userId, "mentor_message", { hasAttachments: attachments.length > 0 });
    session = await openChat(db, userId, { sessionId, message, activity });
  } catch (err) {
    await quota.refund();
    throw err;
  }

  const chatId = session._id.toString();
  const history = liveMessages(session);
  // Started before the answer so it runs alongside it.
  const titlePromise = needsTitle(session) ? generateTitle(userId, message) : null;
  const events = openEventStream(res);
  let answered = false;

  try {
    const runTurn = aiServiceServes("mentor") ? streamViaAiService : streamAgentResponse;
    const { content = "", aborted = false, usage: reported, challengeSlug } = await runTurn({
      res,
      db,
      userId,
      sessionId: chatId,
      sessionMessages: history,
      conversationSummary: session.summary?.text ?? null,
      userMessage: message,
      attachments,
      activity,
      challengeSlug: session.challengeSlug,
      signal: events.signal,
    });
    answered = true;

    const usage = reported ?? NO_USAGE;
    const answer = { content, aborted, usage, challengeSlug };
    const answerId = await saveTurn(db, userId, { session, history, message, attachments, answer, quota });
    if (aborted || !events.isOpen()) return;

    const title = titlePromise && (await titleInTime(titlePromise));
    if (title) {
      await updateSession(db, userId, chatId, { title });
      events.send({ type: "title", sessionId: chatId, title });
    }
    events.send(usageEvent(usage));
    if (answerId) events.send({ type: "saved", messageId: answerId });
    // Only after the save: "done" lets the client send the next message, which re-reads this chat.
    events.send({ type: "done" });
    events.finish();
  } catch (err) {
    if (!answered) await quota.refund();
    if (err.code !== "groq_busy") console.error("stream error:", err);
    events.send(errorEvent(err));
    events.close();
  } finally {
    events.stopListening();
  }
};
