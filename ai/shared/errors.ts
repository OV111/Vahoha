// ── Model ───────────────────────────────────────────────────────

/** The model could not take the call in time; nothing was sent. */
export class LlmBusyError extends Error {
  constructor(readonly retryAfterSec: number) {
    super("The AI is busy right now.");
    this.name = "LlmBusyError";
  }
}

/** The provider answered with an error, or could not be reached (status undefined). */
export class LlmError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly cause?: unknown,
    /** From the provider's retry-after header on a 429. */
    readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

/** Unreachable, timed out or a 5xx: the provider is down, not the request at fault. A 429 is pacing, not an outage. */
export const isProviderOutage = (error: unknown): boolean =>
  error instanceof LlmError && (error.status === undefined || error.status >= 500);

/** The model is known to be down (circuit open); nothing was sent. */
export class LlmUnavailableError extends Error {
  constructor(readonly retryAfterSec: number) {
    super("The AI is unavailable right now.");
    this.name = "LlmUnavailableError";
  }
}

// ── Repositories ────────────────────────────────────────────────

/**
 * "not_found" also covers a private repository and a bad URL: the learner can fix
 * those. "unavailable" is GitHub's or our problem, so trying again may help.
 */
export class RepositoryError extends Error {
  constructor(
    readonly kind: "not_found" | "unavailable",
    message: string,
  ) {
    super(message);
    this.name = "RepositoryError";
  }
}
