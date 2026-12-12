import { z } from "zod";

const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Invalid id").max(40);

export const spaceParamSchema = z.object({ id: slug });

export const peopleQuerySchema = z.object({
  q: z.string().trim().max(60).optional(),
  space: slug.optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export const leaderboardQuerySchema = z.object({
  by: z.enum(["xp", "streak"]).default("xp"),
});

export const listingBodySchema = z.object({ listed: z.boolean() });
