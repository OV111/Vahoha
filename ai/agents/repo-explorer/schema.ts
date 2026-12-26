import { z } from "zod";
import { MAX_FOCUS_CHARS } from "@/agents/repo-explorer/constants.js";

/** The repository itself comes as a "repository" ref, so it is opened before the model is called. */
export const repoExplorerInputSchema = z
  .object({
    /** What the learner wants to be asked about, e.g. "authentication". */
    focus: z.string().trim().min(1).max(MAX_FOCUS_CHARS).optional(),
  })
  .strict();

export const repoExplorerOutputSchema = z
  .object({
    reply: z.string().min(1),
    /** The files whose text the model really received, so a question about any other file can be doubted. */
    filesRead: z.array(z.string()),
  })
  .strict();

export type RepoExplorerInput = z.infer<typeof repoExplorerInputSchema>;
export type RepoExplorerOutput = z.infer<typeof repoExplorerOutputSchema>;
