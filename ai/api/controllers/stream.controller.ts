import type { Request, RequestHandler, Response } from "express";
import { requestIdOf } from "@/api/middleware/request-id.js";
import { principalOf } from "@/api/middleware/service-auth.js";
import { parseCapabilityBody } from "@/api/request-body.js";
import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";
import type { RequestSurface } from "@/orchestration/core/types/request.types.js";
import type { StreamEvent } from "@/orchestration/core/types/stream.types.js";

/**
 * Server-sent events: `delta`, `tool_call` and `tool_result` while the run works,
 * then one `result` (the orchestration response) or `error`. The body is
 * `{ input, refs }` (api/request-body.ts). Closing the connection cancels the run.
 */

// A tool round can be silent for a while; proxies drop idle streams, so a comment line keeps it open.
const HEARTBEAT_MS = 15_000;
export const createStreamController =
  (orchestrator: Orchestrator, capability: string, surface: RequestSurface): RequestHandler =>
  async (req: Request, res: Response): Promise<void> => {
    const principal = principalOf(res);
    const body = parseCapabilityBody(req.body, principal.userId);
    if (!body.ok) {
      res.status(400).json({ error: body.error });
      return;
    }

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      // Stops proxies from buffering the stream into one late chunk.
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();

    const controller = new AbortController();
    res.on("close", () => {
      if (!res.writableEnded) controller.abort();
    });

    const write = (event: StreamEvent | Record<string, unknown>) => {
      if (res.writableEnded || controller.signal.aborted) return;
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) res.write(": ping\n\n");
    }, HEARTBEAT_MS);

    let response;
    try {
      response = await orchestrator.stream(
        { requestId: requestIdOf(res), principal, capability, surface, input: body.input, contextRefs: body.refs },
        write,
        controller.signal,
      );
    } finally {
      clearInterval(heartbeat);
    }

    write(response.error ? { type: "error", error: response.error, usage: response.usage } : { type: "result", ...response });
    if (!res.writableEnded) res.end();
  };
