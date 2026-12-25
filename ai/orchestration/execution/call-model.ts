import {
  LlmBusyError,
  LlmError,
  LlmUnavailableError,
  type CompleteResponse,
  type LlmMessage,
  type LlmToolCall,
  type LlmUsage,
  type ModelTier,
} from "@/shared/llm.js";
import type { ModelRequest } from "@/orchestration/core/middleware/middleware.types.js";
import { runHooks } from "@/orchestration/core/middleware/run-hooks.js";
import { abortFailure, OrchestrationFailure } from "@/orchestration/core/errors.js";
import type { OrchestratorDeps } from "@/orchestration/core/deps.js";
import type { OrchestrationContext } from "@/orchestration/core/types/execution.types.js";
import { costOf } from "@/shared/pricing.js";

const CHARS_PER_TOKEN = 3.5;
const DEFAULT_RETRY_AFTER_SEC = 5;

async function startRound(deps: OrchestratorDeps, run: OrchestrationContext, request: ModelRequest, signal: AbortSignal) {
  if (run.usage.iterations >= run.budget.maxIterations) {
    throw new OrchestrationFailure("internal", "Too many model rounds for one request");
  }
  if (signal.aborted) throw abortFailure(signal);
  await runHooks(deps.middleware ?? [], "beforeModel", run, request);
  run.usage.iterations += 1;
}

// A round that reports no usage (a stream cut short) is estimated, so totals never silently under-count.
// Priced by the tier that answered, which a fallback can change.
function addUsage(run: OrchestrationContext, request: ModelRequest, response: CompleteResponse) {
  const usage = response.usage;
  let input: number;
  let output: number;
  if (usage && (usage.promptTokens != null || usage.totalTokens != null)) {
    input = usage.promptTokens ?? 0;
    output = usage.completionTokens ?? Math.max(0, (usage.totalTokens ?? 0) - input);
  } else {
    const toolText = (response.toolCalls ?? []).reduce((n, call) => n + call.function.name.length + call.function.arguments.length, 0);
    input = Math.ceil(JSON.stringify(request.messages).length / CHARS_PER_TOKEN);
    output = Math.ceil((response.text.length + toolText) / CHARS_PER_TOKEN);
    run.usage.estimated = true;
  }
  run.usage.inputTokens += input;
  run.usage.outputTokens += output;
  run.usage.costUsd += costOf(response.tier ?? request.tier ?? "default", input, output);
}

function modelFailure(run: OrchestrationContext, signal: AbortSignal, error: unknown): OrchestrationFailure {
  if (signal.aborted) return abortFailure(signal);
  if (error instanceof LlmBusyError) {
    return new OrchestrationFailure("busy", "The AI is busy right now", true, { retryAfterSec: error.retryAfterSec });
  }
  // The provider's own rate limit: the learner should wait, exactly as when our gate is full.
  if (error instanceof LlmError && error.status === 429) {
    const retryAfterSec = Math.ceil(error.retryAfterSec ?? DEFAULT_RETRY_AFTER_SEC);
    console.warn(`orchestration ${run.request.requestId}: provider rate limit, retry after ${retryAfterSec}s`);
    return new OrchestrationFailure("busy", "The AI is busy right now", true, { retryAfterSec });
  }
  // Already logged once, when the circuit opened.
  if (error instanceof LlmUnavailableError) {
    return new OrchestrationFailure("llm_failed", "The AI is unavailable right now", true, {
      retryAfterSec: error.retryAfterSec,
    });
  }
  console.error(`orchestration ${run.request.requestId}: model call failed`, error);
  return new OrchestrationFailure("llm_failed", "The AI is unavailable right now", true);
}

/** One model round. Adds its usage to the run and enforces the run's limits. */
export async function callModel(
  deps: OrchestratorDeps,
  run: OrchestrationContext,
  request: ModelRequest,
  signal: AbortSignal,
): Promise<CompleteResponse> {
  await startRound(deps, run, request, signal);

  let response: CompleteResponse;
  try {
    response = await deps.llm.complete({ ...request, signal });
  } catch (error) {
    throw modelFailure(run, signal, error);
  }

  addUsage(run, request, response);
  await runHooks(deps.middleware ?? [], "afterModel", run, response);
  return response;
}

/** One streamed model round. Text goes to `onText` as it arrives; tool calls are assembled whole. */
export async function streamModel(
  deps: OrchestratorDeps,
  run: OrchestrationContext,
  request: ModelRequest,
  signal: AbortSignal,
  onText: (text: string) => void,
): Promise<CompleteResponse> {
  await startRound(deps, run, request, signal);

  let text = "";
  let usage: LlmUsage | undefined;
  let tier: ModelTier | undefined;
  const calls = new Map<number, { id: string; name: string; arguments: string }>();

  try {
    for await (const chunk of deps.llm.stream({ ...request, signal })) {
      if (chunk.usage) usage = chunk.usage;
      if (chunk.tier) tier = chunk.tier;
      if (chunk.text) {
        text += chunk.text;
        onText(chunk.text);
      }
      for (const delta of chunk.toolCalls ?? []) {
        const call = calls.get(delta.index) ?? { id: "", name: "", arguments: "" };
        if (delta.id) call.id = delta.id;
        if (delta.name) call.name = delta.name;
        if (delta.arguments) call.arguments += delta.arguments;
        calls.set(delta.index, call);
      }
    }
  } catch (error) {
    throw modelFailure(run, signal, error);
  }
  if (signal.aborted) throw abortFailure(signal);

  const toolCalls: LlmToolCall[] = [...calls.values()].map((call) => ({
    id: call.id,
    type: "function",
    function: { name: call.name, arguments: call.arguments },
  }));
  const response: CompleteResponse = { text, toolCalls, usage, tier };

  addUsage(run, request, response);
  await runHooks(deps.middleware ?? [], "afterModel", run, response);
  return response;
}
