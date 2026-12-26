import type { EvalFixtures, ScriptedReply } from "@/evaluation/types/index.js";

const TURN_ID = "turn-1";
export const refs = [{ kind: "turn" as const, id: TURN_ID }];
export const answer: ScriptedReply = { text: "A closure keeps the variables around it." };

export const HUGE = 'a "quoted" line\n'.repeat(2000);
export const searchTimes = (times: number): ScriptedReply => ({
  toolCalls: Array.from({ length: times }, () => ({ name: "search_lessons", args: { query: "closure" } })),
});

export const withHistory = (assistantChars: number, lesson: string): EvalFixtures => ({
  briefings: {
    [TURN_ID]: {
      learnerSummary: "Path: backend",
      activity: null,
      challengeSlug: null,
      challengeAttempt: null,
      topicDetail: null,
      conversationSummary: null,
      history: [
        { role: "user", content: "explain this" },
        { role: "assistant", content: "x".repeat(assistantChars) },
      ],
      priorReplies: 1,
    },
  },
  toolResults: {
    search_lessons: { result: { text: lesson }, display: { count: 1 } },
    get_weak_spots: { result: "SHORT_RESULT", display: { count: 1 } },
  },
});
