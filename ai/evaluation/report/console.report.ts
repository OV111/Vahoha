import { REPORT_WIDTH } from "@/evaluation/constants/index.js";
import { bold, dim, green, pad, red, seconds, tokens } from "@/evaluation/helpers/index.js";
import type { CaseResult, EvalRunSummary } from "@/evaluation/types/index.js";

const caseLine = (result: CaseResult, mode: EvalRunSummary["mode"]) => {
  const mark = result.passed ? green("✓") : red("✗");
  // Fake-mode tokens are estimates of scripted text, so they say nothing; only live runs show them.
  const cost = mode === "live" ? `${tokens(result.usage.inputTokens + result.usage.outputTokens)} tok` : "";
  const lines = [`  ${mark} ${pad(result.name, REPORT_WIDTH - 20)} ${dim(seconds(result.durationMs).padStart(6))} ${dim(cost.padStart(9))}`];
  for (const failure of result.failures) lines.push(red(`      ${failure.check}: ${failure.reason}`));
  return lines.join("\n");
};

/** Prints the run grouped by capability, failures first in each group, then the totals. */
export function printReport(summary: EvalRunSummary): void {
  const byCapability = new Map<string, CaseResult[]>();
  for (const result of summary.results) {
    byCapability.set(result.capability, [...(byCapability.get(result.capability) ?? []), result]);
  }

  console.log();
  for (const [capability, results] of byCapability) {
    const passed = results.filter((r) => r.passed).length;
    const score = `${passed}/${results.length} passed`;
    const label = `${capability}  (${summary.mode} model)`;
    console.log(
      `${bold(pad(label, REPORT_WIDTH - score.length))}${passed === results.length ? green(score) : red(score)}`,
    );
    const ordered = [...results].sort((a, b) => Number(a.passed) - Number(b.passed));
    for (const result of ordered) console.log(caseLine(result, summary.mode));
    console.log();
  }

  const skipped = summary.results.reduce((sum, r) => sum + r.skipped, 0);
  const totals = [
    `total ${summary.passed}/${summary.total}`,
    seconds(summary.durationMs),
    ...(summary.mode === "live"
      ? [`${tokens(summary.inputTokens + summary.outputTokens)} tokens`, `~$${summary.costUsd.toFixed(4)}`]
      : []),
    ...(skipped ? [dim(`${skipped} quality checks skipped (fake model)`)] : []),
  ];
  console.log(dim("─".repeat(REPORT_WIDTH)));
  console.log(summary.passed === summary.total ? green(totals.join("   ")) : red(totals.join("   ")));
}
