import { z } from "zod";

export const MESSAGE_MAX_CHARS = 8000;
export const HISTORY_MAX_TURNS = 50;

export const mentorTurnSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(MESSAGE_MAX_CHARS),
  })
  .strict();

export const mentorInputSchema = z
  .object({
    message: z.string().trim().min(1).max(MESSAGE_MAX_CHARS),
    history: z.array(mentorTurnSchema).max(HISTORY_MAX_TURNS).default([]),
    sessionId: z.string().trim().min(1).optional(),
    layerId: z.string().trim().min(1).optional(),
  })
  .strict();

export const mentorOutputSchema = z
  .object({
    reply: z.string().trim().min(1),
  })
  .strict();

export type MentorTurn = z.infer<typeof mentorTurnSchema>;
export type MentorInput = z.infer<typeof mentorInputSchema>;
export type MentorOutput = z.infer<typeof mentorOutputSchema>;
