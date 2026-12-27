import { CONTEXT_WINDOW_TOKENS } from "../services/turn/streamService.js";

/** The events the mentor stream sends around the answer itself. */

export const usageEvent = ({ totalTokens, promptTokens, completionTokens, trimmedMessages = 0 }) => ({
  type: "usage",
  usage: { totalTokens, promptTokens, completionTokens, contextWindowTokens: CONTEXT_WINDOW_TOKENS, trimmedMessages },
});

export const errorEvent = (err) =>
  err.code === "groq_busy"
    ? { type: "error", message: `The mentor is busy right now. Try again in ${err.retryAfterSec} seconds.`, code: err.code }
    : { type: "error", message: "Agent error. Please try again." };
