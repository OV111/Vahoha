import { CUT_NOTE, MIN_USEFUL_CHARS, NO_ROOM_NOTE } from "@/budgets/constants.js";
import type { ModelRequest } from "@/orchestration/core/types/index.js";
import { CHARS_PER_TOKEN } from "@/shared/constants.js";

// ── Token estimate ──────────────────────────────────────────────

export const estimateInputTokens = (request: Pick<ModelRequest, "messages" | "tools">): number =>
  Math.ceil(
    (JSON.stringify(request.messages).length + (request.tools ? JSON.stringify(request.tools).length : 0)) /
      CHARS_PER_TOKEN,
  );

// ── Tool results ────────────────────────────────────────────────

// Quotes and newlines are escaped again when the request is sent, so a text counts for more than its length.
export const sentLength = (text: string): number => JSON.stringify(text).length;

/** The text, cut to `maxChars` as sent, or a note when too little of it would be left. */
export function cutTo(text: string, maxChars: number): string {
  if (sentLength(text) <= maxChars) return text;
  let keep = Math.min(text.length, maxChars - CUT_NOTE.length);
  while (keep >= MIN_USEFUL_CHARS) {
    const cut = `${text.slice(0, keep)}${CUT_NOTE}`;
    const over = sentLength(cut) - maxChars;
    if (over <= 0) return cut;
    keep -= over;
  }
  return NO_ROOM_NOTE;
}
