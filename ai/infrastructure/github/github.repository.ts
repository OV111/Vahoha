import {
  GITHUB_API,
  GITHUB_API_VERSION,
  GITHUB_RAW,
  GITHUB_TIMEOUT_MS,
  USER_AGENT,
} from "@/infrastructure/github/constants.js";
import { encodePath, isReadable, parseRepoUrl } from "@/infrastructure/github/helpers.js";
import { RepositoryError } from "@/shared/errors.js";
import type { RepositoryPort } from "@/shared/types/index.js";

export interface GithubConfig {
  /** Optional: raises GitHub's limit from 60 to 5000 requests an hour. */
  token: string | null;
}

interface GithubRepo {
  full_name: string;
  private: boolean;
}
interface GithubCommit {
  sha: string;
  commit: { tree: { sha: string } };
}
interface GithubTree {
  tree: { path: string; type: string; size?: number }[];
}

const NOT_FOUND = "This repository doesn't exist or is private. Check the link, or make it public.";

/** Reads public GitHub repositories. Read-only, and it never runs what it reads. */
export function createGithubRepository({ token }: GithubConfig): RepositoryPort {
  const get = async (url: string, headers: Record<string, string>, signal?: AbortSignal): Promise<Response | null> => {
    const timeout = AbortSignal.timeout(GITHUB_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, ...headers },
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
    } catch (error) {
      throw new RepositoryError("unavailable", `GitHub unreachable: ${(error as Error).message}`);
    }
    // 409 is an empty repository.
    if (response.status === 404 || response.status === 409) return null;
    if (!response.ok) throw new RepositoryError("unavailable", `GitHub answered ${response.status}`);
    return response;
  };

  const api = async <T>(path: string): Promise<T> => {
    const response = await get(`${GITHUB_API}${path}`, {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": GITHUB_API_VERSION,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    });
    if (!response) throw new RepositoryError("not_found", NOT_FOUND);
    return (await response.json()) as T;
  };

  return {
    async openRepository(url) {
      const parsed = parseRepoUrl(url);
      if (!parsed) throw new RepositoryError("not_found", "This is not a GitHub repository link.");

      const base = `/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`;
      const repo = await api<GithubRepo>(base);
      // Our token may see private repositories that the learner may not.
      if (repo.private) throw new RepositoryError("not_found", NOT_FOUND);

      const head = await api<GithubCommit>(`${base}/commits/HEAD`);
      const { tree } = await api<GithubTree>(`${base}/git/trees/${encodeURIComponent(head.commit.tree.sha)}?recursive=1`);
      const files = tree
        .filter((entry) => entry.type === "blob")
        .map((entry) => ({ path: entry.path, bytes: entry.size ?? 0 }))
        .filter(isReadable);

      return {
        fullName: repo.full_name,
        files,
        // Pinned to the commit, so every file comes from the same version.
        async readFile(path, signal) {
          const response = await get(`${GITHUB_RAW}/${encodePath(repo.full_name)}/${head.sha}/${encodePath(path)}`, {}, signal);
          const text = response ? await response.text() : null;
          return text === null || text.includes("\0") ? null : text;
        },
      };
    },
  };
}
