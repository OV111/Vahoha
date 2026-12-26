import type { Orchestrator } from "@/orchestration/core/orchestrator.service.js";

export interface ApiOptions {
  orchestrator: Orchestrator;
  serviceSecret: string;
}
