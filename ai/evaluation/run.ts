import { ALL_CASES } from "@/evaluation/cases/index.js";
import { parseArgs } from "@/evaluation/helpers/index.js";
import { printReport } from "@/evaluation/report/index.js";
import { runSuite, selectCases } from "@/evaluation/services/index.js";

/**
 * Runs eval cases through the real orchestrator with a fake backend.
 *
 *   node dist/evaluation/run.js [capability] [--tag=attack] [--live] [--verbose]
 *
 * Fake mode (default) replays each case's script and checks the code around the model.
 * --live calls Groq with GROQ_API_KEY and also runs the quality checks; it costs tokens.
 */

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const cases = selectCases(ALL_CASES, options);
  if (cases.length === 0) {
    console.error("No eval cases match.");
    process.exitCode = 1;
    return;
  }

  const summary = await runSuite(cases, options);
  printReport(summary);
  if (summary.passed < summary.total) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
