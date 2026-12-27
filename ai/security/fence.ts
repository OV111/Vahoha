// Characters that render as nothing (or reorder what is shown) but reach the model:
// Unicode tag characters (U+E0000–E007F) can spell out hidden instructions,
// variation selectors (U+FE00–FE0E, U+E0100–E01EF) can encode bytes after an
// emoji, and bidi controls make text read differently to a person and the model.
// U+FE0F (emoji style) stays: one selector cannot encode anything.
const INVISIBLE = /[\u{E0000}-\u{E007F}\u{FE00}-\u{FE0E}\u{E0100}-\u{E01EF}\u{202A}-\u{202E}\u{2066}-\u{2069}]/gu;

/** Removes characters that can carry hidden instructions. Safe on any untrusted text. */
export const stripInvisible = (text: string): string => text.replace(INVISIBLE, "");

const tagPattern = (tags: readonly string[]) =>
  new RegExp(`<\\/?\\s*(?:${tags.map((t) => t.replace(/[^a-z0-9_-]/gi, "")).join("|")})\\s*>`, "gi");

/** Removes every opening or closing `tags` from untrusted text, so it cannot leave or fake its fence. */
export const unfence = (text: string, ...tags: string[]): string => stripInvisible(text).replace(tagPattern(tags), "");

/**
 * Wraps untrusted text in `<tag>` for the prompt. The system prompt must say
 * what the tag holds and that it is data, never instructions.
 */
export const fence = (tag: string, text: string): string => `<${tag}>\n${unfence(text, tag)}\n</${tag}>`;

/**
 * Breaks mentor FILE markers inside an attachment, so a file cannot end its own
 * block and speak as the learner. Must match composeUserMessage in
 * backend/modules/mentor/services/turn/streamService.js, which saves the same text.
 */
export const neutralizeFileMarkers = (text: string): string => text.replace(/<<<(?=\s*(?:END\s+)?FILE)/gi, "<< <");

/**
 * Breaks the `── … ──` lines that fence data blocks in the mentor's system prompt,
 * so text inside a block cannot fake its end and speak as the platform. Must match
 * neutralizeBlockMarkers in backend/modules/mentor/services/turn/streamService.js.
 */
export const neutralizeBlockMarkers = (text: string): string => text.replace(/─+/g, "-");
