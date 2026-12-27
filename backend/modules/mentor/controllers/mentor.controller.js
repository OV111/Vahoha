import {
  createSession as dbCreateSession,
  listSessionsPage,
  getSession,
  getUserTimezone,
  getUsageToday,
  updateSession,
  deleteSession,
  deleteAllSessions,
  MAX_TURNS,
  dailyMessageCapFor,
} from "../services/chat/sessionService.js";
import { CONTEXT_WINDOW_TOKENS, HISTORY_TOKEN_BUDGET, MODEL } from "../services/turn/streamService.js";
import { getUsageSummary } from "../services/chat/usageService.js";
import { setMessageFeedback } from "../services/chat/feedbackService.js";
import { toolDefinitions } from "../services/tools/toolDefinitions.js";
import { ATTACHMENT_LIMITS } from "../schemas/mentor.schemas.js";
import { getUserPlan } from "../../billing/index.js";

export const rateMessage = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const userId = req.user._id.toString();
    const { vote, reason = null } = req.body;
    const saved = await setMessageFeedback(db, userId, req.params.id, req.params.messageId, { vote, reason });
    // 404 for "not yours" too, like the other session routes.
    if (!saved) return res.status(404).json({ message: "Message not found" });
    res.status(204).end();
  } catch (err) {
    console.error("rateMessage error:", err);
    res.status(500).json({ message: "Failed to save feedback" });
  }
};

export const createSession = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const userId = req.user._id.toString();
    const { title } = req.body;
    const session = await dbCreateSession(db, userId, title);
    res.status(201).json(session);
  } catch (err) {
    console.error("createSession error:", err);
    res.status(500).json({ message: "Failed to create session" });
  }
};

export const getSessions = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const userId = req.user._id.toString();
    const { limit, before, q, challenge } = req.query;
    res.json(
      await listSessionsPage(db, userId, { limit, before, q, challengeOnly: challenge === "true" }),
    );
  } catch (err) {
    console.error("getSessions error:", err);
    res.status(500).json({ message: "Failed to fetch sessions" });
  }
};

export const getSessionById = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const userId = req.user._id.toString();
    const session = await getSession(db, userId, req.params.id);
    if (!session) return res.status(404).json({ message: "Session not found" });
    res.json(session);
  } catch (err) {
    console.error("getSessionById error:", err);
    res.status(500).json({ message: "Failed to fetch session" });
  }
};

export const updateSessionById = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const userId = req.user._id.toString();
    // A rename through this endpoint is always a deliberate user action, so
    // lock the title against later auto-generation.
    const session = await updateSession(db, userId, req.params.id, {
      ...req.body,
      ...(req.body.title !== undefined && { titleLocked: true }),
    });

    // Also 404 when the session belongs to someone else — a 403 would confirm
    // that the id exists, which is information the caller shouldn't get.
    if (!session) return res.status(404).json({ message: "Session not found" });
    res.json(session);
  } catch (err) {
    console.error("updateSessionById error:", err);
    res.status(500).json({ message: "Failed to update session" });
  }
};

export const deleteAllSessionsForUser = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const deleted = await deleteAllSessions(db, req.user._id.toString(), { keepPinned: req.query.keepPinned === "true" });
    res.json({ success: true, deleted });
  } catch (err) {
    console.error("deleteAllSessions error:", err);
    res.status(500).json({ message: "Failed to delete chats" });
  }
};

export const deleteSessionById = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const userId = req.user._id.toString();
    const deleted = await deleteSession(db, userId, req.params.id);
    if (!deleted) return res.status(404).json({ message: "Session not found" });
    res.json({ success: true });
  } catch (err) {
    console.error("deleteSessionById error:", err);
    res.status(500).json({ message: "Failed to delete session" });
  }
};

/**
 * GET /api/mentor/context
 *
 * Real runtime facts for the /context command. Everything here is read from the
 * same constants and collections the agent actually uses, so it cannot drift —
 * which is precisely how the old hardcoded context panel ended up stating a
 * skill level, streak and exam score that were never true.
 */
export const getContext = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const userId = req.user._id.toString();

    const [tz, plan] = await Promise.all([getUserTimezone(db, userId), getUserPlan(db, userId)]);
    const dailyCap = dailyMessageCapFor(plan);
    const usage = await getUsageToday(db, userId, tz, dailyCap);

    res.json({
      model: MODEL,
      tools: toolDefinitions.map((t) => t.function.name),
      limits: {
        maxTurns: MAX_TURNS,
        dailyMessageCap: dailyCap,
        maxAttachments: ATTACHMENT_LIMITS.MAX_FILES,
        maxAttachmentChars: ATTACHMENT_LIMITS.MAX_TOTAL_CHARS,
        contextWindowTokens: CONTEXT_WINDOW_TOKENS,
        historyTokenBudget: HISTORY_TOKEN_BUDGET,
      },
      // used / cap / remaining plus tokens: { prompt, completion, total } today
      usage,
    });
  } catch (err) {
    console.error("getContext error:", err);
    res.status(500).json({ message: "Failed to load context" });
  }
};

/** GET /api/mentor/usage?days=30 — feeds the "Mentor usage" tab in settings. */
export const getUsage = async (req, res) => {
  try {
    const db = req.app.locals.db;
    const userId = req.user._id.toString();
    const [tz, plan] = await Promise.all([getUserTimezone(db, userId), getUserPlan(db, userId)]);
    res.json(await getUsageSummary(db, userId, req.query.days, tz, dailyMessageCapFor(plan)));
  } catch (err) {
    console.error("getUsage error:", err);
    res.status(500).json({ message: "Failed to load usage" });
  }
};
