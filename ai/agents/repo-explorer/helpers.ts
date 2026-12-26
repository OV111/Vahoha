import { MAX_FILES_LISTED } from "@/agents/repo-explorer/constants.js";
import type { RepositoryFile } from "@/shared/types/index.js";

const depthOf = (path: string): number => path.split("/").length;

/** One path per line. In a big repository the files nearest the root are kept: they show its shape. */
export function listFiles(files: RepositoryFile[]): string {
  const kept = [...files].sort((a, b) => depthOf(a.path) - depthOf(b.path)).slice(0, MAX_FILES_LISTED);
  const lines = kept.map((file) => file.path).sort();
  const hidden = files.length - kept.length;
  return hidden ? `${lines.join("\n")}\n(${hidden} deeper files not listed)` : lines.join("\n");
}
