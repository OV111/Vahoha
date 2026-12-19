// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-async-types",
  title: "Async types: promises, await and timeouts",
  mystery: "A function declared `Promise<Promise<User>>` returned a plain `getUser()` call. Callers who awaited once got a promise where they expected a User — and the types approved it. What went wrong?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-utility-types", "ts-guards-assertions", "ts-typed-api-data"],

  shortAnswer:
    "Promise<T> types async results; T is what await unwraps to. Awaited<T> recursively unwraps nested promises and thenables — essential when a function might return T or Promise<T>. AbortController/AbortSignal type cancellation; Promise.race with a timeout types deadline handling. Typed fetch wrappers use generics to map endpoints to response types.",

  ideas: [
    { id: "promise-t", text: "Promise<T>: T is the resolved type; await gives T, not Promise<T>" },
    { id: "awaited", text: "Awaited<T> recursively unwraps Promise and thenable layers" },
    { id: "async-return", text: "async functions always return Promise — returning a promise inside flattens it, but the declared type must match" },
    { id: "abort", text: "AbortController/AbortSignal type request cancellation and timeouts" },
    { id: "typed-fetch", text: "Generic fetch wrappers map URL patterns to response types via overloads or schema lookup" },
  ],

  misconceptions: [
    {
      id: "await-double",
      belief: "await on Promise<User> gives Promise<User>",
      correction: "await unwraps one layer: Promise<User> → User. You get Promise<Promise<User>> only when a function's return type was declared wrong or a promise was returned inside async without flattening.",
    },
    {
      id: "awaited-vs-await",
      belief: "Awaited<T> is the same as writing await in code",
      correction: "Awaited<T> is a type-level operator — it computes the unwrapped type statically. `await` is a runtime operator. Awaited exists so types can express 'the type after awaiting'.",
    },
    {
      id: "abort-runtime",
      belief: "AbortController needs types to work",
      correction: "AbortController is a runtime API with built-in DOM types. Typing it means knowing signal.aborted, signal.reason, and passing the signal to fetch — the types just describe what already exists.",
    },
  ],

  sections: [
    {
      id: "promise-inference",
      title: "Promise<T> and inference",
      simpler:
        "Promise<T> is a labeled box: T is what's inside when the wait ends. The compiler tracks the label through async/await so you always know what you'll unwrap.",
      blocks: [
        text(
          "prom-1",
          `An \`async\` function's return type is always \`Promise<Something>\`:

\`\`\`ts
async function getUser(id: number): Promise<User> {
  const res = await fetch(\`/users/\${id}\`);
  return res.json();  // must be User
}
\`\`\`

The compiler checks the **returned value** against T — return a string where User is expected and it errors before runtime.

**Return-type inference**: omit the annotation and tsc infers \`Promise<User>\` from the body. Explicit annotations are still better for public APIs — they catch 'I meant to return X but the code gives Y' at the signature.

**The flattening rule**: \`return promiseOfUser\` inside \`async function f(): Promise<User>\` does NOT create \`Promise<Promise<User>>\` — the runtime awaits it. But if you annotate \`Promise<Promise<User>>\` you get a nested type the caller must double-await. The bug in the mystery: someone wrote the wrong annotation.

\`\`\`ts
async function bad(): Promise<Promise<User>> {
  return fetchUser();  // returns Promise<User> — auto-flattened to User at runtime!
}
// caller: await bad() → User at runtime, but TYPE says Promise<User>
// type/runtime mismatch — the declared type lies
\`\`\``,
        ),
        {
          id: "prom-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface User { id: number; name: string }

// good: explicit, honest
async function getUser(id: number): Promise<User> {
  const res = await fetch(\`/users/\${id}\`);
  if (!res.ok) throw new Error("fetch failed");
  return res.json() as User;
}

// inferred (fine internally, annotate public APIs):
async function getUserInferred(id: number) {
  return (await fetch(\`/users/\${id}\`)).json() as User;
}
// type: Promise<User> — inferred correctly

// the trap: annotating Promise<Promise<User>>
async function nested(): Promise<Promise<User>> {
  return getUser(1);  // runtime: User (flattened); type: Promise<User>
  // MISMATCH — declared type doesn't match reality`,
        },
        question(
          "q-flatten",
          "promise-t",
          "`return fetchUser()` inside `async function f(): Promise<User>` produces...",
          {
            flat: "User at runtime — promises flatten inside async returns",
            nested: "Promise<Promise<User>> at runtime",
            error: "A compile error",
          },
          "flat",
          "Async functions await returned promises automatically — the runtime flattens; only a wrong annotation creates the type lie.",
        ),
        question(
          "q-annotate",
          "async-return",
          "Why annotate public async functions' return types?",
          {
            guard: "To catch 'declared X but code returns Y' at the signature instead of at every caller",
            speed: "For performance",
            style: "It's required by the compiler",
          },
          "guard",
          "Inference is convenient but silent; annotations make the contract explicit and checked.",
        ),
        realCase(
          "prom-case",
          "The double-await that wasn't",
          "An API layer declared `Promise<Promise<User>>` on a function that internally returned `getUser()`. Callers wrote `await (await fetchUser()).name` — or worse, skipped the second await.",
          "Some call sites double-awaited (worked by accident), others single-awaited and got `undefined` for .name — intermittent, hard to trace.",
          "The annotation claimed a nested promise that the async runtime had already flattened.",
          "Correcting the annotation to Promise<User> aligned type and runtime; callers dropped the phantom second await everywhere.",
        ),
      ],
    },
    {
      id: "awaited",
      title: "The Awaited<T> type",
      simpler:
        "Awaited<T> is 'the type you'd get if you wrote await here' — computed statically. It peels promise layers recursively, so Promise<Promise<User>> and Promise<User> both become User.",
      blocks: [
        text(
          "awaited-1",
          `\`Awaited<T>\` computes the type **after** awaiting — recursively:

\`\`\`ts
type A = Awaited<Promise<User>>;           // User
type B = Awaited<Promise<Promise<User>>>; // User — recursive
type C = Awaited<User>;                    // User — non-promise passes through
\`\`\`

It also unwraps **thenables** (anything with a \`.then\` method), not just native promises.

**Where it matters**: when a function might return \`T\` OR \`Promise<T>\`, you can't write the return type as just \`T\`. You write:

\`\`\`ts
function maybeAsync<T>(x: T | Promise<T>): Promise<Awaited<T>> {
  return Promise.resolve(x);
}
// caller: const v = await maybeAsync(42);  // number — Awaited<T> did the unwrapping
\`\`\`

Without Awaited, \`T | Promise<T>\` would leak into the return type and callers couldn't tell what they got.

**ReturnType + Awaited** is the standard combo:

\`\`\`ts
type FetchResult = Awaited<ReturnType<typeof fetchUser>>; // User
\`\`\`

— 'what does this function give me after I await it?' in one expression.`,
        ),
        {
          id: "awaited-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface User { id: number }

declare function fetchUser(id: number): Promise<User>;

// what does the caller actually get?
type Result = Awaited<ReturnType<typeof fetchUser>>;  // User

// helper accepting sync OR async values
function resolve<T>(v: T | Promise<T>): Promise<Awaited<T>> {
  return Promise.resolve(v);
}

const a = resolve(42);              // Promise<number>
const b = resolve(Promise.resolve("hi")); // Promise<string>

// nested promise edge case:
type Deep = Awaited<Promise<Promise<Promise<number>>>>; // number`,
        },
        question(
          "q-awaited",
          "awaited",
          "`Awaited<Promise<Promise<User>>>` gives...",
          {
            user: "User — it unwraps recursively",
            promise: "Promise<User>",
            union: "User | Promise<User>",
          },
          "user",
          "Awaited peels all thenable layers, not just one.",
        ),
        question(
          "q-awaited-use",
          "awaited",
          "When do you need Awaited<T> in a type position?",
          {
            maybe: "When a function accepts T | Promise<T> and must return a consistent Promise<...>",
            never: "Never — await handles it",
            async: "Only in async functions",
          },
          "maybe",
          "Awaited is a type operator for 'post-await type' — needed when the input type itself might be wrapped.",
          { difficulty: 2 },
        ),
        realCase(
          "awaited-case",
          "The cache that returned promises",
          "A cache helper stored `User | Promise<User>` and its return type was declared `Promise<User>` — but sync cache hits returned User directly.",
          "Type said Promise<User> but runtime gave User on cache hits — callers doing result.then() crashed on hits, worked on misses.",
          "The return type didn't account for the sync path; the union leaked into a Promise-typed signature.",
          "Typing the return as Promise<Awaited<User | Promise<User>>> (or restructuring to always return a real Promise) made hits and misses consistent.",
        ),
      ],
    },
    {
      id: "abort-timeout",
      title: "AbortController, timeouts and typed fetch",
      simpler:
        "AbortController is the remote control for requests: signal says 'stop', reason says 'why'. Types describe the remote; the runtime does the stopping. A timeout is just an abort with a deadline.",
      blocks: [
        text(
          "abort-1",
          `\`AbortController\` creates a \`signal\`; pass it to \`fetch\` (or any API accepting one) to enable cancellation:

\`\`\`ts
const controller = new AbortController();
const { signal } = controller;

fetch("/api/data", { signal });
// ... later:
controller.abort();                    // fetch rejects with AbortError
controller.abort(new Error("timeout")); // custom reason
\`\`\`

Key typed members: \`signal.aborted: boolean\`, \`signal.reason: any\`, \`controller.signal: AbortSignal\`. The DOM lib provides these types — no extra packages.

**Timeout pattern** — race the request against a timer that aborts:

\`\`\`ts
function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("timeout")), ms);
  return fetch(url, { signal: controller.signal })
    .finally(() => clearTimeout(timer));
}
\`\`\`

**Typed fetch wrappers** add the response-type layer:

\`\`\`ts
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  return res.json() as T;   // caller picks T — or use a schema for safety
}

const user = await api<User>("/users/1");   // typed!
\`\`\`

For real safety, pair with a runtime validator (Zod) so T isn't just a cast — covered in ts-runtime-validation.`,
        ),
        {
          id: "abort-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// typed fetch wrapper + timeout + abort
class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function api<T>(
  path: string,
  opts: { timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = opts.timeoutMs
    ? setTimeout(() => controller.abort(new Error("timeout")), opts.timeoutMs)
    : null;

  // link caller's signal to ours
  opts.signal?.addEventListener("abort", () => controller.abort(opts.signal!.reason));

  try {
    const res = await fetch(path, { signal: controller.signal });
    if (!res.ok) throw new ApiError(res.status, res.statusText);
    return (await res.json()) as T;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// usage:
// const user = await api<User>("/users/1", { timeoutMs: 5000 });`,
        },
        question(
          "q-abort",
          "abort",
          "What does controller.abort() do to a pending fetch?",
          {
            reject: "The fetch rejects with an AbortError (DOMException)",
            cancel: "It cancels silently with no error",
            pause: "It pauses the request",
          },
          "reject",
          "Abort signals cause fetch to reject — callers must handle the rejection or it becomes unhandled.",
        ),
        question(
          "q-timeout",
          "abort",
          "The standard timeout pattern is...",
          {
            race: "setTimeout that calls controller.abort() after N ms, cleared in finally",
            race2: "Promise.race with setTimeout only",
            interval: "setInterval checking elapsed time",
          },
          "race",
          "AbortController is the clean way — it actually cancels the request, not just stops waiting for it.",
          { difficulty: 2 },
        ),
        realCase(
          "abort-case",
          "The search that hung forever",
          "A search-as-you-type UI fired a fetch per keystroke with no cancellation. Slow responses arrived out of order — old queries overwrote new results.",
          "Users saw stale results flash after typing; on bad networks requests piled up indefinitely.",
          "No AbortController — every keystroke's fetch ran to completion regardless of relevance.",
          "Each keystroke created an AbortController; the previous one was aborted before the new fetch. Out-of-order responses became impossible — aborted fetches reject and are ignored.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Explicit Promise<T> return types on public async APIs",
      "Awaited<T> when inputs may be T | Promise<T> or for ReturnType unwrapping",
      "AbortController for cancellable requests (search-as-you-type, navigation away)",
      "setTimeout + abort for request timeouts",
      "Generic api<T> wrappers for typed fetch — but validate with a schema for real safety",
    ],
    avoid: [
      "Annotating Promise<Promise<T>> — async already flattens",
      "Relying on `as T` casts for API responses — use runtime validation",
      "Ignoring abort rejections — they become unhandled promise rejections",
      "setTimeout alone for timeouts — it stops waiting but doesn't cancel the request",
    ],
  },

  explain: {
    prompt: "Explain Promise<T>, Awaited<T>, AbortController timeouts, and typed fetch wrappers — including the flattening rule and why `as T` isn't enough.",
    modelAnswer:
      "Promise<T> labels what an async function resolves to; await unwraps exactly one layer. Async functions flatten returned promises automatically — returning fetchUser() from an async function gives User at runtime, so annotating Promise<Promise<User>> creates a type that lies about reality. Awaited<T> is the type-level await: it recursively unwraps promises and thenables, essential when a function accepts T | Promise<T> and must return Promise<Awaited<T>>, and combines with ReturnType to answer 'what do I get after awaiting this?' AbortController produces an AbortSignal that fetch accepts; abort() rejects the pending request with AbortError. A timeout is setTimeout calling controller.abort() after N ms, cleared in finally — it cancels the request rather than just stopping the wait. Typed fetch wrappers like api<T>(path): Promise<T> give callers typed results, but the `as T` cast trusts the server blindly — pair with runtime validation (Zod) for real safety.",
  },

  reviewQuestions: [
    reviewQuestion("r-flatten", "promise-t", "Returning a promise inside async flattens to...", { value: "The resolved value — no nesting", nested: "Promise<Promise<T>>", error: "Error" }, "value", "Async awaits returned promises automatically."),
    reviewQuestion("r-annotate", "async-return", "Public async functions should...", { annotate: "Annotate Promise<T> return types explicitly", infer: "Always infer", any: "Use any" }, "annotate", "Annotations catch signature/body mismatches early."),
    reviewQuestion("r-awaited", "awaited", "Awaited<Promise<Promise<User>>> is...", { user: "User", promise: "Promise<User>", union: "User | Promise<User>" }, "user", "Recursive unwrap of all thenable layers."),
    reviewQuestion("r-awaited-use", "awaited", "Awaited<T> is needed when...", { maybe: "Input may be T | Promise<T>", never: "Never", async: "Only in async fns" }, "maybe", "It computes the post-await type statically."),
    reviewQuestion("r-abort", "abort", "controller.abort() causes fetch to...", { reject: "Reject with AbortError", silent: "Silently cancel", pause: "Pause" }, "reject", "Abort = rejection; handle it or it's unhandled."),
    reviewQuestion("r-timeout", "abort", "A timeout should...", { abort: "setTimeout → controller.abort(), cleared in finally", race: "Promise.race only", poll: "Poll elapsed time" }, "abort", "Abort actually cancels; race only stops waiting."),
  ],

  summary: [
    "Promise<T>: T is the resolved type; await unwraps one layer",
    "Async flattens returned promises — Promise<Promise<T>> annotations lie",
    "Awaited<T> recursively unwraps thenables; combines with ReturnType",
    "AbortController/AbortSignal type cancellation; abort() rejects fetch",
    "Timeout = setTimeout + abort, cleared in finally",
    "Typed fetch wrappers give Promise<T> — validate with schemas for safety",
  ],

  sources: [
    { label: "TypeScript docs: Awaited type", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-5.html#the-awaited-type" },
    { label: "MDN: AbortController", url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortController" },
    { label: "MDN: Using AbortController for timeouts", url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static" },
    { label: "TypeScript docs: Promise type", url: "https://www.typescriptlang.org/docs/handbook/basic-types.html#promises" },
  ],
};
