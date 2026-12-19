// Same shape as ts-generics.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-keyof-indexed",
  title: "keyof, indexed access, const type parameters and NoInfer",
  mystery: "The helper accepted any key — including ones the object doesn't have. It compiled, returned undefined at run time, and the caller only found out in production. keyof existed the whole time. Why wasn't it used?",
  minutes: 40,
  lang: "ts",
  requires: ["ts-object-types", "ts-generics"],

  shortAnswer:
    "keyof T produces the union of T's keys, and T[K] reads the value type for a given key — together they let generic functions stay precise about which property they touch. A const type parameter (const T) preserves literal inference for generic arguments, and NoInfer<T> blocks inference at a position so the compiler solves T elsewhere.",

  ideas: [
    { id: "keyof-union", text: "keyof T is the union of T's key names as string literals" },
    { id: "indexed-access", text: "T[K] resolves to the value type of key K, computed per call" },
    { id: "generic-accessor", text: "K extends keyof T ties a generic key parameter to the object's real keys" },
    { id: "const-type-param", text: "const T preserves literal inference (as const) inside generics" },
    { id: "noinfer", text: "NoInfer<T> stops the compiler from inferring T at that position" },
  ],

  misconceptions: [
    {
      id: "keyof-runtime",
      belief: "keyof exists at run time like Object.keys",
      correction: "keyof is a type operator only — it produces a union of key names for the checker. At run time you still use Object.keys or for...in.",
    },
    {
      id: "indexed-always-safe",
      belief: "T[K] proves the key exists on every value of type T",
      correction: "T[K] describes the type when K is present; it does not check presence at run time. Optional keys still yield undefined, and index signatures can miss.",
    },
    {
      id: "const-freezes",
      belief: "const T makes the argument itself readonly at run time",
      correction: "const T only changes inference: literals keep their literal types instead of widening. It has zero runtime effect.",
    },
  ],

  sections: [
    {
      id: "keyof",
      title: "keyof: keys as a type",
      simpler:
        "keyof is the index tabs on a filing cabinet, printed as a list. You can point at any tab name; the cabinet only has the tabs it actually has.",
      blocks: [
        text(
          "keyof-1",
          `\`keyof T\` yields the union of T's **own keys** as string literals:

\`\`\`ts
interface User { id: number; name: string; email?: string }
type Keys = keyof User;   // "id" | "name" | "email"
\`\`\`\`

It is a **type-level** operator — nothing is emitted. Its power shows up in generics: constrain a key parameter to \`keyof T\` and the compiler only accepts real property names:

\`\`\`ts
function get<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

get(user, "name");  // ok — "name" is a key of User
get(user, "nope");  // Error: '"nope"' is not assignable to 'keyof User'
\`\`\`\`

The return type \`T[K]\` is **indexed access**: it resolves to the value type of that key. \`get(user, "name")\` returns \`string\`, \`get(user, "id")\` returns \`number\` — the type follows the key argument exactly. This pair (keyof + indexed access) is the foundation of every precise accessor, pick/omit helper and form library.`,
        ),
        {
          id: "keyof-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface User { id: number; name: string; email?: string }

type Keys = keyof User;                    // "id" | "name" | "email"
type IdType = User["id"];                  // number — direct indexed access
type NameType = User[keyof User];          // string | number | undefined (all values)

function set<T, K extends keyof T>(obj: T, key: K, value: T[K]): void {
  obj[key] = value;                        // value type matches the key's type
}

set(user, "id", 42);        // ok: T["id"] is number
set(user, "name", "Ada");   // ok: T["name"] is string
// set(user, "id", "42");   // Error: string is not assignable to number
// set(user, "nope", 1);     // Error: 'nope' is not a key of User`,
        },
        question(
          "q-keyof-type",
          "keyof-union",
          "For `interface U { a: 1; b: 2 }`, what is `keyof U`?",
          {
            keys: '"a" | "b"',
            vals: "1 | 2",
            obj: "{ a: 1; b: 2 }",
          },
          "keys",
          "keyof yields the key names, not the value types.",
        ),
        question(
          "q-indexed",
          "indexed-access",
          "In `get(user, \"email\")` where email is `string | undefined`, what is the return type?",
          {
            undef: "string | undefined — indexed access preserves optionality",
            string: "string",
            any: "any",
          },
          "undef",
          "T[K] resolves to the declared type of that property, including undefined for optional keys.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "generic-key",
      title: "Generic accessors with keyof",
      simpler:
        "A locksmith whose keyring only holds keys that fit this door. K extends keyof T means the caller can only pass keys the object actually has — the compiler checks the keyring.",
      blocks: [
        text(
          "generic-key-1",
          `The canonical pattern ties three generics together:

\`\`\`ts
function get<T, K extends keyof T>(obj: T, key: K): T[K]
function set<T, K extends keyof T>(obj: T, key: K, value: T[K]): void
function has<T, K extends keyof T>(obj: T, key: K): obj is T & Record<K, unknown>
\`\`\`

- \`T\` is the object type, inferred from the first argument.
- \`K\` is constrained to \`keyof T\` — only real keys compile.
- \`T[K]\` makes the value type follow the key: \`get(user, "name")\` is \`string\`, \`get(user, "id")\` is \`number\`.

This is how libraries type their APIs: \`form.setValue("email", ...))\` only accepts fields the form actually has, and \`lodash.get\`-style helpers return exact property types. Without keyof, every accessor degenerates to \`any\` or \`string\` keys with \`undefined\` everywhere.`,
        ),
        {
          id: "generic-key-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Profile {
  name: string;
  age: number;
  tags: string[];
}

function get<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const p: Profile = { name: "Ada", age: 36, tags: [] };

const n = get(p, "name");   // string
const a = get(p, "age");    // number
const t = get(p, "tags");   // string[]
// const bad = get(p, "email"); // Error: '"email"' is not assignable to 'keyof Profile'

// keyof also enumerates for loops over known keys:
function keysOf<T extends object>(obj: T): (keyof T)[] {
  return Object.keys(obj) as (keyof T)[];
}`,
        },
        question(
          "q-get",
          "generic-accessor",
          "What is the return type of `get(p, \"age\")` for the Profile above?",
          {
            number: "number — T[K] resolves per call",
            union: "string | number | string[]",
            any: "any",
          },
          "number",
          "Indexed access computes the exact property type for the literal key passed.",
        ),
        question(
          "q-bad-key",
          "generic-accessor",
          "Why does `get(p, \"email\")` fail to compile?",
          {
            keyof: "K is constrained to keyof Profile, and 'email' is not a key",
            runtime: "It would return undefined at run time",
            optional: "email is not optional",
          },
          "keyof",
          "The constraint limits K to the union of real keys; unknown keys are rejected at compile time.",
        ),
        realCase(
          "generic-key-case",
          "The form field that didn't exist",
          "A settings form used setValue(path, value) typed (path: string, value: any). A typo wrote 'notifcations.enabled' instead of 'notifications.enabled'.",
          "The value was written to a path no field read; the setting silently never applied, and QA could not reproduce it because the API returned 200.",
          "string keys plus any values meant the compiler had no idea which fields existed or what type each took.",
          "setValue became setValue<K extends keyof Settings>(key: K, value: Settings[K]). The typo became a compile error and each field's value type was enforced.",
        ),
      ],
    },
    {
      id: "const-param",
      title: "const type parameters",
      simpler:
        "Normally the compiler widens your literals to their base types, like a bouncer stamping 'string' on your ID instead of reading it. const T makes it read the ID.",
      blocks: [
        text(
          "constparam-1",
          `Generic inference usually **widens** literals: \`function f<T>(x: T)\` called with \`f("dev")\` infers \`T = string\`, not \`"dev"\`. Sometimes you want the literal kept — for lookup tables, config objects, route maps.

TypeScript 5.0 added **const type parameters**: declare \`<const T>\` and inference behaves as if every argument were \`as const\`:

\`\`\`ts
function tuple<T extends readonly unknown[]>(...args: T): T { return args; }

const a = tuple(1, "two", true);        // (number | string | boolean)[] widened

function tupleConst<const T extends readonly unknown[]>(...args: T): T { return args; }
const b = tupleConst(1, "two", true);   // readonly [1, "two", true] — literals kept
\`\`\`\`

The practical use: APIs that return objects keyed by literal values, or accept config that must keep \`"dev" | "prod"\` distinctions instead of collapsing to \`string\`. It is \`as const\` applied automatically at inference time — no runtime effect.`,
        ),
        {
          id: "constparam-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function makeRoute<T extends string>(path: T) {
  return { path, methods: ["GET"] as const };
}
const r = makeRoute("/users/:id");
// r.path: string — the literal was widened

function makeRouteConst<const T extends string>(path: T) {
  return { path, methods: ["GET"] as const };
}
const rc = makeRouteConst("/users/:id");
// rc.path: "/users/:id" — literal preserved

// for object arguments, const T keeps nested literals too:
function configure<const T extends object>(cfg: T): T { return cfg; }
const c = configure({ mode: "dev", retries: 3 });
// c.mode: "dev", c.retries: 3 — not string/number`,
        },
        question(
          "q-const",
          "const-type-param",
          "What does `<const T>` change about inference?",
          {
            literals: "Literals keep their literal types instead of widening to string/number",
            readonly: "Makes the argument deeply readonly at run time",
            freeze: "Freezes the object permanently",
          },
          "literals",
          "const T applies as-const inference: \"dev\" stays \"dev\", 3 stays 3.",
        ),
        question(
          "q-when-const",
          "const-type-param",
          "When do you need const T?",
          {
            literal: "When downstream code must distinguish literal values, like route paths or config modes",
            always: "Always; it is strictly better",
            never: "Never; as const on the argument does the same",
          },
          "literal",
          "Use it when the literal-ness matters to the type. For one-off literals, as const on the value works too — const T automates it inside generics.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "noinfer",
      title: "NoInfer: blocking inference",
      simpler:
        "Two people shout answers at the same quiz question. Normally the compiler takes the first shout. NoInfer puts tape over that spot so only the intended source counts.",
      blocks: [
        text(
          "noinfer-1",
          `Sometimes a type parameter appears in **two** argument positions, and inference pulls conflicting answers:

\`\`\`ts
function assign<T>(target: T, source: T): T { return source; }
assign({ a: 1 }, { a: 1, b: 2 }); // T inferred from both — messy union or error
\`\`\`\`

\`NoInfer<T>\` (built-in since TS 5.4) blocks inference at that position, so T is solved **only** from the other argument:

\`\`\`ts
function copy<T>(target: NoInfer<T>, source: T): T { return source; }
// T comes only from source; target just has to be compatible
\`\`\`\`

The canonical use: functions like \`Array.prototype.find\` style helpers, or 'update this object with partial data' where the object's type should come from one argument and the patch from another. It is inference control — telling the compiler which argument is the source of truth for T.`,
        ),
        {
          id: "noinfer-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Settings { theme: string; lang: string }

// without NoInfer, T is pulled from both arguments:
function update<T>(base: T, patch: Partial<T>): T {
  return { ...base, ...patch };
}
update({ theme: "dark" }, { lang: "en" }); // T becomes a union mess or errors

// with NoInfer on base, T comes from... still ambiguous —
// the real pattern pins T to the richer type:
function merge<T>(base: NoInfer<T>, patch: Partial<T>): T;
// or constrain explicitly:
function mergeSettings(base: Settings, patch: Partial<Settings>): Settings {
  return { ...base, ...patch };
}

// NoInfer in the wild: React's own types use it to keep
// component prop inference from being hijacked by children`,
        },
        question(
          "q-noinfer",
          "noinfer",
          "What does NoInfer<T> do?",
          {
            block: "Prevents the compiler from inferring T at that argument position",
            widen: "Widens T to its constraint",
            any: "Makes the parameter any",
          },
          "block",
          "NoInfer is an inference barrier: T is solved from other positions only.",
        ),
        question(
          "q-source",
          "noinfer",
          "In `update<T>(base: NoInfer<T>, patch: Partial<T>)`, which argument should drive T's inference?",
          {
            patch: "patch — base is blocked, so T comes from patch's Partial<T>... actually design it so the intended source infers",
            base: "base — blocked positions never infer",
            both: "Both equally",
          },
          "patch",
          "NoInfer removes base from the inference candidates; T is solved from patch (and explicit arguments). Real code often puts NoInfer on the 'context' argument so the 'data' argument drives T.",
          { difficulty: 3 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "keyof T to enumerate an object's keys as a type",
      "T[K] indexed access for exact per-key value types",
      "K extends keyof T for accessors that must only accept real keys",
      "const T when literal inference must survive inside generics",
      "NoInfer when one argument should not drive type inference",
    ],
    avoid: [
      "keyof at run time — it is type-only; use Object.keys",
      "Assuming T[K] checks key presence at run time",
      "const T everywhere — it is for when literal precision matters",
    ],
  },

  explain: {
    prompt: "How do keyof and indexed access work together, what does a const type parameter change, and when do you reach for NoInfer?",
    modelAnswer:
      "keyof T produces the union of T's key names as string literals — a type-level operator with no runtime output. T[K] is indexed access: it resolves to the value type of key K. Together they power the canonical accessor get<T, K extends keyof T>(obj, key): T[K], where K is limited to real keys and the return type follows the key argument exactly — this is how form libraries and precise getters stay typed. A const type parameter (<const T>) changes inference so literals keep their literal types instead of widening, equivalent to applying as const inside generics; use it when downstream code must distinguish values like \"dev\" from string. NoInfer<T> blocks inference at that argument position, so T is solved only from the intended source — useful when two arguments would otherwise pull T in conflicting directions, as in update-style helpers.",
  },

  reviewQuestions: [
    reviewQuestion("r-keyof", "keyof-union", "keyof { a: 1; b: 2 } equals...", { keys: '"a" | "b"', vals: "1 | 2", both: "a and b as values" }, "keys", "keyof gives key names as literals."),
    reviewQuestion("r-indexed", "indexed-access", "User['name'] where name: string gives...", { string: "string", keyof: "keyof User", union: "all value types" }, "string", "Indexed access reads one property's type."),
    reviewQuestion("r-accessor", "generic-accessor", "In get<T,K extends keyof T>, what limits K?", { keys: "K must be a key of T", any: "Any string", nothing: "Nothing" }, "keys", "The constraint ties K to T's real keys."),
    reviewQuestion("r-const", "const-type-param", "<const T> changes inference to...", { literals: "Keep literal types like \"dev\" instead of widening to string", readonly: "Deeply readonly at run time", freeze: "Object.freeze" }, "literals", "It is as-const inference, compile-time only."),
    reviewQuestion("r-noinfer", "noinfer", "NoInfer<T> does what?", { block: "Blocks T inference at that position", widen: "Widens T", any: "Makes it any" }, "block", "T is solved from other argument positions only."),
    reviewQuestion("r-runtime", "keyof-union", "Does keyof produce runtime code?", { no: "No, it is a type-level union of key names", yes: "Yes, like Object.keys", maybe: "Only in enums" }, "no", "keyof is erased; Object.keys is the runtime version."),
  ],

  summary: [
    "keyof T is the union of T's keys; T[K] reads the value type for key K",
    "K extends keyof T limits generic keys to real properties",
    "get<T,K extends keyof T>(obj,key): T[K] returns the exact property type",
    "const T preserves literal inference inside generics (as const, automatically)",
    "NoInfer<T> blocks inference at one position so T is solved elsewhere",
    "keyof is type-only; Object.keys is the runtime equivalent",
  ],

  sources: [
    { label: "TypeScript Handbook: keyof operator", url: "https://www.typescriptlang.org/docs/handbook/2/keyof-types.html" },
    { label: "TypeScript Handbook: Indexed Access Types", url: "https://www.typescriptlang.org/docs/handbook/2/objects.html#indexed-access-types" },
    { label: "TypeScript 5.0 release notes: const type parameters", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html#const-type-parameters" },
    { label: "TypeScript 5.4 release notes: NoInfer", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-4.html" },
    { label: "TypeScript Handbook: Generics", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
  ],
};
