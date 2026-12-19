// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-schema-libraries",
  title: "Schema libraries: Zod, Valibot, ArkType and Standard Schema",
  mystery: "A form library accepted `z.object(...)` schemas. The team wanted to switch to Valibot for bundle size — but the form library only documented Zod support. Six months later they were still on Zod, paying the bundle cost, because no one checked whether the libraries spoke a common language. Do they?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-runtime-validation", "ts-testing"],

  shortAnswer:
    "Zod is the most popular schema library — schemas validate runtime data and infer TypeScript types. Valibot is a lighter, tree-shakable alternative with similar API. ArkType offers a type-syntax-driven approach. Standard Schema is a shared interface (~standard property) that Zod, Valibot, ArkType and others implement — letting libraries accept any compliant schema without vendor lock-in.",

  ideas: [
    { id: "zod", text: "Zod: mature, full-featured, largest ecosystem — schemas as the source of truth for types + validation" },
    { id: "valibot", text: "Valibot: modular, tree-shakable, smaller bundle — pipe-based API, Standard Schema compliant" },
    { id: "arktype", text: "ArkType: schema syntax resembles TypeScript types — morphs, narrow inference, Standard Schema compliant" },
    { id: "standard-schema", text: "Standard Schema (~standard property) is a common interface — libraries accept any compliant schema" },
    { id: "choose", text: "Choose by bundle size, API style, and ecosystem — all three are viable; Standard Schema prevents lock-in" },
  ],

  misconceptions: [
    {
      id: "zod-only",
      belief: "Zod is the only real option for TypeScript validation",
      correction: "Valibot and ArkType are mature alternatives — Valibot is smaller, ArkType has a different API style. Standard Schema means libraries can accept any of them.",
    },
    {
      id: "standard-replaces",
      belief: "Standard Schema replaces Zod/Valibot — you use it instead of them",
      correction: "Standard Schema is an interface they IMPLEMENT, not a library itself. You still pick a schema library; Standard Schema just makes them interchangeable to consumers.",
    },
    {
      id: "bundle-matters", belief: "Bundle size never matters for schema libraries",
      correction: "For client-side validation, Zod's full bundle can be significant (~15kb gzipped). Valibot's modular design tree-shakes to only what you use — matters for frontend bundles.",
    },
  ],

  sections: [
    {
      id: "zod-deep",
      title: "Zod: the ecosystem standard",
      simpler:
        "Zod is the established choice — the most downloaded, best documented, and what most libraries support out of the box. It trades some bundle size for features and familiarity.",
      blocks: [
        text(
          "zod-1",
          `**Zod** (by Colin McDonnell) is the most widely adopted schema library:

\`\`\`ts
import { z } from "zod";

const UserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["admin", "user"]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

type User = z.infer<typeof UserSchema>;
\`\`\`

**Strengths**: mature ecosystem, every library supports it, comprehensive features (transforms, refinements, unions, discriminated unions, branded types via .brand()), excellent error messages, JSON Schema conversion (z.toJSONSchema in v4).

**Zod v4** (current major) improvements: faster parsing, smaller bundle, better TypeScript performance, new features like z.fromJSONSchema() and z.xor(). The API is largely compatible with v3.

**Bundle cost**: the full zod import is ~15kb gzipped — significant for client-side use. Zod 4 reduced this but it's still heavier than Valibot.

**When to choose Zod**: default choice for most projects — best docs, most examples, most library support. The bundle cost only matters for client-side validation of large schemas.`,
        ),
        {
          id: "zod-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `import { z } from "zod";

// discriminated union — tagged shapes
const EventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("click"), x: z.number(), y: z.number() }),
  z.object({ type: z.literal("scroll"), delta: z.number() }),
  z.object({ type: z.literal("key"), key: z.string() }),
]);

// transforms and refinements
const PasswordSchema = z.string()
  .min(8, "Too short")
  .regex(/[A-Z]/, "Needs uppercase")
  .regex(/[0-9]/, "Needs digit")
  .transform(s => s.trim());

// branded types — nominal at type level
const UserId = z.string().uuid().brand<"UserId">();
type UserId = z.infer<typeof UserId>;  // string & { __brand: "UserId" }

