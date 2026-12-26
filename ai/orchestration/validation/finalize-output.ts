import type { AnyCapability } from "@/capabilities/capability.types.js";
import type { CompleteResponse } from "@/shared/types/index.js";

export type FinalizeResult = { ok: true; output: unknown } | { ok: false; reason: string };

/** parse → output schema → capability check. Never throws on bad model output. */
export function finalizeOutput(
  capability: AnyCapability,
  response: CompleteResponse,
  input: unknown,
): FinalizeResult {
  let candidate: unknown;
  try {
    candidate = capability.parse ? capability.parse(response) : response.text;
  } catch {
    return { ok: false, reason: "the reply could not be parsed" };
  }

  const parsed = capability.output.safeParse(candidate);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join(".") || "reply"}: ${issue.message}`);
    return { ok: false, reason: issues.join("; ") };
  }

  return capability.check ? capability.check(parsed.data, input) : { ok: true, output: parsed.data };
}

/** Feedback for one repair round. States the problem, never repeats learner text. */
export const repairInstruction = (reason: string): string =>
  `Your previous reply was rejected (${reason}). Answer the learner's last message again, following all rules.`;
