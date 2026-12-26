// A summary fold (60 messages of up to 8000 chars) does not fit Express's 100kb default.
export const BODY_LIMIT = "1mb";

// The id is echoed into logs and responses, so only a plain token may pass.
export const SAFE_ID = /^[A-Za-z0-9-]{8,64}$/;

// Bounds the replay cache if something floods valid signatures; entries expire with the skew window anyway.
export const MAX_REMEMBERED = 20_000;
