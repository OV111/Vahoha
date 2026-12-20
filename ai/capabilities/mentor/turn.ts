import type { AgentTurn, CapabilityContext } from "@/capabilities/capability.types.js";
import { SolutionGuard } from "@/capabilities/mentor/guard.js";
import { composeUserMessage, fitHistory, stripOldAttachments } from "@/capabilities/mentor/history.js";
import { buildSystemPrompt, SLUG_PATTERN } from "@/capabilities/mentor/prompt.js";
import type { MentorInput } from "@/capabilities/mentor/schema.js";

// An empty reply would be saved to the chat and replayed to the model next turn.
const EMPTY_ANSWER_FALLBACK =
  "I wasn't able to put an answer together just now. Could you ask that again, or in a slightly different way?";

const validSlug = (value: unknown): string | null =>
  typeof value === "string" && SLUG_PATTERN.test(value.trim()) ? value.trim() : null;

/**
 * One mentor turn. The challenge it protects starts from the backend's decision
 * and is raised mid-turn if the model opens a challenge attempt: from then on the
 * focus prompt is in the system prompt and every round's text passes SolutionGuard.
 */
export function createMentorTurn(input: MentorInput, context: CapabilityContext): AgentTurn {
  const briefing = context.mentorBriefing;
  if (!briefing) throw new Error("mentor turn needs the briefing");

  const activity = briefing.activity;
  let protectedSlug =
    validSlug(briefing.challengeSlug) ?? (activity?.surface === "challenge" ? validSlug(activity.challengeSlug) : null);

  const fitted = fitHistory(stripOldAttachments(briefing.history));

  return {
    messages: [
      ...fitted.messages,
      { role: "user", content: composeUserMessage(input.message, input.attachments) },
    ],

    systemPrompt: () =>
      buildSystemPrompt({
        learnerSummary: briefing.learnerSummary,
        activity,
        challengeSlug: protectedSlug,
        challengeAttempt: briefing.challengeAttempt,
        topicDetail: briefing.topicDetail,
        conversationSummary: briefing.conversationSummary,
        priorReplies: briefing.priorReplies,
      }),

    createTextFilter: () => (protectedSlug ? new SolutionGuard() : null),

    onToolCall(name, args) {
      if (name !== "get_challenge_attempt" || protectedSlug) return;
      protectedSlug = validSlug(args.challengeSlug);
    },

    fallbackText: EMPTY_ANSWER_FALLBACK,

    extras: () => ({ challengeSlug: protectedSlug, trimmedMessages: fitted.droppedMessages }),
  };
}
