import * as Sentry from "@sentry/node";
import type { OrchestrationErrorCode } from "@/orchestration/core/errors.js";
import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import type { OrchestrationContext, OrchestrationError } from "@/orchestration/core/types/execution.types.js";

export interface SentryConfig {
  dsn: string;
  environment: string;
  release?: string;
}

// Faults worth a person's look. busy, cancelled, invalid_input, blocked and
// budget_exceeded are the system working as designed, and would bury these.
const REPORTED: ReadonlySet<string> = new Set<OrchestrationErrorCode>([
  "llm_failed",
  "invalid_output",
  "context_failed",
  "timeout",
  "no_capability",
  "internal",
]);

export function initSentry(config: SentryConfig): void {
  Sentry.init({
    dsn: config.dsn,
    environment: config.environment,
    release: config.release,
    // Bodies hold learner answers, CVs and chat text: keep them out.
    dataCollection: { httpBodies: [], cookies: false },
    tracesSampleRate: 0,
    // Console lines become breadcrumbs on every event, and some carry model output
    // (a JSON parse error quotes the text it failed on). Our events need none.
    beforeBreadcrumb: (breadcrumb) => (breadcrumb.category === "console" ? null : breadcrumb),
    // An event from an uncaught error could still carry the request it happened in.
    beforeSend: (event) => {
      if (event.request) event.request = { method: event.request.method, url: event.request.url };
      return event;
    },
  });
}

/**
 * Sends failed runs to Sentry as codes and numbers only: the error message is the
 * generic user-facing one, and the input, output and details never leave.
 */
export function createSentryReporter(): OrchestrationMiddleware {
  return {
    name: "sentry",
    onError: (run: OrchestrationContext, error: OrchestrationError) => {
      if (!REPORTED.has(error.code)) return;
      Sentry.captureMessage(`AI run failed: ${run.request.capability} ${error.code}`, {
        level: "error",
        // One issue per capability and code, however many runs hit it.
        fingerprint: ["ai-run", run.request.capability, error.code],
        tags: { capability: run.request.capability, code: error.code, surface: run.request.surface },
        extra: {
          runId: run.runId,
          requestId: run.request.requestId,
          rounds: run.usage.iterations,
          retryable: error.retryable,
          ms: Date.now() - Date.parse(run.startedAt),
        },
      });
    },
  };
}
