import type { RecordedLlm } from "@/evaluation/types/index.js";
import type { CompleteRequest, LlmClient } from "@/shared/types/index.js";

/** Records the requests a real model receives, so live runs feed the same checks as fake ones. */
export function createRecordingLlm(llm: LlmClient): RecordedLlm {
  const calls: CompleteRequest[] = [];
  const record = (request: CompleteRequest) => {
    const { signal: _signal, ...rest } = request;
    calls.push(rest);
  };
  return {
    calls,
    complete: (request) => {
      record(request);
      return llm.complete(request);
    },
    stream: (request) => {
      record(request);
      return llm.stream(request);
    },
  };
}
