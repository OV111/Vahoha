import type { ContextRef } from "@/orchestration/core/types/index.js";

export type ParsedBody = { ok: true; input: unknown; refs: ContextRef[] } | { ok: false; error: string };
