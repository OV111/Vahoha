import type { MentorBriefing, ToolRunContext, ToolRunResult } from "@/shared/mentor.types.js";
import type { LearnerScope, LearnerView } from "@/shared/learner-view.types.js";
import type { DocumentPort, LearnerViewPort, MentorBriefingPort, RubricPort, ToolPort } from "@/shared/ports.js";
import type { Rubric } from "@/shared/rubric.types.js";
import { signRequest } from "@/shared/service-signature.js";

export interface BackendConfig {
  baseUrl: string;
  secret: string;
  timeoutMs: number;
}

export class BackendError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "BackendError";
  }
}

/** Signed calls to the backend's internal AI routes (backend/modules/ai-bridge). */
export const createBackendClient = (
  config: BackendConfig,
): MentorBriefingPort & ToolPort & DocumentPort & RubricPort & LearnerViewPort => {
  const base = config.baseUrl.replace(/\/+$/, "");

  const post = async <T>(path: string, learnerId: string, body: unknown, signal?: AbortSignal): Promise<T> => {
    const raw = JSON.stringify(body);
    let response: Response;
    try {
      response = await fetch(`${base}${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", ...signRequest(config.secret, "POST", path, learnerId, raw) },
        body: raw,
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(config.timeoutMs)]) : AbortSignal.timeout(config.timeoutMs),
      });
    } catch (error) {
      throw new BackendError(`backend ${path} unreachable: ${(error as Error).message}`);
    }
    if (!response.ok) throw new BackendError(`backend ${path} answered ${response.status}`, response.status);
    return (await response.json()) as T;
  };

  return {
    getMentorBriefing: (ctx: ToolRunContext) =>
      post<MentorBriefing>("/api/internal/ai/mentor/briefing", ctx.learnerId, { turnId: ctx.turnId }),
    run: (ctx: ToolRunContext, name: string, args: Record<string, unknown>, signal?: AbortSignal) =>
      post<ToolRunResult>(
        "/api/internal/ai/mentor/tools",
        ctx.learnerId,
        { turnId: ctx.turnId, callId: ctx.callId, name, args },
        signal,
      ),
    getCvText: async (ctx: { learnerId: string; cvUrl: string }) => {
      const { text } = await post<{ text: unknown }>("/api/internal/ai/cv/text", ctx.learnerId, { cvUrl: ctx.cvUrl });
      if (typeof text !== "string" || !text) throw new BackendError("backend returned no CV text");
      return text;
    },
    getRubric: async (ctx: { learnerId: string; rubricId: string }) => {
      const rubric = await post<Rubric>("/api/internal/ai/teach-back/rubric", ctx.learnerId, { rubricId: ctx.rubricId });
      if (!Array.isArray(rubric?.criteria) || rubric.criteria.length === 0) throw new BackendError("backend returned no rubric");
      return rubric;
    },
    getLearnerView: async (ctx: { learnerId: string; scope: LearnerScope; topic: string | null }) => {
      const view = await post<LearnerView>("/api/internal/ai/learner/view", ctx.learnerId, {
        scope: ctx.scope,
        topic: ctx.topic,
      });
      if (view?.scope !== ctx.scope) throw new BackendError("backend returned the wrong learner view");
      return view;
    },
  };
};
