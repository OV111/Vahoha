import { routeModel } from "@/orchestration/routing/index.js";
import { randomUUID } from "node:crypto";
import type { AnyCapability } from "@/capabilities/capability.types.js";
import { getCapability } from "@/orchestration/registry/capability-registry.js";
import type { OrchestratorDeps } from "@/orchestration/core/deps.js";
import { OrchestrationFailure, toOrchestrationError } from "@/orchestration/core/errors.js";
import { createExecutionContext } from "@/orchestration/state/execution-context.js";
import { runErrorHooks, runHooks } from "@/orchestration/core/middleware/run-hooks.js";
import { runAgent } from "@/orchestration/execution/agent-loop.js";
import { callModel } from "@/orchestration/execution/call-model.js";
import { finalizeOutput, repairInstruction } from "@/orchestration/validation/finalize-output.js";
import { gatherContext } from "@/orchestration/understanding/gather-context.js";
import type { Budget } from "@/orchestration/core/types/budget.types.js";
import type { OrchestrationContext } from "@/orchestration/core/types/execution.types.js";
import type { OrchestrationRequest } from "@/orchestration/core/types/request.types.js";
import type { OrchestrationResponse } from "@/orchestration/core/types/result.types.js";
import type { StreamSink } from "@/orchestration/core/types/stream.types.js";
import type { LlmMessage } from "@/shared/llm.js";
import type { ModelRequest } from "@/orchestration/core/middleware/middleware.types.js";

const DEFAULT_BUDGET: Budget = {
  maxInputTokens: 8000,
  maxOutputTokens: 2048,
  maxCostUsd: 0.1,
  // Room for one 20s model call (GROQ_TIMEOUT_MS) plus its retry or fallback.
  maxDurationMs: 45_000,
  maxIterations: 2,
};

export interface Orchestrator {
  /** Runs to the end and returns the result. */
  run(request: OrchestrationRequest): Promise<OrchestrationResponse>;
  /** Same run, with progress (text deltas, tool calls) sent to `sink`. `signal` cancels it. */
  stream(request: OrchestrationRequest, sink: StreamSink, signal?: AbortSignal): Promise<OrchestrationResponse>;
}

/** Single answer: one model round, plus one repair round if the output is rejected. */
async function completeOnce(
  deps: OrchestratorDeps,
  run: OrchestrationContext,
  capability: AnyCapability,
  input: unknown,
  messages: LlmMessage[],
  modelRequest: Omit<ModelRequest, "messages">,
  signal: AbortSignal,
): Promise<unknown> {
  let response = await callModel(deps, run, { ...modelRequest, messages }, signal);

  run.status = "validating";
  let result = finalizeOutput(capability, response, input);

  if (!result.ok && run.usage.iterations < run.budget.maxIterations) {
    run.status = "executing";
    const repairMessages: LlmMessage[] = [
      ...messages,
      { role: "assistant", content: response.text },
      { role: "user", content: repairInstruction(result.reason) },
    ];
    response = await callModel(deps, run, { ...modelRequest, messages: repairMessages }, signal);
    run.status = "validating";
    result = finalizeOutput(capability, response, input);
  }

  if (!result.ok) {
    console.error(`orchestration ${run.request.requestId}: invalid output: ${result.reason}`);
    throw new OrchestrationFailure("invalid_output", "The AI could not produce a valid answer", true);
  }
  return result.output;
}

/**
 * Runs one request through its capability:
 * resolve → validate input → gather context → model (single answer, or agent loop) → validate output.
 * Guardrails, budgets and observability plug in as middleware (deps.middleware):
 * beforeRun → beforeModel/afterModel per model round → afterRun, onError on failure.
 */
async function execute(
  run: OrchestrationContext,
  capability: AnyCapability | null,
  deps: OrchestratorDeps,
  signal: AbortSignal,
  sink: StreamSink,
): Promise<unknown> {
  const { request } = run;

  if (!capability) {
    throw new OrchestrationFailure("no_capability", `No AI capability is named "${request.capability}"`);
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
  // The model comes from routing, never from the caller.
  const route = routeModel(capability.name);
  const modelRequest = {
    tier: route.tier,
    priority: capability.model.priority ?? "interactive",
    fallbackTier: route.fallback,
    reasoningEffort: capability.model.reasoningEffort,
    jsonSchema: capability.model.jsonSchema,
    temperature: capability.model.temperature,
    maxTokens: Math.min(capability.model.maxTokens, run.budget.maxOutputTokens),
  };

  let output: unknown;
  if (capability.agent) {
    const candidate = await runAgent(deps, run, capability, input.data, context, modelRequest, signal, sink);
    run.status = "validating";
    const parsed = capability.output.safeParse(candidate);
    if (!parsed.success) {
      console.error(`orchestration ${request.requestId}: invalid agent output`, parsed.error.issues);
      throw new OrchestrationFailure("invalid_output", "The AI could not produce a valid answer", true);
    }
    output = parsed.data;
  } else {
    if (!capability.buildMessages) throw new OrchestrationFailure("internal", `${capability.name} cannot build a prompt`);
    const messages = capability.buildMessages(input.data, context);
    output = await completeOnce(deps, run, capability, input.data, messages, modelRequest, signal);
  }

  await runHooks(deps.middleware ?? [], "afterRun", run, output);
  return output;
}

export function createOrchestrator(deps: OrchestratorDeps): Orchestrator {
  const stream: Orchestrator["stream"] = async (request, sink, callerSignal) => {
    const startedMs = Date.now();
    const capability = getCapability(request.capability);
    const run = createExecutionContext({
      runId: randomUUID(),
      traceId: randomUUID(),
      request,
      budget: { ...DEFAULT_BUDGET, ...capability?.limits, ...request.options?.budget },
    });
    const timeout = AbortSignal.timeout(run.budget.maxDurationMs);
    const signal = callerSignal ? AbortSignal.any([timeout, callerSignal]) : timeout;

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
      const output = await execute(run, capability, deps, signal, sink);
      run.status = "completed";
      return { ...finish(), result: { output, usage: run.usage } };
    } catch (error) {
      if (!(error instanceof OrchestrationFailure)) {
        console.error(`orchestration ${request.requestId}: unexpected failure`, error);
      }
      const failure = toOrchestrationError(error);
      run.status = failure.code === "cancelled" ? "cancelled" : "failed";
      await runErrorHooks(deps.middleware ?? [], run, failure);
      return { ...finish(), error: failure };
    }
  };

  return {
    stream,
    run: (request) => stream(request, () => {}),
  };
}
