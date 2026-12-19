// Same shape as ts-object-types.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-tagged-unions",
  title: "Tagged unions, literal unions and satisfies",
  mystery: "The function took a 'shape' that could be a circle or a square. It checked for radius, found none, and crashed — because the union had a third member nobody had handled. The type knew about all three. Why didn't the compiler?",
  minutes: 40,
  lang: "ts",
  requires: ["ts-object-types"],

  shortAnswer:
    "A tagged union gives every variant a shared literal field, usually kind or type, so the compiler can narrow on it. Literal unions and as const describe fixed value sets without an enum's runtime object. satisfies checks a value against a type without widening its inferred type, which is how you keep config objects precise.",

  ideas: [
    { id: "tagged-union", text: "A discriminant field (kind/type/status) lets the compiler narrow a union to one variant" },
    { id: "exhaustive", text: "Switching on the tag with a never default makes missing variants a compile error" },
    { id: "literal-over-enum", text: "Literal unions give enum-like safety without emitting a runtime object" },
    { id: "as-const", text: "as const freezes an object's inferred types to their literal values" },
    { id: "satisfies", text: "satisfies checks a value against a type while keeping its narrower inferred type" },
  ],

  misconceptions: [
    {
      id: "enum-needed",
      belief: "you need an enum to get a fixed set of named values",
      correction: "A literal union like type Status = \"idle\" | \"loading\" gives the same autocomplete and checking with zero runtime code. Enums add a real object you may not need.",
    },
    {
      id: "satisfies-widens",
      belief: "satisfies works like a type annotation and widens the value's type",
      correction: "The opposite: `const c = {...} satisfies Config` keeps the literal inferred types (e.g. size: 2, not number) while still checking against Config.",
    },
    {
      id: "tagged-union",
      belief: "any shared field can discriminate a union",
      correction: "The discriminant must be a literal type (string/number/boolean literal or union of them) present in every variant with distinct values. Optional or wide-typed fields cannot narrow.",
    },
  ],

  sections: [
    {
      id: "tagged",
      title: "Tagged unions: one field, many shapes",
      simpler:
        "A union of shapes is a pile of mixed parts. A tag is the colored sticker on each box telling you which instructions to open — the compiler reads the sticker and only shows you the matching page.",
      blocks: [
        text(
          "tagged-1",
          `Model 'one of several shapes' as a union where **every variant has a shared literal field** — conventionally \`kind\`, \`type\` or \`status\`:

\`\`\`ts
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number }
  | { kind: "triangle"; base: number; height: number };
\`\`\`\`

Inside \`if (shape.kind === "circle")\`, TypeScript narrows \`shape\` to the circle variant: \`shape.radius\` is allowed, \`shape.side\` is an error. No casts, no guessing.

This pattern runs the product: API responses ({ status: "ok", data } | { status: "error", message }), Redux actions ({ type: "add" } | { type: "remove" }), form states, job queues. Anywhere code must handle 'one of N cases', a tag plus narrowing is the TypeScript idiom.`,
        ),
        {
          id: "tagged-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Result =
  | { status: "ok"; data: string }
  | { status: "error"; message: string };

function show(r: Result) {
  if (r.status === "ok") {
    console.log(r.data);      // ok: narrowed to the ok variant
    // console.log(r.message); // Error: Property 'message' does not exist
  } else {
    console.log(r.message);   // ok: narrowed to error
    // console.log(r.data);    // Error
  }
}

// discriminated unions also narrow in switch:
switch (r.status) {
  case "ok": return r.data.length;
  case "error": return r.message.length;
}`,
        },
        question(
          "q-narrow",
          "tagged-union",
          "After `if (shape.kind === \"circle\")`, what is the type of `shape` inside the block?",
          {
            circle: "Only the circle variant — radius is allowed, side is an error",
            all: "Still the whole union",
            any: "any",
          },
          "circle",
          "The literal tag lets the compiler eliminate every other variant.",
        ),
        question(
          "q-tag-rule",
          "tagged-union",
          "Which field can serve as a discriminant?",
          {
            literal: '{ kind: "a" | "b" } present in every variant',
            optional: "An optional field like note?: string",
            wide: "A field typed string in every variant",
          },
          "literal",
          "The tag must be a literal type with distinct values per variant; optional or wide fields cannot narrow.",
          { difficulty: 2 },
        ),
        realCase(
          "tagged-case",
          "The response handler that read .data on errors",
          "An API client typed responses as `{ data?: T; error?: string }` — both fields optional on one object.",
          "On error responses the code read data.items and crashed, because nothing forced a check that data exists when error is set.",
          "Optional fields describe 'maybe present', not 'exactly one of two states'. The type allowed { data, error } together and {} with neither.",
          "The type became a tagged union: { status: \"ok\"; data: T } | { status: \"error\"; message: string }. Impossible states stopped compiling.",
        ),
      ],
    },
    {
      id: "exhaustive",
      title: "Exhaustive checks with never",
      simpler:
        "A checklist where every box must be ticked. If someone adds a new item to the list, the last box — 'anything left?' — stops being empty, and the machine alarms.",
      blocks: [
        text(
          "exhaustive-1",
          `The tagged union's payoff: when you handle **every** variant, the leftover type is \`never\`. Pass it to a function that only accepts \`never\`, and the compiler proves your switch is complete:

\`\`\`ts
function assertNever(x: never): never {
  throw new Error("Unhandled: " + JSON.stringify(x));
}

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return Math.PI * s.radius ** 2;
    case "square": return s.side ** 2;
    case "triangle": return (s.base * s.height) / 2;
    default: return assertNever(s); // s is never here — all cases covered
  }
}
\`\`\`\`

Add a fourth variant to \`Shape\` and forget its case: \`s\` in default is no longer \`never\`, so \`assertNever(s)\` is a **compile error** pointing exactly at the missing branch. This is the standard trick for keeping big switches honest — Redux reducers, AST walkers, protocol handlers.`,
        ),
        {
          id: "exhaustive-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Action =
  | { type: "add"; text: string }
  | { type: "clear" };

function reducer(state: string[], action: Action): string[] {
  switch (action.type) {
    case "add": return [...state, action.text];
    case "clear": return [];
    default: return assertNever(action); // compile error if a variant is unhandled
  }
}

// someone adds | { type: "remove"; index: number } to Action
// -> 'Argument of type ... is not assignable to parameter of type never'
// the build fails until the case is written`,
        },
        question(
          "q-never-check",
          "exhaustive",
          "You add a variant to the union but forget its switch case. What does the compiler do?",
          {
            error: "Errors on assertNever(action): the leftover is no longer never",
            silent: "Nothing; default still runs",
            warn: "A lint warning",
          },
          "error",
          "Exhaustiveness is enforced by types: an unhandled variant keeps a real type, and never rejects it.",
        ),
        question(
          "q-if-chain",
          "exhaustive",
          "Why prefer switch + assertNever over an if/else chain for many variants?",
          {
            exhaust: "The never default catches forgotten variants at compile time; if/else chains fail silently",
            speed: "Switch is faster at run time",
            style: "It is only a style preference",
          },
          "exhaust",
          "if/else has no 'leftover' to check. The switch default gives the compiler a place to prove completeness.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "literals",
      title: "Literal unions vs enums",
      simpler:
        "An enum builds a little lookup table and ships it. A literal union just writes the allowed words on the door. Same bouncer, no table to maintain.",
      blocks: [
        text(
          "literals-1",
          `\`type Status = "idle" | "loading" | "done"\` gives you a fixed set of values with full autocomplete and checking — and emits **zero** JavaScript. An \`enum\` does the same job but generates a runtime object, which costs bundle size and can behave surprisingly (numeric enums accept any number, string enums are safer but still objects).

Modern TypeScript style prefers literal unions plus \`as const\` objects when you also want named values:

\`\`\`ts
const Status = { Idle: "idle", Loading: "loading", Done: "done" } as const;
type Status = (typeof Status)[keyof typeof Status];
// Status.Idle is "idle", and the type is the union of the three literals
\`\`\`

You get the enum's ergonomics (\`Status.Idle\`) and the literal union's purity (no runtime enum object beyond the const you wrote). Enums still appear in older codebases and some frameworks expect them, but new code rarely needs them.`,
        ),
        {
          id: "literals-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// literal union: no runtime output at all
type Status = "idle" | "loading" | "done";
let s: Status = "idle";
// s = "pending";  // Error: not in the union

// as const object: named access AND literal types
const HttpStatus = {
  Ok: 200,
  NotFound: 404,
  ServerError: 500,
} as const;
type Code = (typeof HttpStatus)[keyof typeof HttpStatus];
// Code = 200 | 404 | 500

// numeric enum accepts any number — a hole literal unions don't have:
enum N { A, B }
const n: N = 42 as N;   // compiles! enums are not sealed`,
        },
        question(
          "q-enum-hole",
          "literal-over-enum",
          "Why is `const n: N = 42 as N` (numeric enum) a problem literal unions avoid?",
          {
            open: "Numeric enums accept numbers outside their members; literal unions only allow listed values",
            size: "Enums are slower",
            types: "Literal unions cannot be compared",
          },
          "open",
          "A numeric enum's type is still number-ish at the edges; the union 'idle'|'loading'|'done' is sealed.",
        ),
        question(
          "q-asconst",
          "literal-over-enum",
          "What does `as const` do to `{ mode: \"dev\" }`?",
          {
            literal: "Infers mode as the literal \"dev\" instead of widening to string",
            freeze: "Freezes the object so it cannot be mutated at run time",
            readonly: "Makes the object deeply readonly at run time",
          },
          "literal",
          "as const narrows inferred types to literals and adds readonly — it is a type-level assertion, not Object.freeze.",
        ),
        realCase(
          "literals-case",
          "The enum that accepted 42",
          "A payment state used a numeric enum: Pending=0, Paid=1, Failed=2. State came from an API as a raw number.",
          "An API bug returned state=7. The code's switch had no case for it and silently treated the payment as unpaid, releasing goods.",
          "Numeric enums do not seal the value set: any number casts into the enum type, so 'impossible' states compiled.",
          "The state became a literal union of string values validated at the boundary, and an exhaustive switch with assertNever made unknown states a compile error.",
        ),
      ],
    },
    {
      id: "satisfies",
      title: "as const and satisfies for config",
      simpler:
        "satisfies is a bouncer who checks your ID but hands it back unchanged. A plain annotation is a bouncer who stamps 'adult' on your hand and loses the details.",
      blocks: [
        text(
          "satisfies-1",
          `Two tools keep literal types alive in real code:

**\`as const\`** asserts 'take these types literally': \`{ mode: "dev", retries: 3 } as const\` infers \`mode: "dev"\` and \`retries: 3\`, not \`string\` and \`number\`. Use it on const objects that act as lookup tables.

**\`satisfies\`** checks a value against a type **without** widening its inferred type:

\`\`\`ts
interface Config { mode: string; retries: number }

const c = { mode: "dev", retries: 3 } satisfies Config;
// c.mode is "dev" (literal!), c.retries is 3 — checked AND precise
\`\`\`

Compare \`const c: Config = {...}\`: same check, but \`c.mode\` is now typed \`string\` — the literal information is gone. satisfies gives you validation and precision in one expression, which is exactly what typed config objects need: catch typos against the interface, keep literal values for logic like \`if (mode === "dev")\`.`,
        ),
        {
          id: "satisfies-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Config {
  mode: "dev" | "prod";
  port: number;
}

// annotation: checked, but literals widen
const a: Config = { mode: "dev", port: 3000 };
// a.mode: "dev" | "prod" — you can't tell it was "dev"

// satisfies: checked AND keeps the literal
const c = { mode: "dev", port: 3000 } satisfies Config;
// c.mode: "dev" — precise for comparisons and autocomplete

// still catches errors:
// const bad = { mode: "staging", port: 3000 } satisfies Config;
// Error: Type '"staging"' is not assignable to type '"dev" | "prod"'`,
        },
        question(
          "q-satisfies",
          "satisfies",
          "How does `const c = { mode: \"dev\" } satisfies Config` differ from `const c: Config = { mode: \"dev\" }`?",
          {
            keep: "satisfies checks against Config but keeps mode's literal type \"dev\"",
            widen: "satisfies widens mode to string",
            skip: "satisfies skips the check",
          },
          "keep",
          "satisfies validates without erasing the narrower inferred type.",
        ),
        question(
          "q-config",
          "as-const",
          "You need a config object checked against an interface but with literal values preserved for `if (cfg.env === \"prod\")`. Which do you use?",
          {
            satisfies: "const cfg = {...} satisfies Config",
            annotate: "const cfg: Config = {...}",
            any: "const cfg: any = {...}",
          },
          "satisfies",
          "Only satisfies checks the shape and keeps env's literal type for the comparison.",
          { difficulty: 2 },
        ),
        realCase(
          "satisfies-case",
          "The config typo that shipped",
          "A deploy config was typed `const cfg: DeployConfig = JSON.parse(raw)`. A typo set env to \"prodution\".",
          "The deploy pipeline skipped the prod-only approval step, because the env check compared against \"prod\" and silently fell through to the dev path.",
          "The annotation had already widened env to string, and nothing validated the literal set at parse time.",
          "The parsed config now goes through a satisfies-checked schema with env as a literal union, so \"prodution\" fails before deploy.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Tagged unions for API responses, actions, form states — anywhere 'one of N cases' appears",
      "assertNever in the default branch of exhaustive switches",
      "Literal unions or as const objects instead of enums in new code",
      "satisfies for config objects and lookup tables that must be checked but stay literal",
    ],
    avoid: [
      "Optional-field unions like { data?: T; error?: string } when states are exclusive — use a tag",
      "Enums when a literal union gives the same safety with no runtime object",
      "Type annotations where satisfies would preserve literal types you need",
    ],
  },

  explain: {
    prompt: "How does a tagged union let the compiler narrow types, how do you make a switch exhaustive, and what do as const and satisfies each do?",
    modelAnswer:
      "A tagged union gives every variant a shared literal field like kind or status, so checking that field narrows the union to one variant and the compiler allows only that variant's members. Handling every variant in a switch leaves never in the default branch, and passing it to an assertNever(x: never) function turns a forgotten case into a compile error. Literal unions and as const objects give enum-like fixed value sets without emitting an enum object — and numeric enums are not even sealed against out-of-range numbers. as const freezes inferred types to literals, while satisfies checks a value against a type without widening its inferred type, which is ideal for config objects that need both validation and literal precision.",
  },

  reviewQuestions: [
    reviewQuestion("r-tag", "tagged-union", "What makes a union 'tagged' or discriminated?", { literal: "Every variant shares a literal-typed field with distinct values", optional: "Any shared optional field", name: "The variants have different names" }, "literal", "A literal discriminant like kind: \"a\" | \"b\" lets the compiler narrow."),
    reviewQuestion("r-exhaust", "exhaustive", "What does assertNever(x) in a switch default prove?", { complete: "Every union variant is handled; a missing one is a compile error", runtime: "The default never runs", style: "Nothing; it is decorative" }, "complete", "The leftover must be never; an unhandled variant keeps a real type."),
    reviewQuestion("r-enum", "literal-over-enum", "What is a hole in numeric enums that literal unions avoid?", { open: "Any number can be cast into the enum type", size: "Enums are larger", slow: "Enums are slower" }, "open", "Literal unions only allow the listed values."),
    reviewQuestion("r-asconst", "literal-over-enum", "as const on { mode: \"dev\" } changes the inferred type to...", { literal: "mode: \"dev\" (literal) plus readonly", string: "mode: string", frozen: "A frozen object at run time" }, "literal", "It narrows inference to literals; it does not call Object.freeze."),
    reviewQuestion("r-satisfies", "satisfies", "satisfies differs from a type annotation because it...", { keep: "Checks the type but keeps the narrower inferred type", widen: "Widens literals to their base types", skip: "Skips checking entirely" }, "keep", "You get validation and literal precision together."),
    reviewQuestion("r-optional", "tagged-union", "Why is { data?: T; error?: string } weaker than a tagged union for API results?", { states: "It allows impossible combinations and misses the exclusive-state guarantee", verbose: "It is just longer to write", old: "It is older syntax" }, "states", "Optional fields permit {data,error} and {}; a tag makes states exclusive and narrowable."),
  ],

  summary: [
    "A literal tag field (kind/status/type) makes a union discriminated and narrowable",
    "assertNever in a switch default turns forgotten variants into compile errors",
    "Literal unions beat enums for fixed value sets; numeric enums are not sealed",
    "as const freezes inferred types to literals",
    "satisfies checks a value without widening its inferred type",
    "Optional-field unions allow impossible states; tags make them exclusive",
  ],

  sources: [
    { label: "TypeScript Handbook: Unions and Discriminated Unions", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions" },
    { label: "TypeScript Handbook: Literal Types", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#literal-types" },
    { label: "TypeScript Handbook: as const", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-4.html#const-assertions" },
    { label: "TypeScript Handbook: satisfies operator", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html#the-satisfies-operator" },
    { label: "TypeScript docs: Enums", url: "https://www.typescriptlang.org/docs/handbook/enums.html" },
  ],
};
