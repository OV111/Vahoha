import {
  MAX_FILE_BYTES,
  SKIP_DIRS,
  SKIP_FILES,
  TEXT_BASENAMES,
  TEXT_EXTENSIONS,
} from "@/infrastructure/github/constants.js";
import type { RepositoryFile } from "@/shared/types/index.js";

// Must match REPO_URL in backend/modules/capstone/lib/githubUrl.js.
const REPO_URL =
  /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?\/?$/i;

/**
 * The learner's URL is never fetched: only owner and repo are taken from it, and our
 * own GitHub URLs are built from those. That is what stops a request to another host.
 */
export function parseRepoUrl(url: string): { owner: string; repo: string } | null {
  const match = url.trim().match(REPO_URL);
  if (!match || match[2] === "." || match[2] === "..") return null;
  return { owner: match[1], repo: match[2] };
}

export const encodePath = (path: string): string => path.split("/").map(encodeURIComponent).join("/");

/** Source and config files a person wrote, without lockfiles, builds and secrets. */
export function isReadable({ path, bytes }: RepositoryFile): boolean {
  // A path is shown to the model on one line, so a control character could fake another line.
  if (bytes > MAX_FILE_BYTES || /\p{Cc}/u.test(path)) return false;
  const parts = path.split("/");
  const name = (parts.pop() ?? "").toLowerCase();
  if (parts.some((dir) => SKIP_DIRS.has(dir))) return false;
  if (SKIP_FILES.has(name) || name.includes(".min.")) return false;
  if (TEXT_BASENAMES.has(name)) return true;
  const dot = name.lastIndexOf(".");
  return dot > 0 && TEXT_EXTENSIONS.has(name.slice(dot + 1));
}
