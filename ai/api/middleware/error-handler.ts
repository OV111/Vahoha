import type { ErrorRequestHandler, RequestHandler } from "express";
import { CLIENT_ERRORS } from "@/api/constants/index.js";
import { requestIdOf } from "@/api/middleware/request-id.js";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const known = typeof err?.type === "string" ? CLIENT_ERRORS[err.type] : undefined;
  if (known) {
    res.status(known[0]).json({ error: known[1] });
    return;
  }
  console.error(`request ${requestIdOf(res) ?? "-"}: unhandled error`, err);
  if (res.headersSent) {
    res.end();
    return;
  }
  res.status(500).json({ error: "Internal server error" });
};
