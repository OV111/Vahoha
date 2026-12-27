import { executeTool, summarizeToolResult } from "../tools/agentTools.js";
import { getTurn } from "./aiTurns.js";
import { prefetchTurnContext, resolveProtectedSlug } from "../turn/streamService.js";
import { fail } from "../../../../utils/httpErrors.js";

/**
 * What the AI service reads for a live mentor turn (via modules/ai-bridge).
 * A turn exists only while this process streams it, and only for its own learner.
 */

const TOOL_NAME = /^[a-z_]{1,64}$/;

const liveTurn = (userId, turnId) => {
  const turn = getTurn(turnId, userId);
  if (!turn) fail(404, "Turn not found");
  return turn;
};

/** Everything the mentor knows before the model's first round. Shape: MentorBriefing in ai/shared/types/mentor.types.ts. */
export const getMentorBriefing = async (userId, turnId) => {
  const turn = liveTurn(userId, turnId);
  const protectedSlug = resolveProtectedSlug(turn.challengeSlug, turn.activity);
  const { learnerSummary, challengeAttempt, topicDetail } = await prefetchTurnContext(turn.ctx, {
    protectedSlug,
    activity: turn.activity,
  });

  return {
    learnerSummary,
    activity: turn.activity,
    challengeSlug: turn.challengeSlug,
    challengeAttempt,
    topicDetail,
    conversationSummary: turn.conversationSummary,
    history: turn.history,
    priorReplies: turn.priorReplies,
  };
};

/** Runs one tool with the turn's own context and write budget. `display` is what the learner's screen may see. */
export const runMentorTool = async (userId, turnId, name, args) => {
  const turn = liveTurn(userId, turnId);
  if (typeof name !== "string" || !TOOL_NAME.test(name)) fail(400, "Invalid tool name");
  const safeArgs = args && typeof args === "object" && !Array.isArray(args) ? args : {};

  const result = await executeTool(name, safeArgs, turn.ctx);
  return { result, display: summarizeToolResult(name, result) };
};
