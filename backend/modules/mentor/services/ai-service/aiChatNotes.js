import { callAiService } from "../../../../services/ai/aiServiceClient.js";

/**
 * A chat's title and running notes, written by the AI service. Both are extras
 * nobody waits for: any failure is null and the chat keeps what it has.
 */

// Just above the AI service's own limits for these runs (ai/budgets/limits.ts).
const TITLE_TIMEOUT_MS = 12_000;
const SUMMARY_TIMEOUT_MS = 25_000;

// The service refuses a turn over 8000 characters and reads only the first 800 of each.
const MAX_TURN_CHARS = 1000;
const MAX_TITLE_INPUT_CHARS = 500;

const ask = async (capability, userId, input, timeoutMs) => {
  try {
    const { result, error } = await callAiService(`/api/ai/${capability}`, { userId, body: { input }, timeoutMs });
    if (error && error.code !== "busy") console.error(`${capability}: AI service answered ${error.code}`);
    return result?.output ?? null;
  } catch (err) {
    console.error(`${capability}: AI service unreachable:`, err.message);
    return null;
  }
};

export const titleViaAiService = async (userId, message) => {
  const input = { message: message.slice(0, MAX_TITLE_INPUT_CHARS) };
  const output = await ask("mentor-title", userId, input, TITLE_TIMEOUT_MS);
  return output?.title ?? null;
};

export const summaryViaAiService = async (userId, previousSummary, messages) => {
  const turns = messages
    .map(({ role, content }) => ({ role, content: String(content ?? "").trim().slice(0, MAX_TURN_CHARS) }))
    .filter((turn) => turn.content);
  if (!turns.length) return null;

  const input = { messages: turns, ...(previousSummary && { previousSummary }) };
  const output = await ask("mentor-summary", userId, input, SUMMARY_TIMEOUT_MS);
  return output?.summary ?? null;
};
