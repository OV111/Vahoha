import { z } from "zod";
import {
  HISTORY_MAX_TURNS,
  MESSAGE_MAX_CHARS,
  mentorTurnSchema,
} from "@/capabilities/mentor/schema.js";

// No learnerId here on purpose: the learner comes from the signed headers (service-auth).
export const mentorRequestSchema = z
  .object({
    sessionId: z.string().trim().min(1).optional(),
    layerId: z.string().trim().min(1).optional(),
    message: z.string().trim().min(1).max(MESSAGE_MAX_CHARS),
    history: z.array(mentorTurnSchema).max(HISTORY_MAX_TURNS).optional(),
  })
  .strict();

export type MentorRequest = z.infer<typeof mentorRequestSchema>;
