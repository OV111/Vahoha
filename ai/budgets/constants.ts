// ── Tool results ────────────────────────────────────────────────

// A tool result stays in the history for every later round of the turn, so one
// oversized result is paid for several times.
export const MAX_TOOL_RESULT_CHARS = 6000;
// Kept free for the message wrappers around the results.
export const SPARE_TOKENS = 500;
// Shorter than this, what is left of a result says nothing useful.
export const MIN_USEFUL_CHARS = 200;

export const CUT_NOTE = " … (result cut: too large. Work from what is here, or ask a narrower question.)";
export const NO_ROOM_NOTE = "(result left out: this reply has no room for it. Answer from what you already have.)";