// JSON Schema interop (v4):
// const jsonSchema = z.toJSONSchema(UserSchema);`,
        },
        question(
          "q-zod-v4",
          "zod",
          "What does Zod v4 improve over v3?",
          {
            perf: "Faster parsing, smaller bundle, better TS performance, JSON Schema conversion",
            api: "Completely different API",
            types: "No types",
          },
          "perf",
          "v4 is a major upgrade in performance and features while keeping API compatibility — check the migration guide for breaking changes.",
        ),
        question(
          "q-zod-brand",
          "zod",
          "z.string().brand<'UserId'>() does what?",
          {
            nominal: "Creates a branded type — nominal typing at compile time, still a string at runtime",
            runtime: "Adds runtime brand check",
            unique: "Makes it unique",
          },
          "nominal",
          "Zod's .brand() creates phantom branded types — UserId and OrderId are both strings but incompatible, solving the ID mix-up problem.",
          { difficulty: 2 },
        ),
        realCase(
          "zod-case",
          "The form library that only speaks Zod",
          "A React form library only accepted Zod schemas. The team evaluated Valibot for bundle size but couldn't switch without forking the library.",
          "Stuck on Zod's ~15kb bundle for client-side validation they couldn't optimize away.",
          "Library hardcoded Zod schema types — no abstraction layer for other schema libraries.",
          "Standard Schema emerged as the common interface — newer versions of form libraries accept any StandardSchemaV1-compliant schema, including Valibot and ArkType.",
        ),
      ],
    },
    {
      id: "valibot-arktype",
      title: "Valibot and ArkType",
      simpler:
        "Valibot is Zod's lightweight cousin — modular functions instead of methods, tree-shakable to only what you use. ArkType takes a different approach: you write schemas that look like TypeScript types, and it morphs between them.",
      blocks: [
        text(
          "va-1",
          `**Valibot** — modular, tree-shakable, Standard Schema compliant:

\`\`\`ts
import * as v from "valibot";

const UserSchema = v.object({
  id: v.pipe(v.string(), v.uuid()),
  name: v.pipe(v.string(), v.minLength(1)),
  email: v.pipe(v.string(), v.email()),
  role: v.picklist(["admin", "user"]),
});

type User = v.InferOutput<typeof UserSchema>;
\`\`\`

Key differences from Zod:
- **Modular API**: \`v.object()\`, \`v.string()\`, \`v.pipe()\` — separate functions, not chained methods
- **Tree-shakable**: only imports what you use — much smaller bundle (~1-2kb for basic schemas vs Zod's ~15kb)
- **Standard Schema**: implements the spec natively
- **v1**: recently reached stable — the API is now settled

**ArkType** — type-syntax-driven, morphs and narrows:

\`\`\`ts
import { type } from "arktype";

const User = type({
  id: "string.uuid",
  name: "string >= 1",
  email: "string.email",
  role: "'admin' | 'user'",
});

type User = typeof User.infer;  // or User.infer
\`\`\`

ArkType's string-based DSL resembles TypeScript type syntax — \`"string >= 1"\`, \`"number % 2"\`, unions with \`|\`. It supports **morphs** (transforms during validation) and **narrow** (refinements). Also Standard Schema compliant.

**When to choose**: Valibot for bundle-sensitive client validation; ArkType for teams who prefer type-syntax schemas or need morphs; Zod for maximum ecosystem compatibility.`,
        ),
        {
          id: "va-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// Valibot — pipe-based composition
import * as v from "valibot";

const PasswordSchema = v.pipe(
  v.string(),
  v.minLength(8),
  v.regex(/[A-Z]/, "Needs uppercase"),
  v.regex(/[0-9]/, "Needs digit"),
  v.transform(s => s.trim()),
);

// safeParse — same result shape as Zod
const result = v.safeParse(PasswordSchema, input);
if (result.success) result.output;  // validated + transformed

// ArkType — morphs (transform during validation)
import { type } from "arktype";
const User = type({
  name: "string",
  age: "number >= 0",
  tags: "string[]",
}).pipe(data => ({ ...data, normalized: data.name.toLowerCase() }));`,
        },
        question(
          "q-valibot-size",
          "valibot",
          "Valibot's main advantage over Zod is...",
          {
            size: "Modular tree-shakable design — much smaller bundle for client-side use",
            speed: "It's faster",
            features: "More features",
          },
          "size",
          "Valibot's function-per-schema design means bundlers include only what you import — Zod's class-based approach bundles more.",
        ),
        question(
          "q-arktype",
          "arktype",
          "ArkType's schema syntax resembles...",
          {
            ts: "TypeScript type syntax — string-based DSL like \"string >= 1\" and \"'a' | 'b'\"",
            json: "JSON Schema",
            zod: "Zod's API",
          },
          "ts",
          "ArkType uses a type-expression DSL that looks like TypeScript — familiar to TS developers, supports morphs for transforms.",
          { difficulty: 2 },
        ),
        realCase(
          "va-case",
          "The mobile app that shipped Zod's weight",
          "A React Native app validated forms client-side with Zod. The bundle analyzer showed zod at 15kb gzipped — 8% of the JS bundle.",
          "App launch time suffered on low-end devices; the team wanted to reduce bundle size without losing type-safe validation.",
          "Zod's monolithic import included every validator even unused ones.",
          "Switching to Valibot's modular API let the bundler tree-shake unused validators — bundle dropped to ~2kb for the same schemas. Standard Schema compatibility meant the form library worked unchanged.",
        ),
      ],
    },
    {
      id: "standard-schema",
      title: "Standard Schema: the common interface",
      simpler:
        "Standard Schema is a USB port for validation libraries — any library that implements the ~standard interface can be plugged into any consumer that accepts it. Zod, Valibot, and ArkType all speak it.",
      blocks: [
        text(
          "ss-1",
          `**Standard Schema** is a specification (not a library) — a common interface for validation libraries:

\`\`\`ts
interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;         // "zod", "valibot", "arktype"
    readonly validate: (value: unknown) =>
      | { value: Output }
      | { issues: readonly StandardSchemaIssue[] };
    readonly types?: {
      readonly input: Input;
      readonly output: Output;
    };
  };
}
\`\`\`

Every compliant schema has a \`~standard\` property — a bit unusual (tilde prefix avoids naming conflicts). Libraries check for it:

\`\`\`ts
function acceptsAnySchema(schema: StandardSchemaV1) {
  const result = schema['~standard'].validate(data);
  if ('issues' in result) { /* handle errors */ }
  else { /* result.value is typed Output */ }
}
\`\`\`

**Who implements it**: Zod v4, Valibot v1, ArkType, and others (the spec was designed by their creators). Consumers: form libraries (React Hook Form, Formik adapters), tRPC, server frameworks — they accept \`StandardSchemaV1\` instead of hardcoding Zod types.

**The type extraction**: \`StandardSchemaV1['~standard']['types']\` carries input/output types — libraries infer types from any compliant schema without importing the specific library.

**Why it matters**: prevents vendor lock-in. A form library accepting Standard Schema works with Zod today, Valibot tomorrow, whatever comes next — the schema is interchangeable.`,
        ),
        {
          id: "ss-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `import type { StandardSchemaV1 } from "@standard-schema/spec";

// a library function accepting ANY compliant schema
function validateWith<T>(
  schema: StandardSchemaV1<unknown, T>,
  data: unknown,
): T {
  const result = schema['~standard'].validate(data);
  if ('issues' in result) {
    throw new Error(result.issues.map(i => i.message).join(", "));
  }
  return result.value;
}

// works with Zod:
// const user = validateWith(z.object({ name: z.string() }), data);

// works with Valibot:
// const user = validateWith(v.object({ name: v.string() }), data);

// works with ArkType:
// const user = validateWith(type({ name: "string" }), data);`,
        },
        question(
          "q-standard",
          "standard-schema",
          "Standard Schema is...",
          {
            spec: "A specification/interface (~standard property) that validation libraries implement — not a library itself",
            lib: "A validation library like Zod",
            runtime: "A runtime validator",
          },
          "spec",
          "It's an interface contract — Zod/Valibot/ArkType implement it; consumers accept any compliant schema.",
        ),
        question(
          "q-standard-benefit",
          "standard-schema",
          "Standard Schema prevents...",
          {
            lockin: "Vendor lock-in — libraries accept any compliant schema, not just Zod",
            bugs: "All bugs",
            types: "Type errors",
          },
          "lockin",
          "Form libraries and frameworks accepting StandardSchemaV1 work with Zod, Valibot, ArkType — interchangeable schemas.",
        ),
        realCase(
          "ss-case",
          "The migration that never happened",
          "A SaaS app used Zod everywhere. Bundle analysis showed validation was 12% of client JS. They wanted Valibot but every form component imported Zod types directly.",
          "Migration would require touching every form — months of work for a bundle optimization.",
          "Libraries hardcoded Zod schema types — no abstraction for swapping validators.",
          "Standard Schema adoption meant form libraries accepted ~standard — the team migrated schemas incrementally, swapping Zod for Valibot file-by-file without breaking consumers.",
        ),
      ],
    },
    {
      id: "choosing",
      title: "Choosing a schema library",
      simpler:
        "All three work. Zod for ecosystem and docs; Valibot for bundle size; ArkType for type-syntax preference. Standard Schema means you can switch later — the choice isn't permanent.",
      blocks: [
        text(
          "choose-1",
          `**Decision framework**:

| Factor | Zod | Valibot | ArkType |
|---|---|---|---|
| Bundle (full) | ~15kb gz | ~1-2kb used | ~10kb gz |
| API style | Chained methods | Modular functions | Type-syntax DSL |
| Tree-shaking | Limited | Excellent | Good |
| Ecosystem | Largest | Growing | Niche |
| Standard Schema | Yes (v4) | Yes (v1) | Yes |
| Docs/examples | Best | Good | Adequate |
| Morphs/transforms | Yes | Yes (pipe) | Native (first-class) |

**Choose Zod when**: maximum compatibility, best docs, most Stack Overflow answers, every library supports it. The default for most projects.

**Choose Valibot when**: client-side bundle size matters, you want tree-shaking, you prefer functional/modular style. Great for frontend-heavy apps.

**Choose ArkType when**: you like type-syntax schemas, need powerful morphs/narrows, want the most TypeScript-native feel.

**The escape hatch**: Standard Schema means consumers accept any compliant schema — if your library accepts \`StandardSchemaV1\`, users can bring Zod, Valibot, or ArkType. Design your APIs around the spec, not a vendor.

**Migration**: schemas aren't easily portable between libraries (different APIs) — but Standard Schema compatibility means consumers don't care which you picked. Choose once, commit, move on.`,
        ),
        {
          id: "choose-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// your library accepting Standard Schema — vendor-agnostic
import type { StandardSchemaV1 } from "@standard-schema/spec";

export function parseWith<T>(
  schema: StandardSchemaV1<unknown, T>,
  data: unknown,
): T {
  const result = schema['~standard'].validate(data);
  if ('issues' in result) throw new ValidationError(result.issues);
  return result.value;
}

// consumers use ANY compliant schema:
// parseWith(z.object({...}), data)     — Zod
// parseWith(v.object({...}), data)     — Valibot
// parseWith(type({...}), data)         — ArkType
// all type-check, all validate identically`,
        },
        question(
          "q-choose",
          "choose",
          "When is Valibot the better choice over Zod?",
          {
            bundle: "Client-side bundle size matters — Valibot tree-shakes to only used validators",
            always: "Always — it's better",
            never: "Never — Zod is better",
          },
          "bundle",
          "For frontend validation where every kb counts, Valibot's modular design wins. For backend or maximum compatibility, Zod's ecosystem dominates.",
        ),
        question(
          "q-standard-lockin",
          "standard-schema",
          "Standard Schema solves lock-in by...",
          {
            interface: "Providing a common interface libraries implement — consumers accept any compliant schema",
            wrapper: "Wrapping all libraries",
            convert: "Converting between schemas",
          },
          "interface",
          "It's an interface contract — your library accepts StandardSchemaV1, users bring any compliant schema.",
        ),
        realCase(
          "choose-case",
          "The library that picked wrong for its users",
          "An npm package hardcoded Zod types in its API. Users who preferred Valibot for bundle size couldn't use the package without pulling in all of Zod.",
          "The package had to maintain Zod-specific docs and types; users on Valibot wrote adapters.",
          "API types referenced Zod's specific schema types — vendor lock-in at the type level.",
          "Migrating the public API to StandardSchemaV1 let users pass any compliant schema — Zod, Valibot, ArkType all worked. The package became schema-agnostic.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Zod for most projects — best docs, ecosystem, library support",
      "Valibot for client-side bundle-sensitive validation — tree-shakes to used validators only",
      "ArkType for type-syntax preference or powerful morphs/narrows",
      "Standard Schema (~standard) for library APIs — accept any compliant schema",
      "z.infer / v.InferOutput / type.infer for deriving TS types from schemas",
    ],
    avoid: [
      "Hardcoding a specific library's types in public APIs — use Standard Schema",
      "Choosing based only on features — bundle size and ecosystem matter too",
      "Assuming schemas are portable between libraries — APIs differ; Standard Schema is the bridge",
      "Using Zod for client-side validation of large schemas without checking bundle impact",
    ],
  },

  explain: {
    prompt: "Compare Zod, Valibot, and ArkType — including Standard Schema's role and how to choose.",
    modelAnswer:
      "Zod is the ecosystem standard — most downloaded, best documented, supported by every library. Zod v4 improved performance and added JSON Schema conversion. Valibot is the lightweight alternative — modular function-per-schema API that's tree-shakable to only what's used (~1-2kb vs Zod's ~15kb for client bundles), now stable at v1. ArkType uses a TypeScript-like DSL ('string >= 1', 'number % 2') with first-class morphs for transforms during validation. All three implement Standard Schema — a specification (standardschema.dev) defining a ~standard property interface that libraries and consumers share. Standard Schema prevents vendor lock-in: form libraries, tRPC, and frameworks accept StandardSchemaV1, so users can bring Zod, Valibot, or ArkType interchangeably. Choose Zod for maximum compatibility and docs; Valibot for bundle-sensitive client validation; ArkType for type-syntax preference or morphs. Design your own library APIs around StandardSchemaV1 to stay vendor-agnostic.",
  },

  reviewQuestions: [
    reviewQuestion("r-zod", "zod", "Zod's main strength is...", { ecosystem: "Largest ecosystem, best docs, universal library support", size: "Smallest bundle", speed: "Fastest" }, "ecosystem", "The default choice for most projects."),
    reviewQuestion("r-valibot", "valibot", "Valibot's advantage is...", { size: "Tree-shakable modular design — much smaller bundles", features: "More features", speed: "Fastest" }, "size", "Function-per-schema means bundlers include only what's used."),
    reviewQuestion("r-arktype", "arktype", "ArkType schemas look like...", { ts: "TypeScript type syntax — 'string >= 1', unions with |", json: "JSON Schema", zod: "Zod methods" }, "ts", "Type-expression DSL familiar to TS developers."),
    reviewQuestion("r-standard", "standard-schema", "Standard Schema is...", { spec: "An interface spec (~standard property) libraries implement", lib: "A library", runtime: "Runtime code" }, "spec", "Common interface — not a library itself."),
    reviewQuestion("r-lockin", "standard-schema", "Standard Schema prevents...", { lockin: "Vendor lock-in — any compliant schema works with any consumer", bugs: "Bugs", types: "Type errors" }, "lockin", "Libraries accept StandardSchemaV1; schemas are interchangeable."),
    reviewQuestion("r-choose", "choose", "Choose Valibot when...", { bundle: "Client bundle size matters", always: "Always", never: "Never" }, "bundle", "Tree-shaking wins for frontend validation."),
  ],

  summary: [
    "Zod: ecosystem standard, best docs, ~15kb bundle",
    "Valibot: modular tree-shakable, ~1-2kb used, v1 stable",
    "ArkType: type-syntax DSL, first-class morphs",
    "Standard Schema (~standard): common interface preventing lock-in",
    "All three implement Standard Schema — schemas interchangeable",
    "Choose by bundle size, API style, ecosystem — not permanent",
  ],

  sources: [
    { label: "Zod documentation", url: "https://zod.dev/" },
    { label: "Valibot documentation", url: "https://valibot.dev/" },
    { label: "ArkType documentation", url: "https://arktype.io/" },
    { label: "Standard Schema specification", url: "https://standardschema.dev/" },
    { label: "Zod v4 release notes", url: "https://zod.dev/v4" },
  ],
};
