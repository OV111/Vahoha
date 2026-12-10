import { randomUUID } from "node:crypto";
import { getCapability } from "@/capabilities/registry.js";
import type { OrchestratorDeps } from "@/orchestration/core/deps.js";
import { OrchestrationFailure, toOrchestrationError } from "@/orchestration/core/errors.js";
import { createExecutionContext } from "@/orchestration/core/execution-context.js";
import { runErrorHooks, runHooks } from "@/orchestration/core/middleware/run-hooks.js";
import { callModel } from "@/orchestration/core/steps/call-model.js";
import { finalizeOutput, repairInstruction } from "@/orchestration/core/steps/finalize-output.js";
import { gatherContext } from "@/orchestration/core/steps/gather-context.js";
import type { Budget } from "@/orchestration/core/types/budget.types.js";
import type { OrchestrationContext } from "@/orchestration/core/types/execution.types.js";
import type { OrchestrationRequest } from "@/orchestration/core/types/request.types.js";
import type { OrchestrationResponse } from "@/orchestration/core/types/result.types.js";
import type { LlmMessage } from "@/shared/llm.js";

const DEFAULT_BUDGET: Budget = {
  maxInputTokens: 8000,
  maxOutputTokens: 2048,
  maxCostUsd: 0.1,
  maxDurationMs: 30_000,
  maxIterations: 2,
};

export interface Orchestrator {
  run(request: OrchestrationRequest): Promise<OrchestrationResponse>;
}

/**
 * Runs one request through its capability:
 * route → validate input → gather context → build prompt → model → finalize (one repair).
 * Guardrails, budgets and observability plug in as middleware (deps.middleware):
 * beforeRun → beforeModel/afterModel per model round → afterRun, onError on failure.
 */
async function execute(run: OrchestrationContext, deps: OrchestratorDeps, signal: AbortSignal) {
  const { request } = run;

  const capability = getCapability(request.surface);
  if (!capability) {
    throw new OrchestrationFailure("no_capability", `No AI capability serves "${request.surface}"`);
  }

  const input = capability.input.safeParse(request.input);
  if (!input.success) {
    throw new OrchestrationFailure("invalid_input", "Invalid input", false, {
      issues: input.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    });
  }

  await runHooks(deps.middleware ?? [], "beforeRun", run, capability);

  run.status = "understanding";
  const context = await gatherContext(capability.needs, request, deps);

  run.status = "executing";
  const messages: LlmMessage[] = capability.buildMessages(input.data, context);
  // The model comes from config, never from the caller: request.options.model is ignored.
  const modelRequest = {
    temperature: capability.model.temperature,
    maxTokens: Math.min(capability.model.maxTokens, run.budget.maxOutputTokens),
  };

  let response = await callModel(deps, run, { ...modelRequest, messages }, signal);

  run.status = "validating";
  let result = finalizeOutput(capability, response, input.data);

  if (!result.ok && run.usage.iterations < run.budget.maxIterations) {
    run.status = "executing";
    const repairMessages: LlmMessage[] = [
      ...messages,
      { role: "assistant", content: response.text },
      { role: "user", content: repairInstruction(result.reason) },
    ];
    response = await callModel(deps, run, { ...modelRequest, messages: repairMessages }, signal);
    run.status = "validating";
    result = finalizeOutput(capability, response, input.data);
  }

  if (!result.ok) {
    console.error(`orchestration ${request.requestId}: invalid output: ${result.reason}`);
    throw new OrchestrationFailure("invalid_output", "The AI could not produce a valid answer", true);
  }

  await runHooks(deps.middleware ?? [], "afterRun", run, result.output);
  return result.output;
}

export function createOrchestrator(deps: OrchestratorDeps): Orchestrator {
  return {
    async run(request) {
      const startedMs = Date.now();
      const run = createExecutionContext({
        runId: randomUUID(),
        traceId: randomUUID(),
        request,
        budget: { ...DEFAULT_BUDGET, ...request.options?.budget },
      });
      const signal = AbortSignal.timeout(run.budget.maxDurationMs);

      const finish = (): OrchestrationResponse => {
        run.usage.durationMs = Date.now() - startedMs;
        return {
          requestId: request.requestId,
          runId: run.runId,
          traceId: run.traceId,
          status: run.status,
          usage: run.usage,
          createdAt: run.startedAt,
          finishedAt: new Date().toISOString(),
        };
      };

      try {
        const output = await execute(run, deps, signal);
        run.status = "completed";
        return {
          ...finish(),
          result: {
            output,
            evidence: [],
            usage: run.usage,
            validation: { valid: true, errors: [] },
          },
        };
      } catch (error) {
        if (!(error instanceof OrchestrationFailure)) {
          console.error(`orchestration ${request.requestId}: unexpected failure`, error);
        }
        run.status = "failed";
        const failure = toOrchestrationError(error);
        await runErrorHooks(deps.middleware ?? [], run, failure);
        return { ...finish(), error: failure };
      }
    },
  };
}
