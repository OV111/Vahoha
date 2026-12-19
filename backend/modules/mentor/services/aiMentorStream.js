import { streamAiService } from "../../../services/aiServiceClient.js";
import { openTurn, closeTurn } from "./aiTurns.js";
import { createToolContext, estimateTokens, MODEL } from "./streamService.js";

// Above the AI service's own 120s limit for a mentor run, so it reports its own timeout first.
const STREAM_TIMEOUT_MS = 150_000;

const emit = (res, event) => {
  if (!res.writableEnded) res.write(`data: ${JSON.stringify(event)}\n\n`);
};

// "busy" becomes the same error the local gate throws, so the controller shows its
// "busy, try again in N seconds" message and refunds the message.
const aiServiceError = (error) => {
  const err = new Error(`AI service: ${error?.code ?? "unknown"}: ${error?.message ?? ""}`);
  if (error?.code === "busy") {
    err.code = "groq_busy";
    err.retryAfterSec = Number(error.details?.retryAfterSec) || 5;
  } else {
    err.code = error?.code;
  }
  return err;
};

/**
 * Same contract as streamAgentResponse, with the model work done by the AI service.
 * This side keeps the turn open so the service can read its briefing and run its
 * tools (modules/ai-bridge), and relays the service's events to the learner.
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
  const turnId = openTurn({
    userId,
    activity,
    challengeSlug,
    conversationSummary,
    history: sessionMessages.map(({ role, content }) => ({ role, content })),
    priorReplies: sessionMessages.filter((m) => m.role === "assistant").length,
    ctx: createToolContext({ db, userId, sessionId }),
  });

  let content = "";
  let final = null;
  const toolCalls = [];

  try {
    const events = streamAiService("/api/ai/mentor/stream", {
      userId,
      body: {
        input: { message: userMessage, attachments: attachments.map(({ name, content }) => ({ name, content })) },
        refs: [{ kind: "turn", id: turnId }],
      },
      signal,
      timeoutMs: STREAM_TIMEOUT_MS,
    });
    for await (const event of events) {
      if (signal?.aborted) break;
      if (event.type === "delta") {
        content += event.content;
        emit(res, { type: "delta", content: event.content });
      } else if (event.type === "tool_call") {
        toolCalls.push(event.name);
        emit(res, { type: "tool_call", id: event.id, name: event.name, input: event.input });
      } else if (event.type === "tool_result") {
        emit(res, { type: "tool_result", id: event.id, result: event.result });
      } else if (event.type === "result") {
        final = event;
      } else if (event.type === "error") {
        throw aiServiceError(event.error);
      }
    }
  } catch (err) {
    // A cancelled fetch throws too; that is the learner leaving, not a fault.
    if (!signal?.aborted) throw err;
  } finally {
    closeTurn(turnId);
  }

  const aborted = Boolean(signal?.aborted);
  if (!aborted && !final) throw new Error("AI service stream ended without a result");
  const output = final?.result?.output ?? {};
  const reported = final?.usage;
  // A stopped turn reports nothing; its tokens are estimated so the daily total never under-counts.
  const promptTokens = reported?.inputTokens ?? 0;
  const completionTokens = reported?.outputTokens ?? estimateTokens(content);

  return {
    content,
    aborted,
    challengeSlug: typeof output.challengeSlug === "string" ? output.challengeSlug : challengeSlug,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
      cachedTokens: 0,
      rounds: reported?.iterations ?? 0,
      toolCalls,
      estimated: !reported || Boolean(reported.estimated),
      latencyMs: Date.now() - startedAt,
      model: MODEL,
      trimmedMessages: Number.isInteger(output.trimmedMessages) ? output.trimmedMessages : 0,
    },
  };
}
