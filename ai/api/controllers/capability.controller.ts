import type { Request, RequestHandler, Response } from "express";
import { requestIdOf } from "@/api/middleware/request-id.js";
import { principalOf } from "@/api/middleware/service-auth.js";
import { parseCapabilityBody } from "@/api/request-body.js";
import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";
import type { RequestSurface } from "@/orchestration/core/types/request.types.js";
import type { OrchestrationResponse } from "@/orchestration/core/types/result.types.js";

const STATUS_BY_ERROR: Record<string, number> = {
  no_capability: 404,
  invalid_input: 400,
  blocked: 403,
  budget_exceeded: 429,
  llm_failed: 503,
  busy: 503,
  context_failed: 502,
  timeout: 504,
  invalid_output: 502,
  // The caller left; nobody reads this status, it only keeps logs honest.
  cancelled: 499,
  internal: 500,
};

export const httpStatusOf = (response: OrchestrationResponse): number =>
  response.error ? (STATUS_BY_ERROR[response.error.code] ?? 500) : 200;

/** One JSON answer: the orchestration response, with an HTTP status that matches its error. */
export const createCapabilityController =
  (orchestrator: Orchestrator, capability: string, surface: RequestSurface): RequestHandler =>
  async (req: Request, res: Response): Promise<void> => {
    const principal = principalOf(res);
    const body = parseCapabilityBody(req.body, principal.userId);
    if (!body.ok) {
      res.status(400).json({ error: body.error });
      return;
    }

    const response = await orchestrator.run({
      requestId: requestIdOf(res),
      principal,
      capability,
      surface,
      input: body.input,
      contextRefs: body.refs,
    });
    res.status(httpStatusOf(response)).json(response);
  };
