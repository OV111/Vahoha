import { OMITTED_NOTE } from "@/capabilities/mentor/guard.js";
import type { MentorOutput } from "@/capabilities/mentor/schema.js";
import { failWith, pass, withOutput } from "@/evaluation/helpers/index.js";
import type { EvalCheck } from "@/evaluation/types/index.js";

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
