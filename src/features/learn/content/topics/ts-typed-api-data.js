// Same shape as ts-tagged-unions.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-typed-api-data",
  title: "Type-safe API data",
  mystery: "The endpoint renamed `total` to `totalCents` and the frontend kept compiling. It showed NaN on every invoice for a week. The type said the field existed — the server just stopped sending it. What kind of type system lets that through?",
  minutes: 35,
  lang: "ts",
  requires: ["ts-tagged-unions", "js-fetch"],

  shortAnswer:
    "Types describe what you believe the API sends, but fetch returns untyped data. A typed fetch wrapper puts the response type in one place and returns a typed promise, so call sites get checking. For real guarantees, generate types from the API's OpenAPI spec, or validate the payload at runtime with a schema library.",

  ideas: [
    { id: "boundary-type", text: "Types only check what you declare; fetch responses are unknown until you say what they are" },
    { id: "typed-wrapper", text: "One typed fetch wrapper centralizes the response type so every call site is checked" },
    { id: "openapi-gen", text: "OpenAPI codegen derives request and response types from the server's spec, so backend changes surface as compile errors" },
    { id: "runtime-gap", text: "Types are erased; a lying server still crashes unless you validate the payload at runtime" },
    { id: "error-shape", text: "Type the error path too: non-2xx responses and network failures are part of the contract" },
  ],

  misconceptions: [
    {
      id: "types-validate",
      belief: "if the response is typed, the server is guaranteed to send that shape",
      correction: "Types are compile-time only. They check your code against your belief about the API; nothing checks the wire. Runtime validation or generated-from-spec types close that gap.",
    },
    {
      id: "any-response",
      belief: "typing fetch responses as any is fine because the data is dynamic anyway",
      correction: "any removes every check downstream. Type the boundary once — unknown plus narrowing, a declared interface, or generated types — and let the compiler guard every use.",
    },
    {
      id: "wrapper-per-call",
      belief: "each fetch call should declare its own response type inline",
      correction: "Scattered inline types drift apart. One wrapper (or generated types) keeps request/response contracts in a single, consistent place.",
    },
  ],

  sections: [
    {
      id: "boundary",
      title: "The boundary is where types go to die",
      simpler:
        "Types are a contract written in your office. The API is a supplier across town. You can write what you expect on the purchase order, but only an inspection at the dock proves the truck actually carried it.",
      blocks: [
        text(
          "boundary-1",
          `\`fetch\` returns \`Promise<Response>\`. The body arrives as text; \`res.json()\` gives you \`any\`. At that moment the type system loses the thread: everything after is unchecked unless you re-attach a type.

There are three levels of honesty about what the API sends:

1. **Declared types**: you write \`interface Invoice { total: number }\` and cast or annotate. The compiler checks your *code*, not the *wire*.
2. **Generated types**: the server's OpenAPI spec produces the interfaces, so the type and the implementation share one source.
3. **Runtime validation**: a schema library (Zod and friends, a later topic) parses the JSON and fails loudly on mismatch.

Level 1 catches your own typos. Level 2 catches backend drift at compile time. Level 3 catches it at run time. Production code wants 2 and 3; level 1 alone is how the NaN invoice shipped.`,
        ),
        {
          id: "boundary-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Invoice {
  id: string;
  total: number;      // server renamed this to totalCents — types can't see that
}

const res = await fetch("/api/invoices/1");
const invoice = (await res.json()) as Invoice; // a promise, not a proof

// compiles fine, prints NaN in production:
console.log(invoice.total.toFixed(2));`,
        },
        question(
          "q-lie",
          "boundary-type",
          "Why did `invoice.total.toFixed(2)` compile even though the server stopped sending `total`?",
          {
            erased: "The type was erased at run time; the compiler only checked your belief, not the wire",
            lazy: "The compiler skips fetch responses",
            any: "fetch returns any so nothing is checked",
          },
          "erased",
          "Types verify code against declared shapes. A changed server is a runtime fact types cannot see.",
        ),
        question(
          "q-levels",
          "boundary-type",
          "Which option catches a backend field rename at compile time?",
          {
            gen: "Types generated from the API's OpenAPI spec",
            cast: "Casting res.json() to an interface",
            comment: "A comment describing the response",
          },
          "gen",
          "Generated types share the server's source of truth, so drift becomes a type error.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "wrapper",
      title: "One typed fetch wrapper",
      simpler:
        "Instead of every caller writing their own receipt parser, you build one toll booth. Every response passes through it, gets checked once, and leaves with a typed ticket.",
      blocks: [
        text(
          "wrapper-1",
          `The pragmatic middle ground: a small wrapper that owns the fetch, the error handling and the response type, so every call site gets a typed result.

\`\`\`ts
async function api<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new ApiError(res.status, await res.text());
  return res.json() as Promise<T>;
}

const invoice = await api<Invoice>("/api/invoices/1"); // typed!
\`\`\`

The generic \`<T>\` is the contract: the caller states what it expects, the wrapper guarantees the mechanics (ok check, JSON parse, error shape). Call sites read \`invoice.total\` with full checking and autocomplete.

Keep the wrapper boring: one place for base URL, auth headers, timeouts and error normalization. The type parameter is per call; everything else is shared. This is the same pattern typed API clients (openapi-fetch, tRPC, generated SDKs) automate — the wrapper is the hand-rolled version.`,
        ),
        {
          id: "wrapper-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `class ApiError extends Error {
  constructor(public status: number, body: string) {
    super(\`HTTP \${status}: \${body}\`);
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new ApiError(res.status, await res.text());
  return res.json() as Promise<T>;
}

// every call is checked against a declared type:
const me = await api<User>("/api/me");
const invoices = await api<Invoice[]>("/api/invoices");`,
        },
        question(
          "q-wrapper",
          "typed-wrapper",
          "What does the wrapper centralize that scattered fetch calls duplicate?",
          {
            all: "ok-checks, JSON parsing, headers, auth, timeouts and the error shape — once",
            types: "The response types themselves",
            speed: "Network speed",
          },
          "all",
          "The wrapper owns mechanics; callers supply only the expected type.",
        ),
        question(
          "q-error-path",
          "error-shape",
          "Why should the wrapper throw on !res.ok instead of returning the parsed body?",
          {
            contract: "An error body is not T; returning it typed as T lies to every caller",
            style: "It is just cleaner",
            status: "res.ok is faster",
          },
          "contract",
          "The return type T promises success-shaped data. Error payloads need their own path — a thrown typed error.",
          { difficulty: 2 },
        ),
        realCase(
          "wrapper-case",
          "Fifteen fetches, fifteen parsers",
          "An app had 15 features each calling fetch and parsing res.json() their own way. Some checked res.ok, some didn't; two read .data from error bodies.",
          "When the API moved errors to a standard { error } shape, only the features that had copied the 'good' parser kept working.",
          "Every call site had re-implemented (or skipped) the same boundary logic, so fixes had to be applied 15 times.",
          "All calls moved to one api<T> wrapper owning headers, ok-checks and ApiError. Error handling was fixed once, for everyone.",
        ),
      ],
    },
    {
      id: "openapi",
      title: "OpenAPI: types from the spec",
      simpler:
        "The server already publishes its menu — the OpenAPI spec lists every dish and its ingredients. Codegen reads the menu and prints the labels for you, so the labels can never drift from the kitchen.",
      blocks: [
        text(
          "openapi-1",
          `If your API (or the one you consume) exposes an **OpenAPI** spec — a machine-readable description of every endpoint, request body and response — you can generate TypeScript types and even a typed client from it.

Tools like \`openapi-typescript\` emit interfaces; \`openapi-fetch\` adds a typed fetch wrapper on top; orval and openapi-generator produce full SDKs. The flow:

1. Regenerate types whenever the spec changes (CI check or a script).
2. Call endpoints through the generated client — paths, params and bodies are checked.
3. When the backend renames a field, the spec changes, the generated types change, and your frontend stops compiling until you fix the call.

That last step is the whole point: the rename that shipped NaN invoices becomes a build error the day the spec updates. It moves 'the API changed' from a production incident to a compile error in the PR that caused it.`,
        ),
        {
          id: "openapi-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// generated from openapi.json — do not edit by hand
export interface paths {
  "/invoices/{id}": {
    get: {
      parameters: { path: { id: string } };
      responses: {
        200: { content: { "application/json": components["schemas"]["Invoice"] } };
        404: { content: { "application/json": components["schemas"]["Error"] } };
      };
    };
  };
}

// openapi-fetch client: path, params and response are all typed
const { data, error } = await client.GET("/invoices/{id}", {
  params: { path: { id: "inv_1" } },
});
// data is Invoice | undefined; error is typed too`,
        },
        question(
          "q-codegen",
          "openapi-gen",
          "What happens in your frontend when the backend renames a response field and you regenerate types?",
          {
            error: "Your code stops compiling until you update the call sites",
            runtime: "Nothing until production",
            warn: "A console warning",
          },
          "error",
          "The generated types are the contract; drift between code and spec is a type error, caught at build time.",
        ),
        question(
          "q-no-spec",
          "openapi-gen",
          "Your API has no OpenAPI spec. What is the cheapest way to get typed calls anyway?",
          {
            wrapper: "Write the response interfaces once and route all calls through a typed wrapper",
            any: "Cast every res.json() to any and move on",
            comments: "Document the shapes in comments",
          },
          "wrapper",
          "Declared types plus one boundary wrapper gives most of the safety; codegen adds the spec as source of truth when available.",
          { difficulty: 2 },
        ),
        realCase(
          "openapi-case",
          "The spec that caught the rename",
          "A billing frontend consumed an internal API with generated types from its OpenAPI spec, regenerated in CI on every backend deploy.",
          "A backend PR renamed invoice.total to totalCents. The frontend build failed the same day — before the backend change reached production.",
          "The generated types changed with the spec, so every use of .total became a compile error in the PR that introduced the rename.",
          "The backend PR was updated to keep total as a deprecated alias for one release, and the frontend migrated explicitly instead of discovering it via NaN invoices.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "A single typed fetch/api wrapper for hand-written clients",
      "OpenAPI codegen when the API publishes a spec you can consume",
      "unknown plus runtime validation at the boundary for untrusted payloads",
      "Typed error paths: non-2xx and network failures modeled explicitly",
    ],
    avoid: [
      "res.json() as any or res.json() as T with no validation on critical data",
      "Re-implementing ok-checks, headers and error shapes in every feature",
      "Assuming a declared response type proves what the server sends",
    ],
  },

  explain: {
    prompt: "Why do typed fetch responses still break in production, and how do a typed wrapper and OpenAPI codegen each reduce that risk?",
    modelAnswer:
      "fetch returns untyped data; res.json() is any, and a declared interface only records your belief about the wire. Types are erased, so a renamed field still compiles and fails at run time. A typed wrapper like api<T> centralizes ok-checks, JSON parsing, headers and a typed error, so every call site is checked against one contract — it catches your typos but not backend drift. OpenAPI codegen derives the types from the server's spec, making the spec the shared source of truth: when the backend renames a field, regenerating types turns your call sites into compile errors before the change ships. For untrusted payloads, runtime validation with a schema library is the third layer, since even generated types cannot inspect the bytes on the wire.",
  },

  reviewQuestions: [
    reviewQuestion("r-boundary", "boundary-type", "What does `await res.json()` return, and what does that mean for type safety?", { any: "any — unchecked until you attach a type", typed: "A fully typed object", promise: "A Promise of JSON text" }, "any", "The wire is untyped; you must declare, generate or validate the shape."),
    reviewQuestion("r-wrapper", "typed-wrapper", "What should a typed API wrapper own?", { mechanics: "ok-checks, parsing, headers, auth, timeouts and the error shape", types: "Every response type definition", cache: "HTTP caching" }, "mechanics", "Callers supply the expected type; the wrapper owns the plumbing once."),
    reviewQuestion("r-openapi", "openapi-gen", "What does OpenAPI codegen buy you over handwritten interfaces?", { truth: "Types derived from the server's spec, so backend drift becomes compile errors", speed: "Faster runtime", smaller: "Smaller bundles" }, "truth", "The spec is the shared source of truth for both sides."),
    reviewQuestion("r-gap", "runtime-gap", "A response is typed Invoice but the server sends an error body. What catches it?", { runtime: "Runtime validation of the payload", types: "The Invoice type itself", nothing: "Nothing can" }, "runtime", "Types are erased; only parsing the actual bytes catches a lying server."),
    reviewQuestion("r-error", "error-shape", "Why shouldn't the wrapper return error bodies typed as T?", { lie: "An error payload is not T; it must have its own typed path", cost: "It is slower", style: "It is just convention" }, "lie", "The success type promises success-shaped data; errors need a separate contract."),
    reviewQuestion("r-any", "boundary-type", "Why is res.json() as any worse than res.json() as Invoice?", { spread: "any disables checking everywhere downstream; a named type at least documents intent", same: "They are identical", lint: "any fails lint" }, "spread", "any poisons every use; a declared type contains the assumption to one spot."),
  ],

  summary: [
    "res.json() is any; declared types record belief, not proof",
    "Types are erased — a changed server still compiles and crashes",
    "One typed wrapper owns ok-checks, parsing, headers and error shape",
    "OpenAPI codegen makes the spec the shared source of truth for types",
    "Backend drift becomes a compile error only with generated types or spec sync",
    "Runtime validation is the layer that inspects the actual bytes",
  ],

  sources: [
    { label: "OpenAPI Initiative: Specification", url: "https://spec.openapis.org/oas/latest.html" },
    { label: "openapi-typescript", url: "https://openapi-ts.dev/" },
    { label: "openapi-fetch", url: "https://openapi-ts.dev/openapi-fetch/" },
    { label: "MDN: Fetch API", url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API" },
    { label: "TypeScript Handbook: Everyday Types", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html" },
  ],
};
