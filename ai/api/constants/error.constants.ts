// HTTP status for each orchestration error code.
export const STATUS_BY_ERROR: Record<string, number> = {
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

// body-parser errors by type. Their own messages can quote the body, which may be learner text.
export const CLIENT_ERRORS: Record<string, [number, string]> = {
  "entity.parse.failed": [400, "Invalid JSON"],
  "entity.too.large": [413, "Request too large"],
  "encoding.unsupported": [415, "Unsupported encoding"],
  "charset.unsupported": [415, "Unsupported charset"],
};
