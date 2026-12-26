import { repoExplorerAgent } from "@/agents/repo-explorer/index.js";
import type { AnyCapability } from "@/capabilities/capability.types.js";

/**
 * Agents that bring their own tools (AgentTurn.runTool). The mentor is an agent too,
 * but its tools run in the backend, so it stays with the capabilities.
 */
export const AGENTS: AnyCapability[] = [repoExplorerAgent];
