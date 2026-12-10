import { z } from "zod";

export const mentorRoleSchema = z.enum(["user", "assistant"]);

export const mentorTurnSchema = z
  .object({
    role: mentorRoleSchema,
    content: z.string().trim().min(1).max(8000),
  })
  .strict();

export const mentorRequestSchema = z
  .object({
    learnerId: z.string().trim().min(1),
    sessionId: z.string().trim().min(1).optional(),
    layerId: z.string().trim().min(1).optional(),
    message: z.string().trim().min(1).max(8000),
    history: z.array(mentorTurnSchema).max(50).optional(),
    model: z.string().trim().min(1).optional(),
  })
  .strict();

export type MentorRole = z.infer<typeof mentorRoleSchema>;
export type MentorTurn = z.infer<typeof mentorTurnSchema>;
export type MentorRequest = z.infer<typeof mentorRequestSchema>;
