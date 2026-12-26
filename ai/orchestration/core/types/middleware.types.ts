import type { AnyCapability } from "@/capabilities/capability.types.js";
import type { OrchestrationContext, OrchestrationError } from "@/orchestration/core/types/execution.types.js";
import type { CompleteRequest, CompleteResponse } from "@/shared/types/index.js";

export type ModelRequest = Omit<CompleteRequest, "signal">;

/**
 * Cross-cutting rules for every AI run, whatever called it (HTTP, queue, evals).
 * The implementations live in security/, budgets/ and orchestration/monitoring/.
 *
 * Throw an OrchestrationFailure from a before or after hook to stop the run
 * (e.g. "blocked", "budget_exceeded"). onError never stops anything.
 */
export interface OrchestrationMiddleware {
  name: string;
  /** Capability resolved and input valid; nothing sent to the model yet. */
  beforeRun?(run: OrchestrationContext, capability: AnyCapability): Promise<void> | void;
  beforeModel?(run: OrchestrationContext, request: ModelRequest): Promise<void> | void;
  afterModel?(run: OrchestrationContext, response: CompleteResponse): Promise<void> | void;
  /** Output passed the capability's own check; last chance to block it. */
  afterRun?(run: OrchestrationContext, output: unknown): Promise<void> | void;
  onError?(run: OrchestrationContext, error: OrchestrationError): Promise<void> | void;
}
