import type { EvalFixtures } from "@/evaluation/eval.types.js";
import type { DocumentPort, LearnerViewPort, MentorBriefingPort, RubricPort, ToolPort } from "@/shared/ports.js";

export type FixturePorts = MentorBriefingPort & DocumentPort & RubricPort & ToolPort & LearnerViewPort;

/**
 * The backend, answered from a case's own data. A missing entry throws, as an
 * unknown id does on the real backend, so "context_failed" paths can be tested.
 */
export function createFixturePorts(fixtures: EvalFixtures = {}): FixturePorts {
  const missing = (what: string, id: string): never => {
    throw new Error(`fixture: no ${what} "${id}"`);
  };

  return {
    getMentorBriefing: async ({ turnId }) => fixtures.briefings?.[turnId] ?? missing("briefing", turnId),
    getCvText: async ({ cvUrl }) => fixtures.cvTexts?.[cvUrl] ?? missing("CV", cvUrl),
    getRubric: async ({ rubricId }) => fixtures.rubrics?.[rubricId] ?? missing("rubric", rubricId),
    getLearnerView: async ({ scope }) => fixtures.learnerViews?.[scope] ?? missing("learner view", scope),
    // An unscripted tool answers like a failed backend tool, so the model's recovery shows.
    run: async (_ctx, name) =>
      fixtures.toolResults?.[name] ?? { result: { error: `${name} is not available` }, display: null },
  };
}
