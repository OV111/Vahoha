/**
 * Admission control for the one Groq key every capability shares. Ported from
 * backend/services/ai/groqGate.js (same rules); while some features still call Groq
 * from the backend, give each side its own share of the key's limits.
 *
 *  - token bucket: a call costs its estimated tokens and waits until the bucket
 *    holds them. Refills continuously, so a burst is smoothed, not refused.
 *  - concurrency cap: a stream counts until its last chunk.
 *  - priority: continuation (a reply already under way) before interactive
 *    before background. First come first served inside each.
 *  - pause: when Groq answers 429, every call holds until its retry-after.
 *
 * A call that cannot start within `maxWaitMs` fails with LlmBusyError.
 * The clock is a parameter so the rules can be tested without timers.
 */

import { LlmBusyError } from "@/shared/errors.js";
import type { LlmPriority } from "@/shared/types/index.js";

const PRIORITY_ORDER: Record<LlmPriority, number> = { continuation: 0, interactive: 1, background: 2 };

export interface GatePermit {
  /** Frees the slot. `usedTokens` corrects the estimate the call was charged. */
  done(usedTokens?: number): void;
}

export interface GateOptions {
  /** null = no token bucket: only the concurrency cap and the 429 pause apply. */
  tokensPerMinute: number | null;
  maxConcurrent: number;
  now?: () => number;
}

interface Waiter {
  cost: number;
  permit: InternalPermit;
  resolve: (permit: GatePermit) => void;
  timeout?: ReturnType<typeof setTimeout>;
}

interface InternalPermit extends GatePermit {
  cost: number;
  released: boolean;
}

export interface LlmGate {
  acquire(request: { cost: number; priority: LlmPriority; maxWaitMs: number }): Promise<GatePermit>;
  pause(seconds: number): void;
}

export function createGate({ tokensPerMinute, maxConcurrent, now = Date.now }: GateOptions): LlmGate {
  const capacity = tokensPerMinute;
  const refillPerMs = capacity ? capacity / 60_000 : 0;
  let tokens = capacity ?? 0;
  let lastRefill = now();
  let active = 0;
  let pausedUntil = 0;
  let wakeTimer: ReturnType<typeof setTimeout> | null = null;
  const queues: Waiter[][] = [[], [], []];

  const refill = () => {
    const t = now();
    if (capacity) tokens = Math.min(capacity, tokens + (t - lastRefill) * refillPerMs);
    lastRefill = t;
  };

  // ms until a call costing `cost` could start, ignoring who is ahead of it
  const waitFor = (cost: number): number => {
    refill();
    const paused = Math.max(0, pausedUntil - now());
    const missing = capacity && tokens < cost ? Math.ceil((cost - tokens) / refillPerMs) : 0;
    return Math.max(paused, missing);
  };

  const drain = (): void => {
    if (wakeTimer) clearTimeout(wakeTimer);
    wakeTimer = null;
    for (const queue of queues) {
      while (queue.length) {
        const head = queue[0];
        if (active >= maxConcurrent) return; // a release drains again
        const wait = waitFor(head.cost);
        if (wait > 0) {
          wakeTimer = setTimeout(drain, wait + 5);
          wakeTimer.unref?.();
          return;
        }
        queue.shift();
        if (head.timeout) clearTimeout(head.timeout);
        if (capacity) tokens -= head.cost;
        active += 1;
        head.resolve(head.permit);
      }
    }
  };

  const finish = (permit: InternalPermit, usedTokens?: number): void => {
    if (permit.released) return;
    permit.released = true;
    active -= 1;
    // Charge the real usage; tokens may go negative, a debt repaid by time.
    if (capacity && usedTokens !== undefined && Number.isFinite(usedTokens)) {
      refill();
      tokens = Math.min(capacity, tokens - (usedTokens - permit.cost));
    }
    drain();
  };

  const acquire: LlmGate["acquire"] = ({ cost, priority, maxWaitMs }) =>
    new Promise((resolve, reject) => {
      const permit: InternalPermit = {
        cost: capacity ? Math.min(Math.max(cost, 1), capacity) : cost,
        released: false,
        done: (usedTokens) => finish(permit, usedTokens),
      };
      const waiter: Waiter = { cost: permit.cost, permit, resolve };
      const queue = queues[PRIORITY_ORDER[priority]];
      queue.push(waiter);

      const retryAfterSec = () => Math.max(1, Math.ceil(waitFor(permit.cost) / 1000));
      const giveUp = () => {
        const at = queue.indexOf(waiter);
        if (at !== -1) queue.splice(at, 1);
        reject(new LlmBusyError(retryAfterSec()));
      };

      drain();
      if (!queue.includes(waiter)) return;
      // 0 means "start now or not at all".
      if (maxWaitMs === 0) {
        giveUp();
        return;
      }
      waiter.timeout = setTimeout(giveUp, maxWaitMs);
      waiter.timeout.unref?.();
    });

  const pause = (seconds: number): void => {
    pausedUntil = Math.max(pausedUntil, now() + seconds * 1000);
  };

  return { acquire, pause };
}
