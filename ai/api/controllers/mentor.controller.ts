import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import type { ContextRef, OrchestrationRequest } from "@/orchestration/core/types/request.types.js";
import { runOrchestration } from "@/orchestration/core/orchestrator.service.js";
import type { MentorRequest } from "@/api/schemas/mentor.schema.js";

const buildContextRefs = (body: MentorRequest): ContextRef[] => [
  { kind: "learner", id: body.learnerId },
  ...(body.sessionId ? [{ kind: "conversation" as const, id: body.sessionId }] : []),
  ...(body.layerId ? [{ kind: "layer" as const, id: body.layerId }] : []),
];

export const mentorController = async (req: Request, res: Response): Promise<void> => {
  const body = req.body as MentorRequest;

  const request: OrchestrationRequest = {
    requestId: randomUUID(),
    principal: {
      userId: body.learnerId,
      roles: [],
      permissions: [],
    },
    surface: "mentor",
    input: {
      message: body.message,
      history: body.history ?? [],
      sessionId: body.sessionId,
      layerId: body.layerId,
    },
    contextRefs: buildContextRefs(body),
    options: {
      model: body.model,
    },
  };

  const response = await runOrchestration(request);
  res.status(200).json(response);
};
