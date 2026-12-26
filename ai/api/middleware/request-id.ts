import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { SAFE_ID } from "@/api/constants/index.js";

/** Reuses the caller's x-request-id (the backend's) so one id follows a request across services. */
export const requestId = (req: Request, res: Response, next: NextFunction): void => {
  const incoming = req.get("x-request-id");
  const id = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
  res.locals.requestId = id;
  res.setHeader("x-request-id", id);
  next();
};

export const requestIdOf = (res: Response): string => res.locals.requestId as string;
