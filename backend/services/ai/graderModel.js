import { groqChat } from "./groqChat.js";
import { GroqBusyError } from "./groqGate.js";

/** What every rubric grader shares: teach-back, challenge explanations, voice exams and judgment debriefs. */

export const MODEL = "openai/gpt-oss-120b";

// Busy is the gate's answer, not a fault: nothing has been saved yet, so the learner just retries.
export const askGroq = async (params, priority) => {
  try {
    return await groqChat(params, { priority });
  } catch (err) {
    if (err instanceof GroqBusyError) {
      throw Object.assign(new Error(`The AI is busy right now. Try again in ${err.retryAfterSec} seconds.`), { status: 503 });
    }
    throw err;
  }
};

export const stripFences = (raw) =>
  raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
