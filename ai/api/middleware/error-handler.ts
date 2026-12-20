import type { ErrorRequestHandler, RequestHandler } from "express";
import { requestIdOf } from "@/api/middleware/request-id.js";

// body-parser errors by type. Their own messages can quote the body, which may be learner text.
const CLIENT_ERRORS: Record<string, [number, string]> = {
  "entity.parse.failed": [400, "Invalid JSON"],
  "entity.too.large": [413, "Request too large"],
  "encoding.unsupported": [415, "Unsupported encoding"],
  "charset.unsupported": [415, "Unsupported charset"],
};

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
