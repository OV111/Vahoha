import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";

type Hook = Exclude<keyof OrchestrationMiddleware, "name">;
type HookArgs<H extends Hook> = Parameters<NonNullable<OrchestrationMiddleware[H]>>;

/** Runs one hook on every middleware, in order. A throw stops the run. */
export async function runHooks<H extends Hook>(
  middleware: readonly OrchestrationMiddleware[],
  hook: H,
  ...args: HookArgs<H>
): Promise<void> {
  for (const item of middleware) {
    const fn = item[hook] as ((...a: HookArgs<H>) => Promise<void> | void) | undefined;
    if (fn) await fn.apply(item, args);
  }
}

/** onError hooks report; one failing must not hide the original error or skip the rest. */
export async function runErrorHooks(
  middleware: readonly OrchestrationMiddleware[],
  ...args: HookArgs<"onError">
): Promise<void> {
  for (const item of middleware) {
    try {
      await item.onError?.(...args);
    } catch (error) {
      console.error(`orchestration middleware ${item.name}: onError failed`, error);
    }
  }
}
