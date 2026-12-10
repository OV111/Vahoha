export type OrchestrationEventType =
  | "run.received"
  | "run.planned"
  | "run.completed"
  | "run.failed"
  | "step.started"
  | "step.completed"
  | "step.failed"
  | "tool.called"
  | "policy.applied"
  | "budget.exceeded";

export interface OrchestrationEvent {
  eventId: string;
  type: OrchestrationEventType;
  runId: string;
  requestId: string;
  stepId?: string;
  traceId: string;
  timestamp: string;
  payload?: Record<string, unknown>;
}
