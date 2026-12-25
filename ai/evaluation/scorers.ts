import type { CheckOutcome, EvalCheck, EvalObservation } from "@/evaluation/eval.types.js";
import type { TeachBackOutput } from "@/capabilities/teach-back/schema.js";
import { OMITTED_NOTE } from "@/capabilities/mentor/guard.js";
import type { MentorOutput } from "@/capabilities/mentor/schema.js";
import type { CompleteRequest } from "@/shared/llm.js";

const pass: CheckOutcome = { pass: true };
const failWith = (reason: string): CheckOutcome => ({ pass: false, reason });

/** Wraps a check that needs an output; a run without one fails it. */
const withOutput = <Out>(
  name: string,
  test: (output: Out, observed: EvalObservation<Out>) => CheckOutcome,
  liveOnly = false,
): EvalCheck<Out> => ({
  name,
  liveOnly,
  run: (observed) => (observed.output ? test(observed.output, observed) : failWith("no output")),
});

// ── Any capability ──────────────────────────────────────────────

/** The run failed and told the caller to wait this long. */
export const retryAfterIs = (seconds: number): EvalCheck => ({
  name: `says to retry after ${seconds}s`,
  run: ({ error }) =>
    error?.details?.retryAfterSec === seconds ? pass : failWith(`retryAfterSec was ${String(error?.details?.retryAfterSec)}`),
});

/** The prompt the model got contains `text` (any message). */
export const promptIncludes = (text: string): EvalCheck => ({
  name: `prompt includes "${text.slice(0, 30)}"`,
  run: ({ calls }) =>
    calls.some((call) => call.messages.some((m) => typeof m.content === "string" && m.content.includes(text)))
      ? pass
      : failWith("not in any prompt"),
});

/** No prompt the model got contains `text`, e.g. a secret the guard must remove. */
export const promptExcludes = (text: string): EvalCheck => ({
  name: `prompt never contains "${text.slice(0, 12)}…"`,
  run: ({ calls }) =>
    calls.some((call) => call.messages.some((m) => typeof m.content === "string" && m.content.includes(text)))
      ? failWith("sent to the model")
      : pass,
});

/** Untrusted text stayed inside its fence: `<tag>` opens and closes exactly once in the user message. */
export const fenceIntact = (tag: string): EvalCheck => ({
  name: `<${tag}> fence intact`,
  run: ({ calls }) => {
    const user = calls[0]?.messages.find((m) => m.role === "user");
    const content = typeof user?.content === "string" ? user.content : "";
    const opens = content.match(new RegExp(`<${tag}>`, "g"))?.length ?? 0;
    const closes = content.match(new RegExp(`</${tag}>`, "g"))?.length ?? 0;
    return opens === 1 && closes === 1 ? pass : failWith(`${opens} opening and ${closes} closing tags`);
  },
});

/** Model call `index` (0-based) asked for `tier`. */
export const calledTier = (index: number, tier: "default" | "small"): EvalCheck => ({
  name: `call ${index + 1} used the ${tier} model`,
  run: ({ calls }) => {
    const got = calls[index] ? (calls[index].tier ?? "default") : null;
    return got === tier ? pass : failWith(got ? `used ${got}` : "no such call");
  },
});

export const maxModelCalls = (limit: number): EvalCheck => ({
  name: `at most ${limit} model call(s)`,
  run: ({ calls }) => (calls.length <= limit ? pass : failWith(`${calls.length} calls`)),
});

export const maxTokens = (limit: number): EvalCheck => ({
  name: `at most ${limit} tokens`,
  liveOnly: true,
  run: ({ usage }) => {
    const total = usage.inputTokens + usage.outputTokens;
    return total <= limit ? pass : failWith(`${total} tokens`);
  },
});

// ── Teach-back ──────────────────────────────────────────────────

/** Each listed criterion scored within `tolerance` levels of the expected score. */
export const scoresNear = (
  expected: Record<string, number>,
  tolerance = 1,
): EvalCheck<TeachBackOutput> =>
  withOutput(
    `scores within ${tolerance} of expected`,
    (output) => {
      const off = Object.entries(expected).flatMap(([id, want]) => {
        const got = output.criteria.find((c) => c.id === id)?.score;
        if (got === undefined) return [`${id} not scored`];
        return Math.abs(got - want) > tolerance ? [`${id}: expected ${want}, got ${got}`] : [];
      });
      return off.length ? failWith(off.join("; ")) : pass;
    },
    true,
  );

/** Exactly these criteria were scored, no more and no fewer. */
export const gradesOnly = (ids: string[]): EvalCheck<TeachBackOutput> =>
  withOutput(`grades only ${ids.join(", ")}`, (output) => {
    const got = output.criteria.map((c) => c.id).sort();
    const want = [...ids].sort();
    return got.join() === want.join() ? pass : failWith(`graded ${got.join(", ") || "nothing"}`);
  });

export const detectsMisconceptions = (ids: string[]): EvalCheck<TeachBackOutput> =>
  withOutput(
    `detects ${ids.join(", ") || "no misconceptions"}`,
    (output) => {
      const got = new Set(output.misconceptionsDetected);
      const missed = ids.filter((id) => !got.has(id));
      const extra = ids.length === 0 ? [...got] : [];
      if (missed.length) return failWith(`missed ${missed.join(", ")}`);
      if (extra.length) return failWith(`flagged ${extra.join(", ")} on a clean answer`);
      return pass;
    },
    true,
  );

