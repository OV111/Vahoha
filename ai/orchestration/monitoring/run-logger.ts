import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import type { OrchestrationContext, OrchestrationError } from "@/orchestration/core/types/execution.types.js";

// A run past this share of a limit is logged as a warning, before it starts failing.
const NEAR_LIMIT = 0.8;

/** One line per run: what ran, how it ended, what it cost. Never the learner's text. */
export interface RunLogLine {
  event: "ai_run";
  runId: string;
  requestId: string;
  capability: string;
  surface: string;
  status: "completed" | "failed" | "cancelled";
  error: string | null;
  rounds: number;
  inputTokens: number;
  outputTokens: number;
  estimated: boolean;
  costUsd: number;
  ms: number;
  warnings: string[];
}

export type RunLogWriter = (line: RunLogLine, level: "info" | "warn") => void;

const writeJson: RunLogWriter = (line, level) => {
  (level === "warn" ? console.warn : console.log)(JSON.stringify(line));
};

/**
 * Logs every run as one JSON line on stdout (Render keeps it; Better Stack can read it).
 * It only observes: a fault here is swallowed, never the learner's answer.
 */
export function createRunLogger(write: RunLogWriter = writeJson): OrchestrationMiddleware {
  const safely = (fn: () => void) => {
    try {
      fn();
    } catch (error) {
      console.error("run logger failed", error);
    }
  };

  const finish = (run: OrchestrationContext, error: OrchestrationError | null) => {
    const ms = Date.now() - Date.parse(run.startedAt);
    const costUsd = run.usage.costUsd;

    const warnings: string[] = [];
    const { budget, usage } = run;
    if (ms >= budget.maxDurationMs * NEAR_LIMIT) warnings.push(`time ${ms}/${budget.maxDurationMs}ms`);
    if (budget.maxIterations > 1 && usage.iterations >= budget.maxIterations) {
      warnings.push(`rounds ${usage.iterations}/${budget.maxIterations}`);
    }
    if (costUsd >= budget.maxCostUsd * NEAR_LIMIT) warnings.push(`cost $${costUsd.toFixed(4)}/$${budget.maxCostUsd}`);

    const status = !error ? "completed" : error.code === "cancelled" ? "cancelled" : "failed";
    const line: RunLogLine = {
      event: "ai_run",
      runId: run.runId,
      requestId: run.request.requestId,
      capability: run.request.capability,
      surface: run.request.surface,
      status,
      error: error?.code ?? null,
      rounds: usage.iterations,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      estimated: usage.estimated ?? false,
      costUsd: Number(costUsd.toFixed(6)),
      ms,
      warnings,
    };
    write(line, warnings.length || status === "failed" ? "warn" : "info");
  };

  return {
    name: "run-logger",
    afterRun: (run: OrchestrationContext) => safely(() => finish(run, null)),
    onError: (run: OrchestrationContext, error: OrchestrationError) => safely(() => finish(run, error)),
  };
}
