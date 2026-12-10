import type { OrchestrationContext, OrchestrationStatus } from "@/orchestration/core/types/execution.types.js";

export interface Checkpoint {
  runId: string;
  version: number;
  status: OrchestrationStatus;
  context: OrchestrationContext;
  savedAt: string;
}
