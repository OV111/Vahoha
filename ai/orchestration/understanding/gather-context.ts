import type { CapabilityContext, CapabilityNeeds } from "@/capabilities/capability.types.js";
import { renderLearnerView } from "@/context/index.js";
import type { OrchestratorDeps } from "@/orchestration/core/deps.js";
import { OrchestrationFailure } from "@/orchestration/core/errors.js";
import type { ContextRefKind, OrchestrationRequest } from "@/orchestration/core/types/request.types.js";

export const refOf = (request: OrchestrationRequest, kind: ContextRefKind): string | null =>
  request.contextRefs.find((ref) => ref.kind === kind)?.id ?? null;

/**
 * Turns a capability's `needs` into context, all read from the backend.
 * A missing learner view only weakens the answer; the briefing, CV and rubric are
 * the job itself, so without them the run fails.
 */
export async function gatherContext(
  needs: CapabilityNeeds,
  request: OrchestrationRequest,
  deps: OrchestratorDeps,
): Promise<CapabilityContext> {
  const context: CapabilityContext = { learner: null, mentorBriefing: null, cvText: null, rubric: null };

  if (needs.learner && deps.learnerView) {
    try {
      const view = await deps.learnerView.getLearnerView({
        learnerId: request.principal.userId,
        scope: needs.learner,
        topic: refOf(request, "topic"),
      });
      context.learner = renderLearnerView(view);
    } catch (error) {
      console.error(`orchestration ${request.requestId}: learner view failed`, error);
    }
  }

  if (needs.mentorBriefing) {
    const turnId = refOf(request, "turn");
    if (!turnId || !deps.mentorBriefing) {
      throw new OrchestrationFailure("context_failed", "This request has no conversation to load");
    }
    try {
      context.mentorBriefing = await deps.mentorBriefing.getMentorBriefing({
        learnerId: request.principal.userId,
        turnId,
      });
    } catch (error) {
      console.error(`orchestration ${request.requestId}: mentor briefing failed`, error);
      throw new OrchestrationFailure("context_failed", "The conversation could not be loaded", true);
    }
  }

  if (needs.cvText) {
    const cvUrl = refOf(request, "document");
    if (!cvUrl || !deps.documents) throw new OrchestrationFailure("context_failed", "This request names no CV");
    try {
      context.cvText = await deps.documents.getCvText({ learnerId: request.principal.userId, cvUrl });
    } catch (error) {
      console.error(`orchestration ${request.requestId}: CV text failed`, error);
      throw new OrchestrationFailure("context_failed", "The CV could not be read", true);
    }
  }

  if (needs.rubric) {
    const rubricId = refOf(request, "rubric");
    if (!rubricId || !deps.rubrics) throw new OrchestrationFailure("context_failed", "This request names no rubric");
    try {
      context.rubric = await deps.rubrics.getRubric({ learnerId: request.principal.userId, rubricId });
    } catch (error) {
      console.error(`orchestration ${request.requestId}: rubric failed`, error);
      throw new OrchestrationFailure("context_failed", "The rubric could not be loaded", true);
    }
  }

  return context;
}
