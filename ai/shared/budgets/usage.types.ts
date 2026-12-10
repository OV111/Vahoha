export interface UsageRecord {
  runId: string;
  requestId: string;
  timestamp: string;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  metadata: Record<string, unknown>;
}

/** Sinks must never throw into the request flow. */
export interface UsageSink {
  record(usage: UsageRecord): Promise<void>;
}
