// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-runtime-validation",
  title: "Runtime validation: Zod and typed env vars",
  mystery: "The API returned `{ user: { name: null } }` for a deleted account. The TypeScript type said `name: string`. The compiler was happy, the tests passed, and the UI crashed rendering null.length. Types describe what SHOULD arrive — what checks what ACTUALLY arrives?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-error-handling", "ts-typed-api-data", "ts-declaration-files"],

  shortAnswer:
    "TypeScript types are erased at compile time — they can't check runtime data. Zod schemas validate unknown input and infer TypeScript types from the schema itself, so validation and typing come from one source. For environment variables, parse process.env through a schema at startup so missing or malformed vars fail fast with a clear error instead of undefined behavior later.",

  ideas: [
    { id: "types-are-erased", text: "Type annotations don't exist at runtime — they can't validate API responses or env vars" },
    { id: "zod-infer", text: "z.infer<typeof schema> derives the TS type from the Zod schema — one source for validation and types" },
    { id: "safeparse", text: "schema.safeParse(data) returns { success: true, data } | { success: false, error } — validation without throwing" },
    { id: "env-schema", text: "Parse process.env through a schema at startup; fail fast on missing/malformed vars" },
    { id: "boundary-validation", text: "Validate at every trust boundary: API responses, env vars, user input, webhook payloads" },
  ],

  misconceptions: [
    {
      id: "types-validate",
      belief: "TypeScript types check API responses at runtime",
      correction: "Types are erased — `res.json() as User` is a promise, not a check. The server can send anything; only runtime validation (Zod, Valibot, etc.) verifies the shape.",
    },
    {
      id: "zod-duplicate",
      belief: "You need to write both a TypeScript type AND a Zod schema for the same data",
      correction: "z.infer derives the TS type FROM the schema — write the schema once, get both runtime validation and compile-time types.",
    },
    {
      id: "env-types", belief: "Typing process.env as { KEY: string } makes env vars safe",
      correction: "That only changes the compile-time type — the runtime value is still whatever the environment actually contains (possibly undefined). Parse and validate at startup.",
    },
  ],

  sections: [
    {
      id: "why-validate",
      title: "Why types aren't enough",
      simpler:
        "TypeScript is a bouncer at the door who only checks IDs — once you're inside, it forgets what you look like. Zod is the bouncer who actually inspects every package at runtime.",
      blocks: [
        text(
          "why-1",
          `TypeScript types are **compile-time only** — erased before the code runs. This means:

\`\`\`ts
interface User { name: string; age: number }

const res = await fetch("/api/user/1");
const user = (await res.json()) as User;  // 'as' is a promise, not a check

user.name.toUpperCase();  // crashes if API sent { name: null }
\`\`\`

The \`as User\` cast tells the compiler 'trust me' — but the server can send anything: missing fields, wrong types, extra junk, \`null\` where a string should be. Your types describe the **intent**; runtime validation checks the **reality**.

**Trust boundaries** — places where untyped data enters:

- API responses (fetch, axios)
- Environment variables (process.env)
- User input (forms, URL params)
- Webhook payloads
- LocalStorage / sessionStorage
- Third-party SDK returns

At each boundary, validate once with a schema, then work with the **inferred type** downstream — you get runtime safety AND compile-time checking from one definition.`,
        ),
        {
          id: "why-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// WITHOUT validation — type says string, runtime gives null
interface Profile { name: string; bio?: string }

async function loadProfile(id: string): Promise<Profile> {
  const res = await fetch(\`/api/profiles/\${id}\`);
  return res.json() as Profile;  // lies if server sends { name: null }
}

// page crashes: Cannot read properties of null
const p = await loadProfile("u1");
console.log(p.name.length);  // name is null at runtime!

// The fix isn't a better type — it's runtime validation
// that actually checks the shape before you trust it.`,
        },
        question(
          "q-erased",
          "types-are-erased",
          "Why can't `res.json() as User` protect you?",
          {
            erased: "Types are erased at compile time — the cast is a promise, not a runtime check",
            slow: "It's too slow",
            partial: "It only checks syntax",
          },
          "erased",
          "The compiler trusts your cast; the server can send any shape. Only runtime validation checks reality.",
        ),
        question(
          "q-boundary",
          "boundary-validation",
          "Which of these is a trust boundary needing validation?",
          {
            all: "All of them — API responses, env vars, user input, webhooks, storage",
            api: "Only API responses",
            none: "None — types cover it",
          },
          "all",
          "Every place untyped external data enters your typed world is a boundary.",
        ),
        realCase(
          "why-case",
          "The null that types approved",
          "A profile page typed name as string. The API returned null for deleted accounts — a valid state the type didn't model.",
          "The page crashed on .length access; error monitoring showed it as a frontend bug, but the real issue was unvalidated API data.",
          "Types described the happy path; the API's actual behavior (null for deleted users) wasn't checked at runtime.",
          "Zod validation at the fetch boundary caught the null and returned a typed error — the page showed 'user deleted' instead of crashing.",
        ),
      ],
    },
    {
      id: "zod-basics",
      title: "Zod: schemas that infer types",
      simpler:
        "Zod is a schema library where the schema IS the type. Write z.object({...}) once — it validates at runtime AND generates the TypeScript type automatically.",
      blocks: [
        text(
          "zod-1",
          `Zod schemas describe shape AND validate:

\`\`\`ts
import { z } from "zod";

const UserSchema = z.object({
  id: z.number(),
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["admin", "user", "guest"]),
  age: z.number().optional(),
});

// the TypeScript type comes free:
type User = z.infer<typeof UserSchema>;
// { id: number; name: string; email: string; role: "admin"|"user"|"guest"; age?: number }
\`\`\`

**safeParse** validates without throwing:

\`\`\`ts
const result = UserSchema.safeParse(data);
if (result.success) {
  result.data.name;  // typed as User — validated!
} else {
  result.error.issues;  // array of { path, message } — what failed
}
\`\`\`

**parse** throws on failure (ZodError) — use when invalid data is a bug, not an expected case.

**Common validators**: \`z.string()\`, \`z.number()\`, \`z.boolean()\`, \`z.enum([...])\`, \`z.literal("x")\`, \`z.array(T)\`, \`z.object({...})\`, \`z.union([A, B])\`, \`z.optional(T)\`, \`z.nullable(T)\`, \`z.record(K, V)\`, \`z.string().email()/.url()/.uuid()/.min(n)/.max(n)\`, \`z.coerce.number()\` (for form data).`,
        ),
        {
          id: "zod-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `import { z } from "zod";

const ApiResponse = z.object({
  users: z.array(z.object({
    id: z.string().uuid(),
    name: z.string(),
    tags: z.array(z.string()).default([]),
  })),
  total: z.number().int().nonnegative(),
  nextCursor: z.string().nullable(),
});

type ApiResponse = z.infer<typeof ApiResponse>;

async function fetchUsers(): Promise<ApiResponse> {
  const res = await fetch("/api/users");
  const json: unknown = await res.json();

  const parsed = ApiResponseSchema.safeParse(json);
  if (!parsed.success) {
    console.error("API shape mismatch:", parsed.error.issues);
    throw new Error("Invalid API response");
  }
  return parsed.data;  // typed AND validated
}`,
        },
        question(
          "q-infer",
          "zod-infer",
          "How do you get a TypeScript type from a Zod schema?",
          {
            infer: "z.infer<typeof Schema> — derives the type from the schema",
            manual: "Write a separate interface",
            any: "Use any",
          },
          "infer",
          "z.infer extracts the static type the schema validates — one source of truth.",
        ),
        question(
          "q-safeparse",
          "safeparse",
          "safeParse vs parse?",
          {
            safe: "safeParse returns { success, data/error }; parse throws ZodError",
            same: "They are identical",
            fast: "safeParse is faster",
          },
          "safe",
          "safeParse for expected failures (API data might be wrong); parse when invalid input is a bug.",
        ),
        question(
          "q-coerce",
          "zod-infer",
          "z.coerce.number() is for...",
          {
            forms: "Converting string inputs (form data, URL params) to numbers before validation",
            math: "Doing math",
            any: "Converting anything",
          },
          "forms",
          "HTML forms send strings; coerce transforms before validating the target type.",
          { difficulty: 2 },
        ),
        realCase(
          "zod-case",
          "The API that changed shape silently",
          "A backend refactor renamed `user_name` to `name` in the response. The frontend type still said `user_name` — but `as User` didn't check.",
          "Profile pages showed blank names for weeks; the type system saw nothing wrong because the cast trusted the old shape.",
          "No runtime validation — the type annotation was a lie the compiler couldn't detect.",
          "Zod schema validation caught the shape mismatch immediately — safeParse failed with 'missing user_name' and the team fixed the contract in hours, not weeks.",
        ),
      ],
    },
    {
      id: "env-vars",
      title: "Typing environment variables",
      simpler:
        "process.env is a grab-bag of strings that might not exist. A schema at startup turns 'maybe undefined' into 'definitely a valid config or the app refuses to boot.'",
      blocks: [
        text(
          "env-1",
          `Environment variables are **strings or undefined** — \`process.env.PORT\` could be \`"3000"\`, \`"abc"\`, or missing entirely. Reading them raw and casting is a bug farm:

\`\`\`ts
// BAD: cast doesn't validate
const port = process.env.PORT as number;  // actually a string!
const dbUrl = process.env.DATABASE_URL!;  // could be undefined — crashes later
\`\`\`

**Parse once at startup** with a schema:

\`\`\`ts
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  API_KEY: z.string().min(32),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

const env = EnvSchema.parse(process.env);
// env.PORT: number (coerced!)
// env.DATABASE_URL: string (validated URL)
// Missing API_KEY? App crashes HERE with a clear ZodError — not mysteriously later
\`\`\`

**Fail fast**: if required env vars are missing, the app should refuse to start with a clear error listing what's wrong — not limp along with undefined values causing cryptic failures downstream.

**Typed env for the whole app**: export the parsed \`env\` object and import it everywhere instead of reading \`process.env\` directly — one validated source, fully typed access.`,
        ),
        {
          id: "env-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// config/env.ts — validate once, use everywhere
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().optional(),
  SESSION_SECRET: z.string().min(32),
  CORS_ORIGINS: z.string().transform(s => s.split(",")),  // "a,b,c" → string[]
});

export const env = EnvSchema.parse(process.env);
// typed: { NODE_ENV: "development"|"test"|"production"; PORT: number; ... }

// anywhere in the app:
// import { env } from "./config/env";
// app.listen(env.PORT);  // number, not string|undefined`,
        },
        question(
          "q-env-parse",
          "env-schema",
          "Why parse process.env through a schema at startup?",
          {
            failfast: "Missing/malformed vars crash immediately with clear errors instead of undefined behavior later",
            speed: "It's faster",
            types: "It adds types",
          },
          "failfast",
          "Validation at boot catches config errors before the app serves traffic — clear ZodError vs cryptic undefined crashes.",
        ),
        question(
          "q-coerce-env",
          "env-schema",
          "process.env.PORT is \"3000\" (a string). To get a number you use...",
          {
            coerce: "z.coerce.number() — transforms the string before validating",
            cast: "as number — just cast it",
            parse: "Number(process.env.PORT) manually",
          },
          "coerce",
          "z.coerce transforms input types (string→number) before validation — designed for env vars and form data.",
          { difficulty: 2 },
        ),
        realCase(
          "env-case",
          "The deploy that crashed at 3am",
          "A service read DATABASE_URL with process.env.DATABASE_URL! — non-null assertion. The env var was missing in a new environment.",
          "The app booted 'successfully' then crashed on first DB query with 'Cannot read properties of undefined' — a 3am page for a missing env var.",
          "Non-null assertion told the compiler the var exists; runtime had no such guarantee.",
          "Env schema validation at startup caught the missing DATABASE_URL immediately — the deploy failed fast with 'DATABASE_URL: Required' in logs, not a cryptic crash.",
        ),
      ],
    },
    {
      id: "boundary-pattern",
      title: "The boundary validation pattern",
      simpler:
        "Validate once at the edge, trust the types inside. Every external data source gets a schema check on entry; everything downstream works with clean, typed, validated values.",
      blocks: [
        text(
          "boundary-1",
          `The pattern: **schema at the boundary, types inside**.

\`\`\`ts
// lib/api.ts — the ONLY place fetch happens
export async function apiGet<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(path);
  const json: unknown = await res.json();
  return schema.parse(json);  // validated here — throws ZodError if wrong
}

// usage — schema defines both validation AND type:
const UsersSchema = z.array(z.object({ id: z.string(), name: z.string() }));
type User = z.infer<typeof UsersSchema>;

const users = await apiGet("/api/users", UsersSchema);
// users: User[] — validated at runtime, typed at compile time
\`\`\`

**For env vars**: one \`env.ts\` module parses \`process.env\` once; everything imports \`env\` instead of \`process.env\`.

**For forms**: validate on submit with the same schema used for the API — client and server share the contract.

**For webhooks**: validate the payload signature AND shape before processing — untrusted external data.

The result: inside your application, every value has a type that was **actually verified at runtime** — not just asserted. Bugs from shape mismatches surface at the boundary with clear errors, not deep in business logic as undefined-property crashes.`,
        ),
        {
          id: "boundary-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// shared schema — client AND server use it
export const CreateUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  age: z.number().int().min(0).max(150).optional(),
});
export type CreateUser = z.infer<typeof CreateUserSchema>;

// client: validate before sending
const parsed = CreateUserSchema.safeParse(formData);
if (!parsed.success) showErrors(parsed.error.issues);
else await api.post("/users", parsed.data);

// server: validate before processing
app.post("/users", async (req, res) => {
  const result = CreateUserSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ errors: result.error.issues });
  await createUser(result.data);  // typed + validated
});`,
        },
        question(
          "q-pattern",
          "boundary-validation",
          "The boundary validation pattern is...",
          {
            edge: "Schema-check external data on entry; work with verified types inside",
            everywhere: "Validate every function call",
            never: "Trust types completely",
          },
          "edge",
          "One validation at each trust boundary; everything downstream trusts the verified type.",
        ),
        question(
          "q-shared-schema",
          "boundary-validation",
          "Sharing schemas between client and server...",
          {
            contract: "Ensures both sides validate the same shape — the API contract in one place",
            dup: "Duplicates work",
            client: "Only helps the client",
          },
          "contract",
          "One schema = one contract — client validates before sending, server validates before processing.",
          { difficulty: 2 },
        ),
        realCase(
          "boundary-case",
          "The webhook that trusted its payload",
          "A payment webhook processed req.body directly, typed as PaymentEvent via a cast. The provider changed their payload format.",
          "Events silently failed — money moved but orders weren't created. No error was thrown because the cast never checked.",
          "No runtime validation on webhook data — the type annotation was fiction.",
          "Zod schema validation on the webhook payload caught the format change immediately — safeParse failed with clear issues, alerting the team before any events were lost.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Validate API responses with Zod schemas — never trust `as T` casts",
      "Parse process.env through a schema at startup; fail fast on missing vars",
      "Share schemas between client and server for form/API contracts",
      "Validate webhook payloads — signature AND shape before processing",
      "z.infer to derive types from schemas — one source of truth",
      "safeParse for expected failures; parse when invalid input is a bug",
    ],
    avoid: [
      "Relying on types alone for external data — they're erased at runtime",
      "Writing separate TS types AND Zod schemas for the same data — use z.infer",
      "process.env.KEY! non-null assertions — parse and validate instead",
      "Validating inside business logic — do it at boundaries, trust inside",
      "Ignoring safeParse errors — log them; silent failures hide contract breaks",
    ],
  },

  explain: {
    prompt: "Explain why TypeScript types can't validate runtime data, how Zod schemas provide both validation and types, and the boundary validation pattern for env vars and APIs.",
    modelAnswer:
      "TypeScript types are erased at compile time — `res.json() as User` is a cast, not a check. The server can send any shape; only runtime validation verifies reality. Zod solves this by making the schema the single source of truth: z.object({...}) validates at runtime AND z.infer<typeof schema> derives the TypeScript type — no separate interface to maintain. safeParse returns { success, data/error } for expected failures; parse throws ZodError when invalid input is a bug. For environment variables, parse process.env through a schema at startup — z.coerce.number() converts strings, z.string().url() validates URLs, missing vars crash the app immediately with clear errors instead of undefined behavior later. The boundary pattern: validate once where untrusted data enters (API responses, env vars, forms, webhooks, storage), then work with verified types inside. Share schemas between client and server so both validate the same contract. Inside your app, every value's type was actually checked at runtime — not just asserted.",
  },

  reviewQuestions: [
    reviewQuestion("r-erased", "types-are-erased", "`as User` on API data...", { promise: "Is a promise, not a check — types are erased", check: "Validates at runtime", slow: "Is slow" }, "promise", "Casts trust; only runtime validation verifies."),
    reviewQuestion("r-boundary", "boundary-validation", "Trust boundaries include...", { all: "API, env vars, user input, webhooks, storage", api: "Only APIs", none: "None" }, "all", "Every external data entry point."),
    reviewQuestion("r-infer", "zod-infer", "z.infer<typeof Schema>...", { derive: "Derives the TS type from the schema", manual: "Needs manual types", any: "Returns any" }, "derive", "One schema = validation + types."),
    reviewQuestion("r-safeparse", "safeparse", "safeParse returns...", { union: "{ success: true, data } | { success: false, error }", throw: "Throws on failure", any: "Any" }, "union", "Non-throwing validation with typed results."),
    reviewQuestion("r-env", "env-schema", "Parsing process.env at startup...", { failfast: "Catches missing/malformed vars before the app serves traffic", slow: "Slows startup", types: "Just adds types" }, "failfast", "Fail fast with clear errors vs cryptic crashes later."),
    reviewQuestion("r-coerce", "env-schema", "z.coerce.number() is for...", { strings: "Converting string inputs (env vars, forms) to numbers", math: "Math operations", any: "Any conversion" }, "strings", "Transforms input type before validating."),
  ],

  summary: [
    "Types are erased — `as T` casts don't validate runtime data",
    "Zod schemas validate AND infer types via z.infer — one source of truth",
    "safeParse for expected failures; parse throws for bugs",
    "Parse process.env through a schema at startup — fail fast",
    "Validate at every trust boundary; trust types inside",
    "Share schemas client/server for unified API contracts",
  ],

  sources: [
    { label: "Zod documentation", url: "https://zod.dev/" },
    { label: "Zod: Type inference", url: "https://zod.dev/?id=basic-usage" },
    { label: "TypeScript docs: Type Assertions", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions" },
    { label: "Node.js docs: process.env", url: "https://nodejs.org/api/process.html#processenv" },
  ],
};
