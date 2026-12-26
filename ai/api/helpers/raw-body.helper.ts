import type { IncomingMessage } from "node:http";

const RAW_BODY = Symbol("rawBody");

type WithRawBody = IncomingMessage & { [RAW_BODY]?: Buffer };

/** Pass as express.json's `verify`: service-auth signs the exact bytes, not re-serialized JSON. */
export const captureRawBody = (req: IncomingMessage, _res: unknown, buf: Buffer): void => {
  (req as WithRawBody)[RAW_BODY] = buf;
};

export const rawBodyOf = (req: IncomingMessage): Buffer =>
  (req as WithRawBody)[RAW_BODY] ?? Buffer.alloc(0);
