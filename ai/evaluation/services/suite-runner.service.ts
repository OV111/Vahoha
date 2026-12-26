import { createLiveLlm } from "@/evaluation/llm/index.js";
import { runCase } from "@/evaluation/services/case-runner.service.js";
import type { CaseResult, EvalCase, EvalOptions, EvalRunSummary } from "@/evaluation/types/index.js";

export const selectCases = (cases: readonly EvalCase[], { capability, tag }: EvalOptions): EvalCase[] =>
  cases.filter((c) => (!capability || c.capability === capability) && (!tag || (c.tags ?? []).includes(tag)));

const sumUsage = (results: CaseResult[], key: "inputTokens" | "outputTokens" | "costUsd"): number =>
  results.reduce((sum, r) => sum + r.usage[key], 0);

/** Runs the cases one at a time and adds up the results. */
export async function runSuite(cases: readonly EvalCase[], { mode, verbose }: EvalOptions): Promise<EvalRunSummary> {
  const liveLlm = mode === "live" ? createLiveLlm() : null;
  // Failing cases make the orchestrator log on purpose; that noise hides the report.
  const logError = console.error;
  if (!verbose) console.error = () => {};

  const started = Date.now();
  const results: CaseResult[] = [];
  try {
    for (const testCase of cases) results.push(await runCase(testCase, { liveLlm, verbose }));
  } finally {
    console.error = logError;
  }

  return {
    mode,
    startedAt: new Date(started).toISOString(),
    results,
    passed: results.filter((r) => r.passed).length,
    total: results.length,
    inputTokens: sumUsage(results, "inputTokens"),
    outputTokens: sumUsage(results, "outputTokens"),
    costUsd: sumUsage(results, "costUsd"),
    durationMs: Date.now() - started,
  };
}
