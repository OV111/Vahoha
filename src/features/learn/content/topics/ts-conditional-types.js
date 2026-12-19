// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-conditional-types",
  title: "Conditional types and infer",
  mystery: "A helper needed to accept either a User or a Promise<User> and always hand back a Promise<User>. The signature looked simple — but writing it without conditional types meant two overloads that still missed edge cases. One type expression replaced all of them. What was it?",
  minutes: 50,
  lang: "ts",
  requires: ["ts-mapped-types", "ts-generics", "ts-utility-types"],

  shortAnswer:
    "Conditional types `T extends U ? X : Y` pick a branch by assignability, and they distribute over unions when T is a naked type parameter — turning `A | B` into `f(A) | f(B)`. The `infer` keyword captures a matched piece of a type so you can reuse it, which is how Awaited, ReturnType and custom 'unwrap the promise' types work.",

  ideas: [
    { id: "conditional-syntax", text: "T extends U ? X : Y selects X when T is assignable to U, else Y" },
    { id: "distributive", text: "A naked type parameter on the left distributes: the conditional applies per union member" },
    { id: "infer", text: "infer K binds a matched sub-type inside the extends clause for reuse in the true branch" },
    { id: "naked-vs-wrapped", text: "Wrapping T in a tuple [T] stops distribution; this is the standard opt-out" },
    { id: "built-ins-use-it", text: "Awaited, ReturnType, Exclude and Extract are conditional types" },
  ],

  misconceptions: [
    {
      id: "conditional-runtime",
      belief: "Conditional types choose branches at runtime",
      correction: "They are resolved entirely at compile time. `T extends U ? X : Y` is a type-level if — no code runs, and the result is whichever branch type matched.",
    },
    {
      id: "infer-guesses",
      belief: "infer extracts whatever type you want from any type",
      correction: "infer only binds what the extends pattern structurally matches. `T extends Promise<infer U>` works because Promise has that shape; on a non-matching type the whole conditional falls to the false branch.",
    },
    {
      id: "distribution-always",
      belief: "Conditional types always distribute over unions",
      correction: "Only when the checked type is a naked type parameter. `[T] extends [U]` or `T & {}` wrappers disable distribution — sometimes intentionally.",
    },
  ],

  sections: [
    {
      id: "syntax",
      title: "The conditional type syntax",
      simpler:
        "A conditional type is a fork in the road at compile time: 'if this type fits that shape, the answer is X; otherwise it's Y.' The compiler evaluates it once, per type argument.",
      blocks: [
        text(
          "cond-1",
          `The syntax is \`T extends U ? X : Y\`:

\`\`\`ts
type IsString<T> = T extends string ? "yes" : "no";

type A = IsString<string>;   // "yes"
type B = IsString<number>;   // "no"
\`\`\`

\`extends\` here means **assignability**, not identity — \`IsString<"hi">\` is also \`"yes"\` because the literal \`"hi"\` is assignable to \`string\`.

Conditional types can nest and appear anywhere a type is expected — return types, object fields, type arguments. They are the engine behind most advanced utility types.

\`\`\`ts
type ToArray<T> = T extends any[] ? T : T[];
type X = ToArray<string>;        // string[]
type Y = ToArray<number[]>;      // number[] (already an array)
\`\`\``,
        ),
        {
          id: "cond-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// unwrap one promise layer — like Awaited but shallow
type Unwrap<T> = T extends Promise<infer U> ? U : T;

type A = Unwrap<Promise<number>>;  // number
type B = Unwrap<string>;            // string (not a promise — unchanged)

// 'is this an array?' guard at the type level
type Element<T> = T extends (infer E)[] ? E : never;
type Nums = Element<number[]>;      // number
type Nope = Element<string>;        // never`,
        },
        question(
          "q-extends",
          "conditional-syntax",
          "In `T extends U ? X : Y`, what does extends check?",
          {
            assignable: "Whether T is assignable to U",
            equal: "Whether T and U are identical",
            subtype: "Whether T is a strict subtype of U",
          },
          "assignable",
          "extends in conditional types means assignability — literals pass their base types.",
        ),
        question(
          "q-literal",
          "conditional-syntax",
          "`IsString<\"hi\">` where IsString<T> = T extends string ? \"yes\" : \"no\" gives...",
          {
            yes: '"yes" — "hi" is assignable to string',
            no: '"no" — not exactly string',
            lit: '"hi"',
          },
          "yes",
          "Assignability, not equality: the literal \"hi\" extends string.",
        ),
        realCase(
          "cond-case",
          "The API client that couldn't accept both",
          "A data-fetching helper needed to accept `User` or `Promise<User>` and always return `Promise<User>` — normalizing sync and async sources.",
          "The first version typed the param as `User | Promise<User>` but the return depended on which branch — callers couldn't tell without overloads.",
          "No way to express 'return type depends on input type' with plain generics.",
          "`function fetch<T>(x: T | Promise<T>): Promise<T>` plus a conditional `T extends Promise<infer U> ? U : T` normalized the inner type — one signature handled both.",
        ),
      ],
    },
    {
      id: "distributive",
      title: "Distributive conditional types",
      simpler:
        "When the type being tested is a union, the conditional 'splits' — it runs once per member and unions the results back together. Like a mail sorter that processes each letter separately instead of the whole pile.",
      blocks: [
        text(
          "dist-1",
          `When the left side of \`extends\` is a **naked type parameter** and its argument is a union, the conditional **distributes**: it evaluates once per union member and unions the results.

\`\`\`ts
type ToArray<T> = T extends any[] ? T : T[];

type R = ToArray<string | number>;
// distributes: ToArray<string> | ToArray<number>
// = string[] | number[]   (NOT (string|number)[])
\`\`\`

This is why \`Exclude\` works:

\`\`\`ts
type Exclude<T, U> = T extends U ? never : T;
// Exclude<"a"|"b"|"c", "a"> → "b"|"c" — each member tested separately
\`\`\`

**Opt out** by wrapping T in a tuple: \`[T] extends [U] ? ...\` treats the union as one type. Use it when you want 'is the whole union assignable', not per-member answers.

\`\`\`ts
type AllStrings<T> = [T] extends [string] ? true : false;
type X = AllStrings<string | number>; // false — the UNION isn't all strings
\`\`\``,
        ),
        {
          id: "dist-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type ToArray<T> = T extends any[] ? T : T[];

// distributive: union members handled separately
type A = ToArray<string | number[]>;
// string[] | number[]  — each member got its own branch

// non-distributive: whole union tested at once
type IsAllArrays<T> = [T] extends [any[]] ? true : false;
type B = IsAllArrays<string[] | number[]>; // true
type C = IsAllArrays<string[] | number>;  // false — number isn't an array`,
        },
        question(
          "q-distribute",
          "distributive",
          "`ToArray<string | number>` where ToArray<T> = T extends any[] ? T : T[] gives...",
          {
            sep: "string[] | number[] — distributes over the union",
            whole: "(string | number)[]",
            arr: "(string | number[])",
          },
          "sep",
          "Naked T distributes: each union member is tested separately and results unioned.",
          { difficulty: 2 },
        ),
        question(
          "q-optout",
          "distributive",
          "How do you stop a conditional type from distributing?",
          {
            tuple: "Wrap T in a tuple: [T] extends [U]",
            paren: "Add parentheses around T",
            keyof: "Use keyof T",
          },
          "tuple",
          "[T] makes T no longer a naked type parameter, so the union is tested as a whole.",
        ),
        realCase(
          "dist-case",
          "The flatten that flattened too much",
          "A type `Flatten<T> = T extends any[] ? Flatten<T[number]> : T` was applied to `string[] | number[]`.",
          "The result came out as a flat `string | number` union instead of the expected per-member handling — downstream code indexing by member type broke.",
          "Distribution split the union before Flatten could recurse per member, mixing element types across branches.",
          "Wrapping the check as `[T] extends [any[]]` (or restructuring with infer) controlled distribution so each array type flattened independently.",
        ),
      ],
    },
    {
      id: "infer",
      title: "The infer keyword",
      simpler:
        "`infer` is a capture variable: when the extends pattern matches a shape, infer names the piece you want to reuse — like 'whatever fills this slot, call it U and let me use U on the other side.'",
      blocks: [
        text(
          "infer-1",
          `Inside the \`extends\` clause, \`infer Name\` **captures** a matched type:

\`\`\`ts
type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;
// for Promise<User>: U binds to User, result is User
\`\`\`

\`infer\` only works **inside** the extends pattern — you can't infer in the true/false branches. Multiple infers are allowed:

\`\`\`ts
type Args<F> = F extends (...args: infer A) => unknown ? A : never;
// captures the parameter tuple

type Return<F> = F extends (...args: any[]) => infer R ? R : never;
// captures the return type — this is literally ReturnType
\`\`\`

\`infer\` respects **structure**: \`T extends { data: infer D }\` captures the data field's type. It fails (false branch) when the shape doesn't match — that's the point.

This is how \`Awaited\` recursively unwraps nested promises and how \`Parameters\`, \`ReturnType\`, \`InstanceType\` are all built.`,
        ),
        {
          id: "infer-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// capture element type of an array
type Element<T> = T extends (infer E)[] ? E : never;
type Nums = Element<number[]>;   // number

// capture BOTH key and value of a Record-like object
type Entries<T> = {
  [K in keyof T]: T[K] extends infer V ? [K, V] : never
}[keyof T];
// turns { a: 1; b: "x" } into ["a", 1] | ["b", "x"]

// capture first arg of a function
type FirstArg<F> = F extends (first: infer A, ...rest: any[]) => unknown ? A : never;
// save(id: number, data: User) → number`,
        },
        question(
          "q-infer-where",
          "infer",
          "Where can `infer` appear?",
          {
            extends: "Only inside the extends clause of a conditional type",
            anywhere: "Anywhere a type is expected",
            return: "Only in return types",
          },
          "extends",
          "infer binds pattern variables in the extends check; it has no meaning elsewhere.",
        ),
        question(
          "q-multi-infer",
          "infer",
          "`F extends (a: infer A, b: infer B) => infer R ? [A, B, R] : never` on `(x: string, y: number) => boolean` gives...",
          {
            tuple: "[string, number, boolean]",
            never: "never",
            partial: "[string, number]",
          },
          "tuple",
          "Multiple infers capture each position; the true branch reassembles them.",
          { difficulty: 2 },
        ),
        realCase(
          "infer-case",
          "The logger that lost its arguments",
          "A generic `log(fn)` wrapper needed to preserve fn's parameter types for a typed call-log, but the author could only get the return type.",
          "Logged calls showed return types but argument types degraded to unknown — the audit trail couldn't reconstruct what was passed.",
          "ReturnType was easy; capturing Parameters needed infer inside an extends pattern the author hadn't used.",
          "`F extends (...args: infer A) => infer R ? { args: A; result: R } : never` captured both — the wrapper stored a fully typed call record.",
        ),
      ],
    },
    {
      id: "builtins",
      title: "How the built-ins use conditionals",
      simpler:
        "Every 'smart' utility type you have used — Awaited, ReturnType, Exclude — is a conditional type wearing a friendly name. Reading them teaches you the pattern.",
      blocks: [
        text(
          "builtins-1",
          `The standard library's hardest utilities are conditional types:

\`\`\`ts
type Awaited<T> =
  T extends null | undefined ? T
  : T extends object & { then(onfulfilled: infer F): any }
    ? F extends (value: infer V, ...args: any) => any
      ? Awaited<V>
      : never
  : T;
\`\`\`

It checks 'is this thenable?', captures the fulfillment callback's value type with \`infer V\`, and **recurses** — that's how \`Promise<Promise<User>>\` unwraps fully.

\`\`\`ts
type ReturnType<T extends (...args: any) => any> =
  T extends (...args: any) => infer R ? R : any;
\`\`\`

\`Exclude\` and \`Extract\` are one-line distributive conditionals (seen earlier). \`NonNullable\` is \`T extends null | undefined ? never : T\`.

The pattern to remember: **match a shape with extends, capture pieces with infer, recurse for nesting, distribute over unions by default**. Master these four moves and you can write any utility type the library ships — and your own.`,
        ),
        {
          id: "builtins-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// your own mini-Awaited: unwrap nested promises
type DeepAwaited<T> = T extends Promise<infer U> ? DeepAwaited<U> : T;

type A = DeepAwaited<Promise<Promise<string>>>; // string

// 'did this succeed?' result unwrapper
type Ok<T> = T extends { ok: true; value: infer V } ? V
           : T extends { ok: false; error: infer E } ? never
           : never;
type Val = Ok<{ ok: true; value: number }>; // number`,
        },
        question(
          "q-recursion",
          "built-ins-use-it",
          "How does Awaited unwrap Promise<Promise<User>>?",
          {
            recurse: "It captures the inner type with infer and recurses until no promise remains",
            once: "It only removes one layer",
            any: "It returns any",
          },
          "recurse",
          "The true branch calls Awaited again on the inferred inner type — recursion handles arbitrary nesting.",
        ),
        question(
          "q-nonnullable",
          "built-ins-use-it",
          "NonNullable<T> is essentially...",
          {
            cond: "T extends null | undefined ? never : T",
            omit: "Omit<T, null | undefined>",
            union: "T | {}",
          },
          "cond",
          "It's a distributive conditional that maps null/undefined members to never.",
        ),
        realCase(
          "builtins-case",
          "The type that couldn't see through the wrapper",
          "A codebase wrapped every API response in { data, error } envelopes. Utility types like Awaited worked on the raw promise but not the envelope.",
          "Devs wrote manual unwrapping everywhere; one missed spot produced `Envelope<User>` where `User` was expected.",
          "Awaited only sees thenables — it can't know about the project's envelope convention.",
          "A custom conditional `UnwrapEnvelope<T> = T extends { data: infer D } ? D : T` composed with Awaited gave fully-typed unwrapped results.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Conditional types when a type's shape depends on another type's properties",
      "infer to capture function params, return types, array elements, promise payloads",
      "Distributive conditionals (naked T) for per-union-member logic — Exclude/Extract style",
      "[T] extends [U] when you need whole-union checking instead of distribution",
      "Recursion (Awaited-style) for arbitrarily nested types",
    ],
    avoid: [
      "Expecting runtime behavior — conditionals resolve at compile time only",
      "infer outside the extends clause — it only binds in the pattern",
      "Deeply nested ternaries when a mapped type or overload would read better",
    ],
  },

  explain: {
    prompt: "Explain conditional types, distribution, and infer — including how to opt out of distribution and how built-ins like Awaited work.",
    modelAnswer:
      "`T extends U ? X : Y` is a compile-time if on assignability: when T is assignable to U the result is X, else Y. If T is a naked type parameter instantiated with a union, the conditional distributes — it evaluates per member and unions the results (that's how Exclude removes members one by one). Wrapping T as `[T]` opts out and tests the union as a whole. `infer Name` inside the extends pattern captures a matched sub-type for reuse in the true branch — `T extends Promise<infer U> ? U : T` unwraps a promise, and multiple infers capture tuples, elements and return types. infer only binds within the extends clause and fails to the false branch when the shape doesn't match. Awaited works by matching the thenable shape, inferring the fulfillment value, and recursing — so Promise<Promise<User>> fully unwraps. ReturnType, Parameters, Exclude, Extract and NonNullable are all one-line conditional types; the four moves to remember are match-with-extends, capture-with-infer, distribute-by-default, recurse-for-nesting.",
  },

  reviewQuestions: [
    reviewQuestion("r-syntax", "conditional-syntax", "`T extends U ? X : Y` picks X when...", { assignable: "T is assignable to U", equal: "T equals U exactly", never: "T is never" }, "assignable", "extends means assignability in conditional types."),
    reviewQuestion("r-dist", "distributive", "ToArray<string | number> distributes because...", { naked: "T is a naked type param on the left of extends", union: "The result is a union", generic: "T is generic" }, "naked", "Naked T + union argument = per-member evaluation."),
    reviewQuestion("r-optout", "distributive", "To test a whole union without distribution, write...", { tuple: "[T] extends [U]", paren: "(T) extends U", keyof: "keyof T extends U" }, "tuple", "Wrapping in a tuple makes T non-naked."),
    reviewQuestion("r-infer", "infer", "infer can appear...", { extends: "Only inside an extends pattern", anywhere: "Anywhere", branch: "In the true branch" }, "extends", "It binds variables in the pattern being matched."),
    reviewQuestion("r-multi", "infer", "Multiple infer keywords in one extends clause...", { yes: "Each captures its position independently", no: "Only the first works", last: "Only the last works" }, "yes", "You can capture args, return and elements together."),
    reviewQuestion("r-awaited", "built-ins-use-it", "Awaited unwraps nested promises by...", { recurse: "Recursing on the inferred inner type", once: "Removing one layer", cast: "Using a cast" }, "recurse", "The true branch calls Awaited again until no thenable remains."),
  ],

  summary: [
    "T extends U ? X : Y is a compile-time if on assignability",
    "Naked type parameters distribute over unions; [T] opts out",
    "infer captures matched sub-types inside the extends pattern only",
    "Multiple infers capture tuples, elements, args and return types",
    "Awaited/ReturnType/Exclude/Extract are conditional types",
    "Match shape, capture with infer, distribute by default, recurse for nesting",
  ],

  sources: [
    { label: "TypeScript Handbook: Conditional Types", url: "https://www.typescriptlang.org/docs/handbook/2/conditional-types.html" },
    { label: "TypeScript docs: Utility Types (Awaited, ReturnType)", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html" },
    { label: "TypeScript docs: TypeScript 4.1 template literal types", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-1.html" },
  ],
};
