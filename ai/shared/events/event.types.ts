export interface SystemEvent {
  eventId: string;
  type: string;
  timestamp: string;
  runId: string | null;
  requestId: string | null;
  traceId: string | null;
  payload: Record<string, unknown>;
}

/** Sinks must never throw into the request flow. */
export interface EventSink {
  publish(event: SystemEvent): Promise<void>;
}
