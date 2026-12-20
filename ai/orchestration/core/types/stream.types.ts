/** What a streamed run sends while it works. The final result or error comes as the response. */
export type StreamEvent =
  | { type: "delta"; content: string }
  | { type: "tool_call"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; id: string; result: unknown };

/** Must not throw: a sink that fails would end the learner's turn. */
export type StreamSink = (event: StreamEvent) => void;
