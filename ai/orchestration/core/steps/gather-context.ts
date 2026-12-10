import type { CapabilityContext, CapabilityNeeds } from "@/capabilities/capability.types.js";
import { buildLearnerContext, toLearnerContextPrompt } from "@/context/index.js";
import type { OrchestratorDeps } from "@/orchestration/core/deps.js";
import type { OrchestrationRequest } from "@/orchestration/core/types/request.types.js";

const layerIdOf = (request: OrchestrationRequest): string | null =>
  request.contextRefs.find((ref) => ref.kind === "layer")?.id ?? null;

/**
 * Turns a capability's `needs` into rendered prompt blocks.
 * Missing context degrades the answer; it never fails the run.
 */
export async function gatherContext(
  needs: CapabilityNeeds,
  request: OrchestrationRequest,
  deps: OrchestratorDeps,
): Promise<CapabilityContext> {
  const context: CapabilityContext = { learner: null };

  if (needs.learner) {
    try {
      const snapshot = await buildLearnerContext(deps.learnerContext, {
        learnerId: request.principal.userId,
        layerId: layerIdOf(request),
      });
      context.learner = toLearnerContextPrompt(snapshot);
    } catch (error) {
      console.error(`orchestration ${request.requestId}: learner context failed`, error);
    }
  }

  return context;
}
