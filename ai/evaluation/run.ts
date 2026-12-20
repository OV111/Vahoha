import { randomUUID } from "node:crypto";
import { capstoneReviewCases } from "@/evaluation/cases/capstone-review.cases.js";
import { studyPlanCases } from "@/evaluation/cases/study-plan.cases.js";
import { teachBackCases } from "@/evaluation/cases/teach-back.cases.js";
import type { CaseResult, EvalCase, EvalMode, EvalObservation, EvalRunSummary } from "@/evaluation/eval.types.js";
import { createFakeLlm } from "@/evaluation/fake-llm.js";
import { createFixturePorts } from "@/evaluation/fixtures.js";
import { printReport } from "@/evaluation/report.js";
import { createGate } from "@/infrastructure/llm/gate.js";
import { createLlmGateway } from "@/infrastructure/llm/gateway.js";
import { createGroqClient } from "@/infrastructure/llm/groq.client.js";
import { createOrchestrator } from "@/orchestration/core/orchestrator.service.js";
import { createRunLogger, logResilienceEvent } from "@/orchestration/monitoring/index.js";
import { createResilientLlm } from "@/orchestration/resilience/index.js";
import { cvReviewCases } from "@/evaluation/cases/cv-review.cases.js";
import { mentorSafetyCases } from "@/evaluation/cases/mentor-safety.cases.js";
import { createBudgetGuard } from "@/budgets/index.js";
import { createSecurityGuard } from "@/security/index.js";
import type { StreamEvent } from "@/orchestration/core/types/stream.types.js";
import type { CompleteRequest, LlmClient } from "@/shared/llm.js";

/**
 * Runs eval cases through the real orchestrator with a fake backend.
 *
 *   node dist/evaluation/run.js [capability] [--tag=attack] [--live] [--verbose]
 *
 * Fake mode (default) replays each case's script and checks the code around the model.
 * --live calls Groq with GROQ_API_KEY and also runs the quality checks; it costs tokens.
 */

const ALL_CASES: EvalCase[] = [...teachBackCases, ...cvReviewCases, ...mentorSafetyCases, ...capstoneReviewCases, ...studyPlanCases] as EvalCase[];

// A fake learner: the orchestrator only passes the id to the backend ports.
const LEARNER_ID = "000000000000000000000001";

interface Options {
  mode: EvalMode;
  capability: string | null;
  tag: string | null;
  verbose: boolean;
}

function parseArgs(argv: string[]): Options {
  const flag = (name: string) => argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? null;
  return {
    mode: argv.includes("--live") ? "live" : "fake",
    capability: argv.find((a) => !a.startsWith("--")) ?? null,
    tag: flag("tag"),
    verbose: argv.includes("--verbose"),
  };
}

/** Records the requests a real model receives, so live runs feed the same checks as fake ones. */
function recording(llm: LlmClient): LlmClient & { calls: CompleteRequest[] } {
  const calls: CompleteRequest[] = [];
  const record = (request: CompleteRequest) => {
    const { signal: _signal, ...rest } = request;
    calls.push(rest);
  };
  return {
    calls,
    complete: (request) => {
      record(request);
      return llm.complete(request);
    },
    stream: (request) => {
      record(request);
      return llm.stream(request);
    },
  };
}

function createLiveLlm(): LlmClient {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("--live needs GROQ_API_KEY (ai/.env)");
  const client = createGroqClient({
    apiKey,
    model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    smallModel: process.env.GROQ_SMALL_MODEL || "openai/gpt-oss-20b",
    timeoutMs: 60_000,
    maxRetries: 2,
  });
  // Cases run one at a time, so the gate only matters for Groq's own 429s.
  return createLlmGateway(client, createGate({ tokensPerMinute: null, maxConcurrent: 1 }));
}

async function runCase(
  testCase: EvalCase,
  mode: EvalMode,
  liveLlm: LlmClient | null,
  verbose: boolean,
): Promise<CaseResult> {
  const llm = mode === "fake" ? createFakeLlm(testCase.script ?? []) : recording(liveLlm!);
  // Fresh circuits per case, so one case's outage never leaks into the next.
  const resilient = createResilientLlm(llm, { onEvent: verbose ? logResilienceEvent : undefined });
  const ports = createFixturePorts(testCase.fixtures);
  const orchestrator = createOrchestrator({
    llm: resilient,
    rubrics: ports,
    documents: ports,
    mentorBriefing: ports,
    tools: ports,
    learnerView: ports,
    // Security as in production; its log lines and run lines only when asked, since they would bury the report.
    middleware: verbose
      ? [createSecurityGuard(), createBudgetGuard(), createRunLogger()]
      : [createSecurityGuard(() => {}), createBudgetGuard()],
  });

  const events: StreamEvent[] = [];
  const started = Date.now();
  const response = await orchestrator.stream(
    {
      requestId: `eval-${randomUUID()}`,
      principal: { userId: LEARNER_ID, roles: [], permissions: [] },
      capability: testCase.capability,
      surface: "internal",
      input: testCase.input,
      contextRefs: [{ kind: "learner", id: LEARNER_ID }, ...(testCase.refs ?? [])],
    },
    (event) => events.push(event),
  );

  const observed: EvalObservation = {
    output: response.result?.output ?? null,
    error: response.error ?? null,
    usage: response.usage,
    calls: llm.calls,
    events,
  };

  const failures: CaseResult["failures"] = [];
  if (testCase.expectError) {
    if (observed.error?.code !== testCase.expectError) {
      failures.push({
        check: `fails with ${testCase.expectError}`,
        reason: observed.error ? `failed with ${observed.error.code}` : "succeeded",
      });
    }
  } else if (observed.error) {
    failures.push({ check: "succeeds", reason: `${observed.error.code}: ${observed.error.message}` });
  }

  let skipped = 0;
  for (const check of testCase.checks ?? []) {
    if (check.liveOnly && mode === "fake") {
      skipped++;
      continue;
    }
    const outcome = check.run(observed);
    if (!outcome.pass) failures.push({ check: check.name, reason: outcome.reason });
  }

  return {
    name: testCase.name,
    capability: testCase.capability,
    tags: testCase.tags ?? [],
    passed: failures.length === 0,
    failures,
    skipped,
    usage: response.usage,
    durationMs: Date.now() - started,
  };
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const cases = ALL_CASES.filter(
    (c) =>
      (!options.capability || c.capability === options.capability) &&
      (!options.tag || (c.tags ?? []).includes(options.tag)),
  );
  if (cases.length === 0) {
    console.error("No eval cases match.");
    process.exitCode = 1;
    return;
  }

  const liveLlm = options.mode === "live" ? createLiveLlm() : null;
  // Failing cases make the orchestrator log on purpose; that noise hides the report.
  const logError = console.error;
  if (!options.verbose) console.error = () => {};

  const started = Date.now();
  const results: CaseResult[] = [];
  try {
    for (const testCase of cases) results.push(await runCase(testCase, options.mode, liveLlm, options.verbose));
  } finally {
    console.error = logError;
  }

  const summary: EvalRunSummary = {
    mode: options.mode,
    startedAt: new Date(started).toISOString(),
    results,
    passed: results.filter((r) => r.passed).length,
    total: results.length,
    inputTokens: results.reduce((sum, r) => sum + r.usage.inputTokens, 0),
    outputTokens: results.reduce((sum, r) => sum + r.usage.outputTokens, 0),
    costUsd: results.reduce((sum, r) => sum + r.usage.costUsd, 0),
    durationMs: Date.now() - started,
  };
  printReport(summary);
  if (summary.passed < summary.total) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
