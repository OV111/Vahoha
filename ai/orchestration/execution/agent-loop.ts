import type { AgentTurn, AnyCapability } from "@/capabilities/capability.types.js";
import type { OrchestratorDeps } from "@/orchestration/core/deps.js";
import { abortFailure, OrchestrationFailure } from "@/orchestration/core/errors.js";
import type { ModelRequest } from "@/orchestration/core/middleware/middleware.types.js";
import { streamModel } from "@/orchestration/execution/call-model.js";
import { refOf } from "@/orchestration/understanding/gather-context.js";
import type { OrchestrationContext } from "@/orchestration/core/types/execution.types.js";
import type { StreamSink } from "@/orchestration/core/types/stream.types.js";
import type { LlmMessage, LlmToolCall } from "@/shared/llm.js";
import type { ToolRunResult } from "@/shared/mentor.types.js";

// A tool result stays in the history for every later round of the turn, so one
// oversized result is paid for several times.
const MAX_TOOL_RESULT_CHARS = 6000;

const TOOL_FAILED: ToolRunResult = { result: { error: "tool_failed" }, display: { error: "tool_failed" } };

export const capToolResult = (result: unknown): string => {
  const json = JSON.stringify(result) ?? "null";
  return json.length > MAX_TOOL_RESULT_CHARS
    ? `${json.slice(0, MAX_TOOL_RESULT_CHARS)} … (result cut: too large. Work from what is here, or ask a narrower question.)`
    : json;
};

/** Tool arguments are model output: anything that is not a plain object becomes {}. */
export function parseToolArgs(call: LlmToolCall): Record<string, unknown> {
  let args: unknown = {};
  try {
    args = JSON.parse(call.function.arguments);
  } catch {
    return {};
  }
  if (!args || typeof args !== "object" || Array.isArray(args)) return {};

  // gpt-oss sometimes wraps a call as {"arguments":{...},"type":"<tool name>"}.
  const record = args as Record<string, unknown>;
  if (record.type === call.function.name && "arguments" in record) {
    const inner = record.arguments;
    return inner && typeof inner === "object" && !Array.isArray(inner) ? (inner as Record<string, unknown>) : {};
  }
  return record;
}

async function runTools(
  deps: OrchestratorDeps,
  run: OrchestrationContext,
  turn: AgentTurn,
  calls: LlmToolCall[],
  history: LlmMessage[],
  sink: StreamSink,
  signal: AbortSignal,
): Promise<void> {
  // Some tools write; none should start once the learner has gone.
  if (signal.aborted) throw abortFailure(signal);
  const turnId = refOf(run.request, "turn");
  if (!deps.tools || !turnId) throw new OrchestrationFailure("internal", "This request cannot run tools");
  const tools = deps.tools;
  const ctx = { learnerId: run.request.principal.userId, turnId };

  const parsed = calls.map((call) => ({ call, args: parseToolArgs(call) }));
  // Every call is announced first, so the UI shows them all as running.
  for (const { call, args } of parsed) {
    sink({ type: "tool_call", id: call.id, name: call.function.name, input: args });
  }

  const results = await Promise.all(
    parsed.map(async ({ call, args }) => {
      let outcome: ToolRunResult;
      try {
        outcome = await tools.run({ ...ctx, callId: call.id }, call.function.name, args, signal);
      } catch (error) {
        console.error(`orchestration ${run.request.requestId}: tool ${call.function.name} failed`, error);
        outcome = TOOL_FAILED;
      }
      sink({ type: "tool_result", id: call.id, result: outcome.display });
      return outcome;
    }),
  );

  parsed.forEach(({ call, args }, index) => {
    history.push({ role: "tool", tool_call_id: call.id, content: capToolResult(results[index].result) });
    turn.onToolCall(call.function.name, args);
  });
}

/**
 * Streams one answer, looping model ⇄ tools. Each round gets a fresh system
 * prompt from the turn and a fresh text filter. When the tool rounds run out
 * while the model still wants tools, one last round without tools makes it
 * answer from what it has.
 */
export async function runAgent(
  deps: OrchestratorDeps,
  run: OrchestrationContext,
  capability: AnyCapability,
  input: unknown,
  context: Parameters<NonNullable<AnyCapability["agent"]>["createTurn"]>[1],
  modelRequest: Omit<ModelRequest, "messages">,
  signal: AbortSignal,
  sink: StreamSink,
): Promise<Record<string, unknown>> {
  const agent = capability.agent;
  if (!agent) throw new OrchestrationFailure("internal", `${capability.name} is not an agent`);

  const turn = agent.createTurn(input, context);
  const history: LlmMessage[] = [...turn.messages];
  let reply = "";
  const send = (text: string) => {
    if (!text) return;
    reply += text;
    sink({ type: "delta", content: text });
  };

  for (let round = 0; round <= agent.maxToolRounds; round += 1) {
    const withTools = round < agent.maxToolRounds;
    const filter = turn.createTextFilter();

    const response = await streamModel(
      deps,
      run,
      {
        ...modelRequest,
        // Later rounds continue a reply the learner is already reading, so they go first.
        priority: round === 0 ? modelRequest.priority : "continuation",
        messages: [{ role: "system", content: turn.systemPrompt() }, ...history],
        ...(withTools ? { tools: agent.tools, toolChoice: "auto" as const } : {}),
      },
      signal,
      (text) => send(filter ? filter.push(text) : text),
    );
    if (filter) send(filter.flush());

    const calls = response.toolCalls ?? [];
    if (!withTools || calls.length === 0) break;

    history.push({ role: "assistant", content: response.text || null, tool_calls: calls });
    await runTools(deps, run, turn, calls, history, sink, signal);
  }

  // An empty reply would be saved and replayed into the next turn.
  if (!reply.trim()) send(turn.fallbackText);
  return { reply, ...turn.extras() };
}
