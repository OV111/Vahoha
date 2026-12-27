import process from "node:process";
import { signRequest } from "../../utils/serviceSignature.js";

/**
 * Calls to the AI service (ai/). Every body is { input, refs }: input is what the
 * learner gave, refs name what the service reads for itself through the internal
 * routes (modules/ai-bridge). Data never travels the other way unasked.
 */

const configured = () => Boolean(process.env.AI_SERVICE_URL) && (process.env.AI_SERVICE_SECRET ?? "").length >= 32;

/** True when `feature` ("mentor", "cv-review") is listed in AI_SERVICE_FEATURES and the service is configured. */
export const aiServiceServes = (feature) =>
  configured() &&
  (process.env.AI_SERVICE_FEATURES ?? "")
    .split(",")
    .map((name) => name.trim())
    .includes(feature);

const post = (path, { userId, body, signal }) => {
  const raw = JSON.stringify(body);
  const base = process.env.AI_SERVICE_URL.replace(/\/+$/, "");
  return fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...signRequest(process.env.AI_SERVICE_SECRET, "POST", path, userId, raw),
    },
    body: raw,
    signal,
  });
};

/**
 * One capability run. Resolves to the orchestration response ({ result } or { error }),
 * whatever the status; throws only when the service can't be reached or answers
 * something that is not one.
 */
export const callAiService = async (path, { userId, body, timeoutMs = 60_000 }) => {
  const res = await post(path, { userId, body, signal: AbortSignal.timeout(timeoutMs) });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // handled below
  }
  if (!data || (!data.result && !data.error)) throw new Error(`AI service answered ${res.status}`);
  return data;
};

/** A streamed capability run: yields its events (delta, tool_call, tool_result, then result or error). */
export async function* streamAiService(path, { userId, body, signal, timeoutMs }) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const res = await post(path, { userId, body, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!res.ok || !res.body) throw new Error(`AI service answered ${res.status}`);

  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let end;
    while ((end = buffer.indexOf("\n\n")) >= 0) {
      const frame = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      for (const line of frame.split("\n")) {
        if (line.startsWith("data: ")) yield JSON.parse(line.slice(6));
      }
    }
  }
}
