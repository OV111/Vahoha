import type { CaseResult, EvalRunSummary } from "@/evaluation/eval.types.js";

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code: number) => (text: string) => (color ? `\x1b[${code}m${text}\x1b[0m` : text);
const green = paint(32);
const red = paint(31);
const dim = paint(2);
const bold = paint(1);

const WIDTH = 64;

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const tokens = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
const pad = (text: string, width: number) => (text.length >= width ? `${text.slice(0, width - 1)}…` : text.padEnd(width));

const caseLine = (result: CaseResult, mode: EvalRunSummary["mode"]) => {
  const mark = result.passed ? green("✓") : red("✗");
  // Fake-mode tokens are estimates of scripted text, so they say nothing; only live runs show them.
  const cost = mode === "live" ? `${tokens(result.usage.inputTokens + result.usage.outputTokens)} tok` : "";
  const lines = [`  ${mark} ${pad(result.name, WIDTH - 20)} ${dim(seconds(result.durationMs).padStart(6))} ${dim(cost.padStart(9))}`];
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
      `${bold(pad(label, WIDTH - score.length))}${passed === results.length ? green(score) : red(score)}`,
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
  console.log(dim("─".repeat(WIDTH)));
  console.log(summary.passed === summary.total ? green(totals.join("   ")) : red(totals.join("   ")));
}
