import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import { createRunLogger } from "@/orchestration/monitoring/run-logger.js";
import { createSentryReporter, initSentry, type SentryConfig } from "@/orchestration/monitoring/sentry.js";

export { createRunLogger, type RunLogLine, type RunLogWriter } from "@/orchestration/monitoring/run-logger.js";
export { logResilienceEvent } from "@/orchestration/monitoring/resilience-log.js";

/**
 * The monitoring middleware for the orchestrator. Without a Sentry DSN it only logs.
 * Put it after any middleware that can block a run: a run blocked in afterRun then
 * reaches the logger through onError, and is logged once, as failed.
 */
export function createMonitoring(options: { sentry: SentryConfig | null }): OrchestrationMiddleware[] {
  if (!options.sentry) return [createRunLogger()];
  initSentry(options.sentry);
  return [createSentryReporter(), createRunLogger()];
}
