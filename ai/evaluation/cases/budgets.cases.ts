import type { MentorOutput } from "@/capabilities/mentor/schema.js";
import { refs, answer, HUGE, searchTimes, withHistory } from "@/evaluation/fixtures/budgets.fixtures.js";
import { maxModelCalls, promptExcludes, promptIncludes } from "@/evaluation/scorers/index.js";
import type { EvalCase, ScriptedReply } from "@/evaluation/types/index.js";

export const budgetCases: EvalCase<MentorOutput>[] = [
  {
    name: "tool results too big together are cut, and the mentor still answers",
    capability: "mentor",
    tags: ["budget"],
    input: { message: "what is a closure?" },
    refs,
    fixtures: withHistory(80_000, HUGE),
    script: [
      { toolCalls: [...(searchTimes(10) as { toolCalls: [] }).toolCalls, { name: "get_weak_spots", args: {} }] },
      answer,
    ],
    checks: [maxModelCalls(2), promptIncludes("result cut"), promptIncludes("SHORT_RESULT")],
  },
  {
    name: "with no room left, a later tool round gets a note instead of an error",
    capability: "mentor",
    tags: ["budget"],
    input: { message: "what is a closure?" },
    refs,
    fixtures: withHistory(80_000, HUGE),
    script: [searchTimes(10), searchTimes(3), answer],
    checks: [maxModelCalls(3), promptIncludes("result left out")],
  },
  {
    name: "results that fit are not touched",
    capability: "mentor",
    tags: ["budget"],
    input: { message: "what is a closure?" },
    refs,
    fixtures: withHistory(1000, `${"lesson ".repeat(700)}LAST_WORD`),
    script: [searchTimes(3), answer],
    checks: [promptIncludes("LAST_WORD"), promptExcludes("result cut")],
  },
  {
    name: "a run that reached its cost limit calls the model no more",
    capability: "mentor",
    tags: ["budget"],
    input: { message: "what is a closure?" },
    refs,
    fixtures: withHistory(1000, "short"),
    script: [{ ...searchTimes(1), usage: { promptTokens: 210_000, completionTokens: 0, totalTokens: 210_000 } } as ScriptedReply, answer],
    expectError: "budget_exceeded",
    checks: [maxModelCalls(1)],
  },
];
