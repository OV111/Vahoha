import { z } from "zod";
import { TRACKS } from "#shared/roadmapPaths.js";

const TRACK_IDS = new Set(Object.values(TRACKS).flatMap((tracks) => tracks.map((t) => t.id)));

/** Known tracks only, so the saved list can never grow past the catalog. */
export const startedPathSchema = z.object({
  trackId: z.string().refine((id) => TRACK_IDS.has(id), "Unknown path"),
});
