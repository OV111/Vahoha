import { estimateTokens, MODEL } from "../services/turn/streamService.js";

/** Turns what the AI service answers into what the rest of the mentor expects. */

// "busy" gets the code the local Groq gate uses, so the learner sees the same "try again" message.
export const aiServiceError = (error) => {
  const err = new Error(`AI service: ${error?.code ?? "unknown"}: ${error?.message ?? ""}`);
  err.code = error?.code;
  if (error?.code === "busy") {
    err.code = "groq_busy";
    err.retryAfterSec = Number(error.details?.retryAfterSec) || 5;
  }
  return err;
};

// A stopped turn reports nothing, so its tokens are estimated and still count.
const toUsage = (reported, { content, toolCalls, trimmedMessages, startedAt }) => {
  const promptTokens = reported?.inputTokens ?? 0;
  const completionTokens = reported?.outputTokens ?? estimateTokens(content);
  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    cachedTokens: 0,
    rounds: reported?.iterations ?? 0,
    toolCalls,
    estimated: !reported || Boolean(reported.estimated),
    latencyMs: Date.now() - startedAt,
    model: MODEL,
    trimmedMessages: Number.isInteger(trimmedMessages) ? trimmedMessages : 0,
  };
};

/** `final` is the service's last event, or null when the learner stopped the turn. */
export const toTurnResult = ({ content, toolCalls, final }, { aborted, challengeSlug, startedAt }) => {
  const output = final?.result?.output ?? {};
  return {
    content,
    aborted,
    challengeSlug: typeof output.challengeSlug === "string" ? output.challengeSlug : challengeSlug,
    usage: toUsage(final?.usage, { content, toolCalls, trimmedMessages: output.trimmedMessages, startedAt }),
  };
};
