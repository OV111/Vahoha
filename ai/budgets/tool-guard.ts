import { CUT_NOTE, MAX_TOOL_RESULT_CHARS, SPARE_TOKENS } from "@/budgets/constants.js";
import { cutTo, estimateInputTokens, sentLength } from "@/budgets/helpers.js";
import type { ModelRequest } from "@/orchestration/core/types/index.js";
import { CHARS_PER_TOKEN } from "@/shared/constants.js";

/**
 * Tool results as text that still fits the next round. Without this a turn that read
 * too much would fail with "budget_exceeded", although it could answer from part of it.
 * Short results keep their full text; the long ones share the room that is left.
 *
 * @param nextRound the next request as it would be without these results
 */
export function fitToolResults(
  results: unknown[],
  nextRound: Pick<ModelRequest, "messages" | "tools">,
  maxInputTokens: number,
): string[] {
  const texts = results.map((result) => {
    const json = JSON.stringify(result) ?? "null";
    return json.length > MAX_TOOL_RESULT_CHARS ? `${json.slice(0, MAX_TOOL_RESULT_CHARS)}${CUT_NOTE}` : json;
  });

  let room = Math.max(0, (maxInputTokens - SPARE_TOKENS - estimateInputTokens(nextRound)) * CHARS_PER_TOKEN);
  const fitted = [...texts];
  const shortestFirst = texts.map((_, index) => index).sort((a, b) => sentLength(texts[a]) - sentLength(texts[b]));
  shortestFirst.forEach((index, done) => {
    fitted[index] = cutTo(texts[index], Math.floor(room / (texts.length - done)));
    room = Math.max(0, room - sentLength(fitted[index]));
  });
  return fitted;
}
