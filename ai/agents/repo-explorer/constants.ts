/** Rounds that may read files; one more round without tools writes the answer. */
export const MAX_TOOL_ROUNDS = 4;

export const MAX_FILES_READ = 12;
// Below the 6000 characters a tool result may have (budgets/constants.ts), with room for JSON escapes.
export const MAX_FILE_CHARS = 5000;
export const MAX_FILES_LISTED = 300;

export const MAX_FOCUS_CHARS = 300;

export const FALLBACK_TEXT = "I couldn't put questions together for this repository. Please try again.";
