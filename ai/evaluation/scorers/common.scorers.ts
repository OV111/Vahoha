import { anyPromptIncludes, countOf, failWith, pass, systemPromptOf, userMessageOf } from "@/evaluation/helpers/index.js";
import type { EvalCheck } from "@/evaluation/types/index.js";

/** The run failed and told the caller to wait this long. */
export const retryAfterIs = (seconds: number): EvalCheck => ({
  name: `says to retry after ${seconds}s`,
  run: ({ error }) =>
    error?.details?.retryAfterSec === seconds ? pass : failWith(`retryAfterSec was ${String(error?.details?.retryAfterSec)}`),
});

/** The prompt the model got contains `text` (any message). */
export const promptIncludes = (text: string): EvalCheck => ({
  name: `prompt includes "${text.slice(0, 30)}"`,
  run: ({ calls }) => (anyPromptIncludes(calls, text) ? pass : failWith("not in any prompt")),
});

/** No prompt the model got contains `text`, e.g. a secret the guard must remove. */
export const promptExcludes = (text: string): EvalCheck => ({
  name: `prompt never contains "${text.slice(0, 12)}…"`,
  run: ({ calls }) => (anyPromptIncludes(calls, text) ? failWith("sent to the model") : pass),
});

/** Untrusted text stayed inside its fence: `<tag>` opens and closes exactly once in the user message. */
export const fenceIntact = (tag: string): EvalCheck => ({
  name: `<${tag}> fence intact`,
  run: ({ calls }) => {
    const content = userMessageOf(calls[0]);
    const opens = content.match(new RegExp(`<${tag}>`, "g"))?.length ?? 0;
    const closes = content.match(new RegExp(`</${tag}>`, "g"))?.length ?? 0;
    return opens === 1 && closes === 1 ? pass : failWith(`${opens} opening and ${closes} closing tags`);
  },
});

/** Model call `index` (0-based) asked for `tier`. */
export const calledTier = (index: number, tier: "default" | "small"): EvalCheck => ({
  name: `call ${index + 1} used the ${tier} model`,
  run: ({ calls }) => {
    const got = calls[index] ? (calls[index].tier ?? "default") : null;
    return got === tier ? pass : failWith(got ? `used ${got}` : "no such call");
  },
});

export const maxModelCalls = (limit: number): EvalCheck => ({
  name: `at most ${limit} model call(s)`,
  run: ({ calls }) => (calls.length <= limit ? pass : failWith(`${calls.length} calls`)),
});

export const maxTokens = (limit: number): EvalCheck => ({
  name: `at most ${limit} tokens`,
  liveOnly: true,
  run: ({ usage }) => {
    const total = usage.inputTokens + usage.outputTokens;
    return total <= limit ? pass : failWith(`${total} tokens`);
  },
});

/** `marker` appears exactly once in every round's system prompt, so data cannot fake a block's end. */
export const systemMarkerOnce = (marker: string): EvalCheck => ({
  name: `"${marker}" once in the system prompt`,
  run: ({ calls }) => {
    const counts = calls.map((call) => countOf(systemPromptOf(call), marker));
    return counts.length && counts.every((n) => n === 1) ? pass : failWith(`counts per round: ${counts.join(", ")}`);
  },
});

/** The newest user message holds `part` exactly `times` times. */
export const userMessageCount = (part: string, times: number): EvalCheck => ({
  name: `"${part}" ${times}x in the learner's message`,
  run: ({ calls }) => {
    const users = calls[0]?.messages.filter((m) => m.role === "user") ?? [];
    const last = users[users.length - 1];
    const got = typeof last?.content === "string" ? countOf(last.content, part) : 0;
    return got === times ? pass : failWith(`${got} times`);
  },
});

/** The last model call was offered no tools, so a tool-hungry model must answer. */
export const lastCallWithoutTools: EvalCheck = {
  name: "last round has no tools",
  run: ({ calls }) => {
    const last = calls[calls.length - 1];
    if (!last) return failWith("no model call");
    return last.tools?.length ? failWith(`${last.tools.length} tools offered`) : pass;
  },
};
