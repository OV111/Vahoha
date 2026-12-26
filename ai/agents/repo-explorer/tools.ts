import { MAX_FILE_CHARS, MAX_FILES_READ } from "@/agents/repo-explorer/constants.js";
import type { LlmTool, RepositorySnapshot, ToolRunResult } from "@/shared/types/index.js";

export const REPO_EXPLORER_TOOLS: LlmTool[] = [
  {
    name: "read_file",
    description: "Read one file of the repository. Long files are cut.",
    parameters: {
      type: "object",
      properties: { path: { type: "string", description: "A path exactly as it is in the file list." } },
      required: ["path"],
    },
  },
];

const refuse = (error: string): ToolRunResult => ({ result: { error }, display: { error: "not_read" } });

/** The agent's own tools for one run. They only read, and only files in the list. */
export function createFileReader(repository: RepositorySnapshot) {
  const known = new Set(repository.files.map((file) => file.path));
  // Counted when asked for, not when read: calls of one round run at the same time.
  const asked = new Set<string>();
  const filesRead: string[] = [];

  return {
    filesRead,
    async run(name: string, args: Record<string, unknown>, signal: AbortSignal): Promise<ToolRunResult> {
      if (name !== "read_file") return refuse("There is no such tool.");
      const path = typeof args.path === "string" ? args.path : "";
      if (!known.has(path)) return refuse("No such file in the list.");
      if (asked.has(path)) return refuse("You already asked for this file.");
      if (asked.size >= MAX_FILES_READ) return refuse("You have read enough files. Write your answer now.");
      asked.add(path);

      const text = await repository.readFile(path, signal);
      if (text === null) return refuse("This file could not be read as text.");
      filesRead.push(path);
      const cut = text.length > MAX_FILE_CHARS;
      return {
        result: { path, content: cut ? text.slice(0, MAX_FILE_CHARS) : text, ...(cut ? { cut: true } : {}) },
        display: { path },
      };
    },
  };
}
