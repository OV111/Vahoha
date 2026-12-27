import type { LlmMessage } from "@/shared/types/index.js";
import { TITLE_MAX_CHARS, type MentorTitleInput } from "@/capabilities/mentor-title/schema.js";

// Ported from backend/modules/mentor/services/chat/titleService.js; keep the two in step.
const MAX_INPUT_CHARS = 500;

export const TITLE_RULES = `You write short titles for developer chat conversations.

Rules:
- 3 to 6 words
- A noun phrase describing the TOPIC, not a sentence and not a reply
- Title Case
- No quotes, no trailing punctuation, no emoji
- Never answer the message or address the user

Examples:
"hey so my express route keeps returning 404 and i cant work out why" -> Express Route 404 Debugging
"what is a database index?" -> Database Index Basics
"can you review this react component for me" -> React Component Review
"i need help with text for my website homepage" -> Website Homepage Copy`;

export function buildTitleMessages(input: MentorTitleInput): LlmMessage[] {
  return [
    { role: "system", content: TITLE_RULES },
    { role: "user", content: input.message.slice(0, MAX_INPUT_CHARS) },
  ];
}

/** Strips what small models add despite the rules. Null when nothing usable is left. */
export function sanitizeTitle(raw: string): string | null {
  // Quotes are stripped after the "Title:" prefix, which they often sit behind.
  const title = raw
    .trim()
    .replace(/^.*?\btitles?\s*:\s*/i, "")
    .split("\n")[0]
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/[.!?,;:]+$/, "")
    .replace(/^["'`]+|["'`]+$/g, "")
    .trim();

  if (!title) return null;
  // That long is the model answering the message instead of naming it.
  if (title.length > 120) return null;
  return title.slice(0, TITLE_MAX_CHARS).trim();
}
