import { randomUUID } from "node:crypto";
import { createBudgetGuard } from "@/budgets/index.js";
import { LEARNER_ID } from "@/evaluation/constants/index.js";
import { createFakeLlm, createRecordingLlm } from "@/evaluation/llm/index.js";
import { createFixturePorts } from "@/evaluation/repositories/index.js";
import type { CaseResult, EvalCase, EvalObservation, RunCaseOptions } from "@/evaluation/types/index.js";
import { createOrchestrator } from "@/orchestration/core/orchestrator.service.js";
import type { StreamEvent } from "@/orchestration/core/types/index.js";
import { createRunLogger, logResilienceEvent } from "@/orchestration/monitoring/index.js";
import { createResilientLlm } from "@/orchestration/resilience/index.js";
import { createSecurityGuard } from "@/security/index.js";
import type { LlmClient } from "@/shared/types/index.js";

function createCaseOrchestrator(testCase: EvalCase, llm: LlmClient, verbose: boolean) {
  const ports = createFixturePorts(testCase.fixtures);
  return createOrchestrator({
    // Fresh circuits per case, so one case's outage never leaks into the next.
    llm: createResilientLlm(llm, { onEvent: verbose ? logResilienceEvent : undefined }),
    rubrics: ports,
    documents: ports,
    mentorBriefing: ports,
    tools: ports,
    learnerView: ports,
    repositories: ports,
    // Security as in production; its log lines and run lines only when asked, since they would bury the report.
    middleware: verbose
      ? [createSecurityGuard(), createBudgetGuard(), createRunLogger()]
      : [createSecurityGuard(() => {}), createBudgetGuard()],
  });
}

/** Runs the case through the orchestrator and collects what its checks can look at. */
async function observe(testCase: EvalCase, { liveLlm, verbose }: RunCaseOptions): Promise<EvalObservation> {
  const llm = liveLlm ? createRecordingLlm(liveLlm) : createFakeLlm(testCase.script ?? []);
  const orchestrator = createCaseOrchestrator(testCase, llm, verbose);

  const events: StreamEvent[] = [];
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

  return {
    output: response.result?.output ?? null,
    error: response.error ?? null,
    usage: response.usage,
    calls: llm.calls,
    events,
  };
}

/** The run ended the way the case expects: with its error code, or without an error. */
function endingFailures(testCase: EvalCase, { error }: EvalObservation): CaseResult["failures"] {
  if (testCase.expectError) {
    if (error?.code === testCase.expectError) return [];
    return [{ check: `fails with ${testCase.expectError}`, reason: error ? `failed with ${error.code}` : "succeeded" }];
  }
  return error ? [{ check: "succeeds", reason: `${error.code}: ${error.message}` }] : [];
}

export async function runCase(testCase: EvalCase, options: RunCaseOptions): Promise<CaseResult> {
  const started = Date.now();
  const observed = await observe(testCase, options);

  const failures = endingFailures(testCase, observed);
  let skipped = 0;
  for (const check of testCase.checks ?? []) {
    if (check.liveOnly && !options.liveLlm) {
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
    usage: observed.usage,
    durationMs: Date.now() - started,
  };
}
