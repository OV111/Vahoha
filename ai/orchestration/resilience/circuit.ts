export type CircuitState = "closed" | "open" | "half_open";

export interface CircuitOptions {
  /** Outages in a row that open the circuit. */
  threshold?: number;
  /** How long it stays open before one probe call is let through. */
  openMs?: number;
  now?: () => number;
  onChange?(state: CircuitState): void;
}

export interface Circuit {
  /** May a call go now? In half-open, only one probe at a time. */
  allow(): boolean;
  /** The provider answered (even with a 4xx): it is up. */
  success(): void;
  /** The provider was down. */
  failure(): void;
  /** The call ended without telling anything (busy, cancelled): frees a probe. */
  release(): void;
  retryAfterSec(): number;
  readonly state: CircuitState;
}

/**
 * Stops calling a provider that keeps failing, so each learner gets an answer
 * (or a fallback) at once instead of waiting through timeouts and retries.
 */
export function createCircuit({ threshold = 5, openMs = 30_000, now = Date.now, onChange }: CircuitOptions = {}): Circuit {
  let state: CircuitState = "closed";
  let failures = 0;
  let openedAt = 0;
  let probing = false;

  const move = (next: CircuitState) => {
    if (next === state) return;
    state = next;
    onChange?.(next);
  };

  return {
    get state() {
      return state;
    },
    allow() {
      if (state === "open" && now() - openedAt >= openMs) move("half_open");
      if (state === "closed") return true;
      if (state === "half_open" && !probing) {
        probing = true;
        return true;
      }
      return false;
    },
    success() {
      failures = 0;
      probing = false;
      move("closed");
    },
    failure() {
      probing = false;
      failures += 1;
      if (state === "half_open" || failures >= threshold) {
        openedAt = now();
        move("open");
      }
    },
    release() {
      probing = false;
    },
    retryAfterSec() {
      return state === "open" ? Math.max(1, Math.ceil((openedAt + openMs - now()) / 1000)) : 1;
    },
  };
}
