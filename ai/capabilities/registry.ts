import type { AnyCapability } from "@/capabilities/capability.types.js";
import { mentorCapability } from "@/capabilities/mentor/index.js";
import type { RequestSurface } from "@/orchestration/core/types/request.types.js";

const capabilities: Partial<Record<RequestSurface, AnyCapability>> = {
  mentor: mentorCapability,
};

/** The capability that serves a surface, or null when that surface has none yet. */
export const getCapability = (surface: RequestSurface): AnyCapability | null =>
  capabilities[surface] ?? null;
