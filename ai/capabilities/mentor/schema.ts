import { z } from "zod";

export const MESSAGE_MAX_CHARS = 8000;
export const HISTORY_MAX_TURNS = 50;

// Headroom over shared/mentorAttachments.js: the backend enforces the real limits.
const ATTACHMENT_MAX_FILES = 3;
const ATTACHMENT_MAX_CHARS = 9000;

export const mentorTurnSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(MESSAGE_MAX_CHARS),
  })
  .strict();

export const mentorAttachmentSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    content: z.string().min(1).max(ATTACHMENT_MAX_CHARS),
  })
  .strict();

/** The learner's own input for this turn. Everything else is read from the backend (the briefing). */
export const mentorInputSchema = z
  .object({
    message: z.string().trim().min(1).max(MESSAGE_MAX_CHARS),
    attachments: z.array(mentorAttachmentSchema).max(ATTACHMENT_MAX_FILES).default([]),
  })
  .strict();

export const mentorOutputSchema = z
  .object({
    reply: z.string().min(1),
    /** The challenge this chat coaches, possibly raised mid-turn; the backend pins it. */
    challengeSlug: z.string().nullable(),
    /** Older messages left out to stay inside the history budget. */
    trimmedMessages: z.number().int().min(0),
  })
  .strict();

export type MentorTurn = z.infer<typeof mentorTurnSchema>;
export type MentorAttachment = z.infer<typeof mentorAttachmentSchema>;
export type MentorInput = z.infer<typeof mentorInputSchema>;
export type MentorOutput = z.infer<typeof mentorOutputSchema>;
