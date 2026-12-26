import type { AnyCapability } from "@/capabilities/capability.types.js";
import type { OrchestratorDeps } from "@/orchestration/core/deps.js";
import { OrchestrationFailure } from "@/orchestration/core/errors.js";
import type { ModelRequest, OrchestrationContext } from "@/orchestration/core/types/index.js";
import { callModel } from "@/orchestration/execution/call-model.js";
import { finalizeOutput, repairInstruction } from "@/orchestration/validation/finalize-output.js";
import type { LlmMessage } from "@/shared/types/index.js";

/** Single answer: one model round, plus one repair round if the output is rejected. */
export async function completeOnce(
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
