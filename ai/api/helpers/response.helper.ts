import { STATUS_BY_ERROR } from "@/api/constants/index.js";
import type { OrchestrationResponse } from "@/orchestration/core/types/index.js";

export const httpStatusOf = (response: OrchestrationResponse): number =>
  response.error ? (STATUS_BY_ERROR[response.error.code] ?? 500) : 200;
