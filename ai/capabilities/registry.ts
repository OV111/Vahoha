import type { AnyCapability } from "@/capabilities/capability.types.js";
import { cvReviewCapability } from "@/capabilities/cv-review/index.js";
import { mentorCapability } from "@/capabilities/mentor/index.js";
import { mentorSummaryCapability } from "@/capabilities/mentor-summary/index.js";
import { mentorTitleCapability } from "@/capabilities/mentor-title/index.js";
import { teachBackCapability } from "@/capabilities/teach-back/index.js";

const capabilities = new Map<string, AnyCapability>(
  [mentorCapability, mentorTitleCapability, mentorSummaryCapability, cvReviewCapability, teachBackCapability].map((capability) => [
    capability.name,
    capability,
  ]),
);

export const getCapability = (name: string): AnyCapability | null => capabilities.get(name) ?? null;
