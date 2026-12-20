import { z } from "zod";
import type { ContextRef } from "@/orchestration/core/types/request.types.js";

/**
 * Every capability route takes `{ input, refs }`. `input` is what the learner gave
 * (validated by the capability). `refs` name things the service reads for itself
 * from the backend; the backend never sends their content. The learner ref always
 * comes from the signed headers, never from here.
 */
const refSchema = z
  .object({
    kind: z.enum(["turn", "document", "layer", "rubric", "topic"]),
    id: z.string().trim().min(1).max(500),
  })
  .strict();

const bodySchema = z
  .object({
    input: z.unknown().optional(),
    refs: z.array(refSchema).max(5).optional(),
  })
  .strict();

export type ParsedBody = { ok: true; input: unknown; refs: ContextRef[] } | { ok: false; error: string };

export function parseCapabilityBody(body: unknown, learnerId: string): ParsedBody {
  const parsed = bodySchema.safeParse(body ?? {});
  if (!parsed.success) return { ok: false, error: "Body must be { input, refs }" };
  return {
    ok: true,
    input: parsed.data.input ?? {},
    refs: [{ kind: "learner", id: learnerId }, ...(parsed.data.refs ?? [])],
  };
}
