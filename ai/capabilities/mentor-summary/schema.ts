import { z } from "zod";
import { mentorTurnSchema } from "@/capabilities/mentor/schema.js";

export const SUMMARY_MAX_CHARS = 1500;
export const FOLD_MAX_MESSAGES = 60;

export const mentorSummaryInputSchema = z
  .object({
    previousSummary: z.string().trim().max(SUMMARY_MAX_CHARS).optional(),
    messages: z.array(mentorTurnSchema).min(1).max(FOLD_MAX_MESSAGES),
  })
  .strict();

export const mentorSummaryOutputSchema = z
  .object({
    summary: z.string().trim().min(1).max(SUMMARY_MAX_CHARS),
  })
  .strict();

export type MentorSummaryInput = z.infer<typeof mentorSummaryInputSchema>;
export type MentorSummaryOutput = z.infer<typeof mentorSummaryOutputSchema>;
