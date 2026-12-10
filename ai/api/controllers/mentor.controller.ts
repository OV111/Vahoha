import type { Request, RequestHandler, Response } from "express";
import { requestIdOf } from "@/api/middleware/request-id.js";
import { principalOf } from "@/api/middleware/service-auth.js";
import type { MentorRequest } from "@/api/schemas/mentor.schema.js";
import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";
import type { ContextRef, OrchestrationRequest } from "@/orchestration/core/types/request.types.js";
import type { OrchestrationResponse } from "@/orchestration/core/types/result.types.js";

const STATUS_BY_ERROR: Record<string, number> = {
  no_capability: 404,
  invalid_input: 400,
  blocked: 403,
  budget_exceeded: 429,
  llm_failed: 503,
  timeout: 504,
  invalid_output: 502,
};

const httpStatusOf = (response: OrchestrationResponse): number =>
  response.error ? (STATUS_BY_ERROR[response.error.code] ?? 500) : 200;

const buildContextRefs = (learnerId: string, body: MentorRequest): ContextRef[] => [
  { kind: "learner", id: learnerId },
  ...(body.sessionId ? [{ kind: "conversation" as const, id: body.sessionId }] : []),
  ...(body.layerId ? [{ kind: "layer" as const, id: body.layerId }] : []),
];

export const createMentorController =
  (orchestrator: Orchestrator): RequestHandler =>
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as MentorRequest;
    const principal = principalOf(res);

    const request: OrchestrationRequest = {
      requestId: requestIdOf(res),
      principal,
      surface: "mentor",
      input: {
        message: body.message,
        history: body.history ?? [],
        sessionId: body.sessionId,
        layerId: body.layerId,
      },
      contextRefs: buildContextRefs(principal.userId, body),
    };

    const response = await orchestrator.run(request);
    res.status(httpStatusOf(response)).json(response);
  };
