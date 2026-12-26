import { FALLBACK_TEXT, MAX_TOOL_ROUNDS } from "@/agents/repo-explorer/constants.js";
import { buildFirstMessage, REPO_EXPLORER_RULES } from "@/agents/repo-explorer/prompt.js";
import {
  repoExplorerInputSchema,
  repoExplorerOutputSchema,
  type RepoExplorerInput,
  type RepoExplorerOutput,
} from "@/agents/repo-explorer/schema.js";
import { createFileReader, REPO_EXPLORER_TOOLS } from "@/agents/repo-explorer/tools.js";
import type { AgentTurn, Capability, CapabilityContext } from "@/capabilities/capability.types.js";

function createTurn(input: RepoExplorerInput, { repository }: CapabilityContext): AgentTurn {
  if (!repository) throw new Error("repo-explorer needs the repository");
  const reader = createFileReader(repository);

  return {
    messages: [{ role: "user", content: buildFirstMessage(input, repository) }],
    systemPrompt: () => REPO_EXPLORER_RULES,
    createTextFilter: () => null,
    runTool: reader.run,
    onToolCall: () => {},
    fallbackText: FALLBACK_TEXT,
    extras: () => ({ filesRead: reader.filesRead }),
  };
}

/**
 * Reads a learner's public repository, chooses the files that matter and asks
 * questions about them. It needs GitHub and the model, nothing from the backend.
 */
export const repoExplorerAgent: Capability<RepoExplorerInput, RepoExplorerOutput> = {
  name: "repo-explorer",
  input: repoExplorerInputSchema,
  output: repoExplorerOutputSchema,
  needs: { learner: false, repository: true },
  model: { temperature: 0.4, maxTokens: 3000 },
  agent: { tools: REPO_EXPLORER_TOOLS, maxToolRounds: MAX_TOOL_ROUNDS, createTurn },
};
