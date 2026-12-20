import { OrchestrationFailure } from "@/orchestration/core/errors.js";
import type { ModelRequest, OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import type { OrchestrationContext } from "@/orchestration/core/types/execution.types.js";
import { stripInvisible } from "@/security/fence.js";
import { redactSecrets } from "@/security/secrets.js";

// About 70k tokens: above the largest prompt any capability builds (the mentor's
// history is cut at 24k), below the model's window. Past it, something is wrong.
const MAX_PROMPT_CHARS = 250_000;

export interface RedactionLogLine {
  event: "ai_redacted";
  runId: string;
  capability: string;
  kinds: string[];
}

export type RedactionWriter = (line: RedactionLogLine) => void;

const writeJson: RedactionWriter = (line) => console.warn(JSON.stringify(line));

/**
 * The last check before a prompt leaves for the model, on every round of every
 * capability. Learner, tool and earlier assistant messages are untrusted (a past
 * reply can echo what the learner pasted): secrets in them are replaced and hidden
 * characters dropped. The system prompt is ours and is left alone. Messages are
 * cleaned in place, so an agent's later rounds reuse the cleaned history.
 */
export function createSecurityGuard(write: RedactionWriter = writeJson): OrchestrationMiddleware {
  return {
    name: "security-guard",
    beforeModel: (run: OrchestrationContext, request: ModelRequest) => {
      let chars = 0;
      const kinds: string[] = [];

      for (const message of request.messages) {
        if (typeof message.content !== "string") continue;
        if (message.role !== "system" && message.role !== "developer") {
          const { text, found } = redactSecrets(stripInvisible(message.content));
          if (found.length) kinds.push(...found);
          message.content = text;
        }
        chars += message.content.length;
      }

      if (kinds.length) {
        write({ event: "ai_redacted", runId: run.runId, capability: run.request.capability, kinds: [...new Set(kinds)] });
      }
      if (chars > MAX_PROMPT_CHARS) {
        throw new OrchestrationFailure("blocked", "This request is too large for the AI", false, { chars });
      }
    },
  };
}
