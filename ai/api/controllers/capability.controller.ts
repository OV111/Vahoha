import type { Request, RequestHandler, Response } from "express";
import { httpStatusOf } from "@/api/helpers/index.js";
import { requestIdOf } from "@/api/middleware/request-id.js";
import { principalOf } from "@/api/middleware/service-auth.js";
import { parseCapabilityBody } from "@/api/schemas/index.js";
import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";
import type { RequestSurface } from "@/orchestration/core/types/index.js";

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
