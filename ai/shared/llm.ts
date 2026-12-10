export type LlmRole = "system" | "developer" | "user" | "assistant" | "tool";

export interface LlmToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export type LlmMessage =
  | { role: "system" | "developer"; content: string; name?: string }
  | { role: "user"; content: string; name?: string }
  | {
      role: "assistant";
      content?: string | null;
      name?: string;
      tool_calls?: LlmToolCall[];
    }
  | { role: "tool"; content: string; tool_call_id: string };

export interface LlmTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export type LlmToolChoice =
  | "auto"
  | "none"
  | "required"
  | { type: "function"; function: { name: string } };

export interface LlmUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export type LlmFinishReason =
  | "stop"
  | "length"
  | "tool_calls"
  | "function_call"
  | null;

export interface CompleteRequest {
  model?: string;
  messages: LlmMessage[];
  temperature?: number;
  maxTokens?: number;
  tools?: LlmTool[];
  toolChoice?: LlmToolChoice;
  signal?: AbortSignal;
}

export interface CompleteResponse {
  text: string;
  finishReason?: LlmFinishReason;
  toolCalls?: LlmToolCall[];
  usage?: LlmUsage;
  raw?: unknown;
}

export interface LlmClient {
  complete(request: CompleteRequest): Promise<CompleteResponse>;
}
