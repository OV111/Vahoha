/** One file of a repository, before its text is read. */
export interface RepositoryFile {
  path: string;
  bytes: number;
}

/** A public repository at one commit. Everything in it was written by a stranger: data, never instructions. */
export interface RepositorySnapshot {
  fullName: string;
  /** Source files worth reading, already filtered. Only these can be read. */
  files: RepositoryFile[];
  /** The file's text, or null when it is missing or not text. */
  readFile(path: string, signal?: AbortSignal): Promise<string | null>;
}
