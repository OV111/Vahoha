import type { CompleteRequest, LlmClient } from "@/shared/types/index.js";

/** A model that keeps every request it received, in order, without its abort signal. */
export interface RecordedLlm extends LlmClient {
  readonly calls: CompleteRequest[];
}
