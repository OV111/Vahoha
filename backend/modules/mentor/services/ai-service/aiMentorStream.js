import { streamAiService } from "../../../../services/ai/aiServiceClient.js";
import { aiServiceError, toTurnResult } from "../../helpers/aiTurnResult.js";
import { openTurn, closeTurn } from "./aiTurns.js";
import { createToolContext } from "../turn/streamService.js";

// Above the AI service's own 120s limit for a mentor run, so it reports its own timeout first.
const STREAM_TIMEOUT_MS = 150_000;

const emit = (res, event) => {
  if (!res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`);
};

const requestAnswer = ({ userId, turnId, message, attachments, signal }) =>
  streamAiService("/api/ai/mentor/stream", {
    userId,
    body: {
      input: { message, attachments: attachments.map(({ name, content }) => ({ name, content })) },
      refs: [{ kind: "turn", id: turnId }],
    },
    signal,
    timeoutMs: STREAM_TIMEOUT_MS,
  });

// Passes one event on to the learner and records it in `answer`.
const relay = (event, answer, res) => {
  switch (event.type) {
    case "delta":
      answer.content += event.content;
      return emit(res, { type: "delta", content: event.content });
    case "tool_call":
      answer.toolCalls.push(event.name);
      return emit(res, { type: "tool_call", id: event.id, name: event.name, input: event.input });
    case "tool_result":
      return emit(res, { type: "tool_result", id: event.id, result: event.result });
    case "result":
      answer.final = event;
      return;
    case "error":
      throw aiServiceError(event.error);
  }
};

/**
 * Same contract as streamAgentResponse, with the model work done by the AI service.
 * The turn stays open while it streams, so the service can read its briefing and
 * run its tools through modules/ai-bridge.
 *
 * @returns {Promise<{ content: string, usage: object, challengeSlug: string|null, aborted: boolean }>}
 */
export async function streamViaAiService({
  res,
  db,
  userId,
  sessionMessages,
  userMessage,
  attachments = [],
  activity = null,
  sessionId = null,
  challengeSlug = null,
  conversationSummary = null,
  signal = null,
}) {
  const startedAt = Date.now();
  const answer = { content: "", toolCalls: [], final: null };
  const turnId = openTurn({
    userId,
    activity,
    challengeSlug,
    conversationSummary,
    history: sessionMessages.map(({ role, content }) => ({ role, content })),
    priorReplies: sessionMessages.filter((m) => m.role === "assistant").length,
    ctx: createToolContext({ db, userId, sessionId }),
  });

  try {
    for await (const event of requestAnswer({ userId, turnId, message: userMessage, attachments, signal })) {
      if (signal?.aborted) break;
      relay(event, answer, res);
    }
  } catch (err) {
    // A cancelled fetch throws too; that is the learner leaving, not a fault.
    if (!signal?.aborted) throw err;
  } finally {
    closeTurn(turnId);
  }

  const aborted = Boolean(signal?.aborted);
  if (!aborted && !answer.final) throw new Error("AI service stream ended without a result");
  return toTurnResult(answer, { aborted, challengeSlug, startedAt });
}
