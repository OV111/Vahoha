import type { AnyCapability } from "@/capabilities/capability.types.js";
import { capstoneReviewCapability } from "@/capabilities/capstone-review/index.js";
import { cvReviewCapability } from "@/capabilities/cv-review/index.js";
import { mentorCapability } from "@/capabilities/mentor/index.js";
import { mentorSummaryCapability } from "@/capabilities/mentor-summary/index.js";
import { mentorTitleCapability } from "@/capabilities/mentor-title/index.js";
import { studyPlanCapability } from "@/capabilities/study-plan/index.js";
import { teachBackCapability } from "@/capabilities/teach-back/index.js";
import { voiceExamCapability } from "@/capabilities/voice-exam/index.js";

/** Every capability the service offers. Add a new one here and give it a route in api/routes. */
export const CAPABILITIES: AnyCapability[] = [
  capstoneReviewCapability,
  mentorCapability,
  mentorTitleCapability,
  mentorSummaryCapability,
  cvReviewCapability,
  teachBackCapability,
  voiceExamCapability,
  studyPlanCapability,
];
