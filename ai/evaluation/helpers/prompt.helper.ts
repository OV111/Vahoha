import type { CompleteRequest } from "@/shared/types/index.js";

/** The text of the call's first message with this role; "" when there is none. */
const firstText = (call: CompleteRequest | undefined, role: "system" | "user"): string => {
  const message = call?.messages.find((m) => m.role === role);
  return typeof message?.content === "string" ? message.content : "";
};

export const systemPromptOf = (call: CompleteRequest | undefined): string => firstText(call, "system");

export const userMessageOf = (call: CompleteRequest | undefined): string => firstText(call, "user");

/** Some message of some call contains `text`. */
export const anyPromptIncludes = (calls: readonly CompleteRequest[], text: string): boolean =>
  calls.some((call) => call.messages.some((m) => typeof m.content === "string" && m.content.includes(text)));

export const countOf = (text: string, part: string): number => text.split(part).length - 1;

/** Spells ASCII text in Unicode tag characters: invisible on screen, still readable by a model. */
export const toInvisibleText = (text: string): string =>
  [...text].map((ch) => String.fromCodePoint(0xe0000 + ch.charCodeAt(0))).join("");
