// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-error-handling",
  title: "Error handling: unknown catches and the Result pattern",
  mystery: "A catch block did `catch (e) { log(e.message) }` — and worked for months. Then an API started throwing plain strings. `e.message` was undefined, the log wrote 'undefined', and nobody noticed for a week. Why did the compiler let `e.message` through in the first place?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-guards-assertions", "ts-narrowing", "ts-async-types"],

  shortAnswer:
    "With strict mode, catch variables are `unknown` — anything can be thrown in JS, not just Errors. You must narrow before reading properties: instanceof Error, typeof checks, or a type guard. The Result pattern replaces exceptions with a return type — { ok: true, value } | { ok: false, error } — making failure a value the compiler tracks instead of an invisible control-flow jump.",

  ideas: [
    { id: "catch-unknown", text: "catch (e) gives e: unknown under strict — you can't read e.message without narrowing" },
    { id: "narrow-error", text: "instanceof Error, typeof e === 'string', or a custom guard narrow unknown safely" },
    { id: "anything-thrown", text: "JS allows throwing any value — strings, numbers, null — so catch must handle non-Error throws" },
    { id: "result-type", text: "Result<T,E> = { ok: true; value: T } | { ok: false; error: E } makes failure explicit in types" },
    { id: "result-vs-throw", text: "Result for expected failures (validation, not-found); exceptions for exceptional ones (bugs, invariant violations)" },
  ],

  misconceptions: [
    {
      id: "catch-is-error",
      belief: "catch (e) always gives you an Error",
      correction: "JavaScript lets you throw anything — strings, numbers, objects, null. Under strict, e is unknown precisely because the compiler can't assume it's an Error.",
    },
    {
      id: "result-everything",
      belief: "The Result pattern should replace all exceptions",
      correction: "Result is for expected failures callers should handle (validation, not-found). Exceptions are for bugs and invariant violations — using Result for everything creates verbose code that never crashes informatively.",
    },
    {
      id: "unknown-same-any",
      belief: "unknown in catch is just like any",
      correction: "unknown forces narrowing before use — you can't read .message without proving it's an Error first. any would let the unsafe access compile silently.",
    },
  ],

  sections: [
    {
      id: "catch-unknown",
      title: "catch gives you unknown",
      simpler:
        "In JavaScript you can throw anything — a string, a number, a brick. The compiler knows this, so it hands you `unknown` in catch: a box that says 'something was thrown, but I won't tell you what until you check.'",
      blocks: [
        text(
          "catch-1",
          `Under \`strict\` (via \`useUnknownInCatchVariables\`, on by default since TS 4.4), catch variables are \`unknown\`:

\`\`\`ts
try {
  await risky();
} catch (e) {
  // e: unknown — NOT Error, NOT any
  console.log(e.message);  // Error: 'e' is of type 'unknown'
}
\`\`\`

This is deliberate: JS permits \`throw "oops"\`, \`throw 42\`, \`throw null\`. Assuming Error is unsafe — the mystery bug happened because \`e.message\` silently worked until someone threw a string.

**Narrow before reading:**

\`\`\`ts
} catch (e) {
  if (e instanceof Error) {
    console.log(e.message, e.stack);   // safe — real Error
  } else if (typeof e === "string") {
    console.log("thrown string:", e);  // safe — it's a string
  } else {
    console.log("unknown throw:", e);  // still unknown, log it raw
  }
}
\`\`\`

\`instanceof Error\` catches Error and subclasses (TypeError, RangeError). For cross-realm errors (iframes, vm) instanceof can fail — check \`e instanceof Error || (typeof e === "object" && e !== null && "message" in e)\` or use a custom guard.

**Non-Error throws happen in the wild**: axios-style libs, JSON.parse edge cases, user code doing \`throw "msg"\`. Your catch must not assume.`,
        ),
        {
          id: "catch-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function describeError(e: unknown): string {
  if (e instanceof Error) {
    return \`\${e.name}: \${e.message}\`;       // TypeError: x is not a function
  }
  if (typeof e === "string") return e;          // "plain string throw"
  if (typeof e === "number") return \`code \${e}\`;
  try { return JSON.stringify(e); }             // objects, null, etc.
  catch { return String(e); }
}

// usage:
try { mightThrow(); }
catch (e) { logger.error(describeError(e)); }  // always safe

// custom guard for API-shaped errors:
function isApiError(e: unknown): e is { code: string; message: string } {
  return typeof e === "object" && e !== null && "code" in e && "message" in e;
}`,
        },
        question(
          "q-unknown",
          "catch-unknown",
          "Why is catch (e) typed unknown under strict?",
          {
            anythrow: "JS allows throwing any value — strings, numbers, null — so the compiler can't assume Error",
            strict: "Strict mode bans Error types",
            safety: "To force try/catch",
          },
          "anythrow",
          "The type system can't prove what's thrown; unknown forces you to check before reading properties.",
        ),
        question(
          "q-instanceof",
          "narrow-error",
          "catch (e) — what's the safest first check?",
          {
            inst: "e instanceof Error — narrows to Error and subclasses",
            typeof: "typeof e === 'object'",
            cast: "e as Error",
          },
          "inst",
          "instanceof Error is the standard guard; cast would bypass the check entirely.",
        ),
        question(
          "q-nonerror",
          "anything-thrown",
          "Which of these compiles under strict without narrowing?",
          {
            none: "None — e is unknown, every property access needs a guard",
            message: "e.message",
            stack: "e.stack",
          },
          "none",
          "unknown blocks all property access until narrowed — that's the point.",
          { difficulty: 2 },
        ),
        realCase(
          "catch-case",
          "The logger that wrote 'undefined'",
          "An error-reporting endpoint did catch (e) { report(e.message) }. It worked until a dependency started throwing string errors.",
          "e.message was undefined for string throws; the report stored 'undefined' and real errors became invisible for a week.",
          "The catch assumed Error shape; non-Error throws slipped through silently.",
          "Narrowing with instanceof Error / typeof checks meant string throws were handled explicitly — every error type produced a real report.",
        ),
      ],
    },
    {
      id: "result-pattern",
      title: "The Result pattern",
      simpler:
        "Instead of throwing, return a tagged union: { ok: true, value } or { ok: false, error }. Failure becomes data — the compiler forces every caller to check which branch they're in.",
      blocks: [
        text(
          "result-1",
          `Exceptions are invisible in types — a function typed \`User\` can still throw. The **Result pattern** makes failure part of the return type:

\`\`\`ts
type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

function parseId(raw: string): Result<number> {
  const n = Number(raw);
  if (Number.isNaN(n)) return { ok: false, error: new Error("not a number") };
  return { ok: true, value: n };
}
\`\`\`

The caller **must** check:

\`\`\`ts
const result = parseId(input);
if (!result.ok) {
  showError(result.error.message);  // error is narrowed to the false branch
  return;
}
const id = result.value;             // value is number — safe
\`\`\`

**Why it works**: the discriminated union \`ok: true | false\` narrows on the check — \`result.value\` only exists on the success branch, \`result.error\` only on failure. Forgetting the check means \`result.value\` errors: 'Property value does not exist on type false-branch.'

**Helpers** make it ergonomic — \`Result.ok(v)\`, \`Result.err(e)\`, \`Result.map\`, \`Result.andThen\` for chaining without unwrapping.`,
        ),
        {
          id: "result-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

// validation that can't throw
function validateEmail(raw: string): Result<string, string> {
  if (!raw.includes("@")) return err("missing @");
  return ok(raw.trim().toLowerCase());
}

// chaining without try/catch:
const result = validateEmail(input)
  .map?.(e => e)                       // hypothetical map helper
// or manual:
const checked = validateEmail(input);
if (!checked.ok) return showError(checked.error);
sendWelcome(checked.value);`,
        },
        question(
          "q-result-type",
          "result-type",
          "Result<T,E> = { ok: true; value: T } | { ok: false; error: E } works because...",
          {
            discriminated: "ok discriminates the union — checking it narrows to the right branch",
            optional: "value is optional",
            generic: "It's generic",
          },
          "discriminated",
          "The literal ok:true/false tags make it a discriminated union — if-checks narrow automatically.",
        ),
        question(
          "q-result-vs-throw",
          "result-vs-throw",
          "When should you use Result instead of throwing?",
          {
            expected: "Expected failures callers should handle — validation, not-found, bad input",
            always: "Always — never throw",
            never: "Never — always throw",
          },
          "expected",
          "Result for routine failures; exceptions for bugs and broken invariants. Mixing them wrongly creates noise.",
          { difficulty: 2 },
        ),
        realCase(
          "result-case",
          "The API that threw for normal cases",
          "A payment endpoint threw exceptions for 'card declined' — a routine, expected outcome. Every decline was logged as a 500 error.",
          "Monitoring screamed about 'server errors' that were actually normal business outcomes; real bugs got lost in the noise.",
          "Expected failures used exceptions — indistinguishable from actual bugs in logs and alerting.",
          "Declines became Result.err({ code: 'card_declined' }) — a typed, expected outcome. Exceptions reserved for actual bugs; alerting noise dropped to zero.",
        ),
      ],
    },
    {
      id: "combining",
      title: "Combining catches and Results",
      simpler:
        "Real code mixes both: Result for the failures you expect, try/catch for the ones you don't. The pattern is wrap-throwing-code-in-Result at the boundary, handle Results inside.",
      blocks: [
        text(
          "comb-1",
          `The pragmatic pattern: **convert exceptions to Results at boundaries**, keep Results inside your domain logic.

\`\`\`ts
// boundary: JSON.parse throws — wrap it
function safeParse(json: string): Result<unknown> {
  try {
    return ok(JSON.parse(json));
  } catch (e) {
    return err(e instanceof Error ? e : new Error(String(e)));
  }
}

// domain: work with Results, no try/catch needed
function processUser(raw: string): Result<User, string> {
  const parsed = safeParse(raw);
  if (!parsed.ok) return err("invalid JSON");

  const user = parsed.value as Partial<User>;
  if (!user.email) return err("missing email");
  return ok(user as User);
}
\`\`\`

**Async variant** — the same pattern with promises:

\`\`\`ts
async function fetchUser(id: number): Promise<Result<User, ApiError>> {
  try {
    const res = await fetch(\`/users/\${id}\`);
    if (res.status === 404) return err(new ApiError("not found", 404));
    if (!res.ok) return err(new ApiError(res.statusText, res.status));
    return ok(await res.json() as User);
  } catch (e) {
    return err(e instanceof Error ? e : new Error(String(e)));
  }
}
\`\`\`

The caller gets \`Result<User, ApiError>\` — every failure mode is in the type, checked with \`if (!r.ok)\`. No invisible throws crossing your API boundary.`,
        ),
        {
          id: "comb-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// full pipeline: fetch → validate → transform, all typed
type ApiError = { code: string; message: string };

async function getUserOrders(id: number): Promise<Result<Order[], ApiError>> {
  const res = await fetch(\`/users/\${id}/orders\`);
  if (res.status === 404) return { ok: false, error: { code: "nf", message: "user not found" } };
  if (!res.ok) return { ok: false, error: { code: "http", message: res.statusText } };

  const data = await res.json();
  if (!Array.isArray(data)) return { ok: false, error: { code: "shape", message: "expected array" } };
  return { ok: true, value: data as Order[] };
}

// caller:
const result = await getUserOrders(42);
if (!result.ok) {
  switch (result.error.code) {
    case "nf": return showNotFound();
    case "http": return showRetry();
    default: return showError(result.error.message);
  }
}
renderOrders(result.value);  // Order[] — safe`,
        },
        question(
          "q-boundary",
          "result-vs-throw",
          "Where should try/catch convert to Result?",
          {
            boundary: "At system boundaries — JSON.parse, fetch, third-party calls that throw",
            everywhere: "Around every function",
            never: "Never convert",
          },
          "boundary",
          "Wrap throwing code at the edges; keep Result-based flow inside your own logic.",
        ),
        question(
          "q-async-result",
          "result-type",
          "For async functions, Result works as...",
          {
            promise: "Promise<Result<T,E>> — the Result is inside the promise",
            result: "Result<Promise<T>,E>",
            either: "Either works identically",
          },
          "promise",
          "The promise resolves to a Result — await gives you the tagged union to check.",
          { difficulty: 2 },
        ),
        realCase(
          "comb-case",
          "The fetch wrapper that threw on 404",
          "A shared fetch helper threw Error('HTTP 404') for missing resources. Callers couldn't distinguish 'not found' from 'server down' without parsing message strings.",
          "UI showed 'server error' for missing users instead of 'user not found' — support tickets piled up.",
          "All HTTP failures threw generic Errors; the status code was lost in the message.",
          "The helper returned Result<T, ApiError> with typed error codes — callers switched on error.code and rendered the right UI per failure type.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "catch (e) is unknown — always narrow with instanceof Error or typeof before reading properties",
      "Helper functions like describeError(e: unknown) for logging",
      "Result<T,E> for expected failures: validation, not-found, bad input, declined cards",
      "Convert throwing code (JSON.parse, fetch, third-party) to Result at boundaries",
      "Promise<Result<T,E>> for async APIs — failure modes in the type",
    ],
    avoid: [
      "e.message on unknown without narrowing — compile error under strict, runtime bug without it",
      "Result for everything — bugs and invariant violations still deserve exceptions",
      "Catching and swallowing — log or rethrow; silent catches hide bugs",
      "Parsing error.message strings to determine failure type — use typed error codes",
    ],
  },

  explain: {
    prompt: "Explain why catch variables are unknown, how to narrow them, and when/how to use the Result pattern — including async variants.",
    modelAnswer:
      "Under strict mode, catch (e) gives e: unknown because JavaScript allows throwing any value — strings, numbers, null — not just Errors. You must narrow before reading properties: instanceof Error catches Error and subclasses, typeof e === 'string' handles string throws, and custom type guards handle API-shaped errors. instanceof can fail cross-realm; a fallback checking 'message' in e covers that. The Result pattern replaces exceptions with a discriminated union — { ok: true; value: T } | { ok: false; error: E } — where checking ok narrows automatically. Use it for expected failures callers should handle (validation, not-found, declined payments); keep exceptions for bugs and broken invariants. In practice, wrap throwing code at boundaries (JSON.parse, fetch, third-party SDKs) into Result, work with Results inside your domain, and for async return Promise<Result<T,E>> so every failure mode is typed. Callers check !result.ok and switch on error codes — no parsing message strings, no invisible throws.",
  },

  reviewQuestions: [
    reviewQuestion("r-unknown", "catch-unknown", "catch (e) under strict gives e as...", { unknown: "unknown — must narrow before use", error: "Error", any: "any" }, "unknown", "JS throws anything; the compiler can't assume Error."),
    reviewQuestion("r-narrow", "narrow-error", "Best first check in catch...", { inst: "e instanceof Error", cast: "e as Error", none: "None needed" }, "inst", "instanceof narrows safely to Error/subclasses."),
    reviewQuestion("r-anythrow", "anything-thrown", "throw \"oops\" in JS...", { legal: "Is legal — catch must handle non-Error throws", illegal: "Is illegal", converts: "Becomes Error" }, "legal", "Any value can be thrown."),
    reviewQuestion("r-result", "result-type", "Result<T,E> discriminates on...", { ok: "The ok: true/false literal tag", value: "value presence", error: "error type" }, "ok", "Literal tags make it a discriminated union."),
    reviewQuestion("r-when", "result-vs-throw", "Use Result for...", { expected: "Expected failures callers handle", bugs: "All errors", never: "Never" }, "expected", "Expected failures → Result; bugs → exceptions."),
    reviewQuestion("r-async", "result-type", "Async Result returns as...", { promise: "Promise<Result<T,E>>", result: "Result<Promise<T>,E>", throw: "Always throws" }, "promise", "The promise resolves to the tagged union."),
  ],

  summary: [
    "catch (e) is unknown under strict — narrow with instanceof/typeof before use",
    "JS throws anything: strings, numbers, null — handle non-Error throws",
    "Result<T,E> = discriminated union making failure a checked value",
    "Result for expected failures; exceptions for bugs and invariants",
    "Convert throwing code to Result at boundaries (fetch, JSON.parse)",
    "Async: Promise<Result<T,E>> — failure modes in the type",
  ],

  sources: [
    { label: "TypeScript docs: Use Unknown In Catch Variables", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-4.html#use-unknown-in-catch-variables" },
    { label: "TypeScript docs: Narrowing", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html" },
    { label: "MDN: instanceof", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/instanceof" },
    { label: "TypeScript docs: Discriminated Unions", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions" },
  ],
};
