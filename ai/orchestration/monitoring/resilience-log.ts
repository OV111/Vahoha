import * as Sentry from "@sentry/node";
import type { ResilienceEvent } from "@/orchestration/resilience/index.js";

/**
 * Logs fallbacks and circuit changes as JSON lines. An opening circuit also goes
 * to Sentry when it is set up: it means the model provider is down for everyone.
 */
export function logResilienceEvent(event: ResilienceEvent): void {
  console.warn(JSON.stringify({ event: `ai_${event.type}`, ...event, type: undefined }));
  if (event.type === "circuit" && event.state === "open" && Sentry.isInitialized()) {
    Sentry.captureMessage(`AI model circuit opened: ${event.tier}`, {
      level: "error",
      fingerprint: ["ai-circuit", event.tier],
      tags: { tier: event.tier },
    });
  }
}
