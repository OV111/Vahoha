import { z } from "zod";
import { MESSAGE_MAX_CHARS } from "@/capabilities/mentor/schema.js";

export const TITLE_MAX_CHARS = 60;

export const mentorTitleInputSchema = z
  .object({
    message: z.string().trim().min(1).max(MESSAGE_MAX_CHARS),
  })
  .strict();

export const mentorTitleOutputSchema = z
  .object({
    title: z.string().trim().min(1).max(TITLE_MAX_CHARS),
  })
  .strict();

export type MentorTitleInput = z.infer<typeof mentorTitleInputSchema>;
export type MentorTitleOutput = z.infer<typeof mentorTitleOutputSchema>;
