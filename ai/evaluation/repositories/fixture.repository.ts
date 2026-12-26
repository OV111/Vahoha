import type { EvalFixtures, FixturePorts } from "@/evaluation/types/index.js";
import { RepositoryError } from "@/shared/errors.js";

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
    openRepository: async (url) => {
      const repository = fixtures.repositories?.[url] ?? "not_found";
      if (typeof repository === "string") throw new RepositoryError(repository, `fixture: repository ${repository}`);
      return {
        fullName: new URL(url).pathname.slice(1),
        files: Object.entries(repository).map(([path, text]) => ({ path, bytes: text.length })),
        readFile: async (path) => repository[path] ?? missing("file", path),
      };
    },
    // An unscripted tool answers like a failed backend tool, so the model's recovery shows.
    run: async (_ctx, name) =>
      fixtures.toolResults?.[name] ?? { result: { error: `${name} is not available` }, display: null },
  };
}