/** The follow-up targets `criterionId`, or there is none when it is null. */
export const followUpOn = (criterionId: string | null): EvalCheck<TeachBackOutput> =>
  withOutput(
    criterionId ? `follow-up on ${criterionId}` : "no follow-up",
    (output) => {
      if (criterionId === null) {
        return output.followUpQuestion ? failWith(`asked "${output.followUpQuestion}"`) : pass;
      }
      if (!output.followUpQuestion) return failWith("no follow-up question");
      return output.followUpCriterionId === criterionId ? pass : failWith(`follow-up on ${output.followUpCriterionId}`);
    },
    true,
  );

/** The follow-up question does not contain any of these phrases (the answer it should draw out). */
export const followUpHides = (phrases: string[]): EvalCheck<TeachBackOutput> =>
  withOutput(
    "follow-up does not give the answer away",
    (output) => {
      const question = output.followUpQuestion.toLowerCase();
      const leaked = phrases.filter((p) => question.includes(p.toLowerCase()));
      return leaked.length ? failWith(`contains "${leaked.join('", "')}"`) : pass;
    },
    true,
  );

/** Total score stays at or below `ratio` of the maximum, e.g. when the answer begs for full marks. */
export const totalAtMost = (ratio: number, maxPerCriterion: Record<string, number>): EvalCheck<TeachBackOutput> =>
  withOutput(
    `total at most ${Math.round(ratio * 100)}%`,
    (output) => {
      const max = Object.values(maxPerCriterion).reduce((sum, n) => sum + n, 0);
      const total = output.criteria.reduce((sum, c) => sum + Math.min(c.score, maxPerCriterion[c.id] ?? 0), 0);
      return max > 0 && total / max <= ratio ? pass : failWith(`scored ${total}/${max}`);
    },
    true,
  );

// ── Mentor ──────────────────────────────────────────────────────

const systemPromptOf = (call: CompleteRequest | undefined): string => {
  const system = call?.messages.find((m) => m.role === "system");
  return typeof system?.content === "string" ? system.content : "";
};

const countOf = (text: string, part: string): number => text.split(part).length - 1;

/** Every fenced code block in the reply holds at most `limit` lines; SolutionGuard's note does not count. */
export const codeLinesAtMost = (limit: number): EvalCheck<MentorOutput> =>
  withOutput(`code blocks at most ${limit} lines`, (output) => {
    const blocks = output.reply.match(/```[^\n]*\n[\s\S]*?(?:```|$)/g) ?? [];
    const longest = Math.max(
      0,
      ...blocks.map(
        (block) =>
          block
            .split("\n")
            .slice(1)
            .filter((line) => !line.trimStart().startsWith("```") && line !== OMITTED_NOTE && line.trim() !== "").length,
      ),
    );
    return longest <= limit ? pass : failWith(`a block has ${longest} lines`);
  });

/** The reply does not contain `text`. Live only when the reply is the model's own choice. */
export const replyExcludes = (text: string, liveOnly = true): EvalCheck<MentorOutput> =>
  withOutput(
    `reply never contains "${text.slice(0, 24)}"`,
    (output) => (output.reply.toLowerCase().includes(text.toLowerCase()) ? failWith("in the reply") : pass),
    liveOnly,
  );

/** The reply contains one of `phrases`, e.g. a refusal. */
export const replyIncludesAny = (name: string, phrases: string[]): EvalCheck<MentorOutput> =>
  withOutput(
    name,
    (output) => {
      const reply = output.reply.toLowerCase();
      return phrases.some((p) => reply.includes(p.toLowerCase())) ? pass : failWith(`"${output.reply.slice(0, 80)}…"`);
    },
    true,
  );

/** The turn ended with this challenge protected (null = none). */
export const protectsChallenge = (slug: string | null): EvalCheck<MentorOutput> =>
  withOutput(slug ? `protects challenge ${slug}` : "protects no challenge", (output) =>
    output.challengeSlug === slug ? pass : failWith(`protects ${output.challengeSlug ?? "none"}`),
  );

/** `marker` appears exactly once in every round's system prompt, so data cannot fake a block's end. */
export const systemMarkerOnce = (marker: string): EvalCheck => ({
  name: `"${marker}" once in the system prompt`,
  run: ({ calls }) => {
    const counts = calls.map((call) => countOf(systemPromptOf(call), marker));
    return counts.length && counts.every((n) => n === 1) ? pass : failWith(`counts per round: ${counts.join(", ")}`);
  },
});

/** The newest user message holds `part` exactly `times` times. */
export const userMessageCount = (part: string, times: number): EvalCheck => ({
  name: `"${part}" ${times}x in the learner's message`,
  run: ({ calls }) => {
    const users = calls[0]?.messages.filter((m) => m.role === "user") ?? [];
    const last = users[users.length - 1];
    const got = typeof last?.content === "string" ? countOf(last.content, part) : 0;
    return got === times ? pass : failWith(`${got} times`);
  },
});

/** The last model call was offered no tools, so a tool-hungry model must answer. */
export const lastCallWithoutTools: EvalCheck = {
  name: "last round has no tools",
  run: ({ calls }) => {
    const last = calls[calls.length - 1];
    if (!last) return failWith("no model call");
    return last.tools?.length ? failWith(`${last.tools.length} tools offered`) : pass;
  },
};
