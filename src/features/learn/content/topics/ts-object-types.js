// Same shape as ts-tooling.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-object-types",
  title: "Merging, extending and combining object types",
  mystery: "Two files each declared `interface Config` with different fields, and the app used all of them with no error. Nobody imported one into the other. Where did the extra fields come from?",
  minutes: 40,
  lang: "ts",
  requires: ["ts-type-system"],

  shortAnswer:
    "Interfaces with the same name in the same scope merge their members instead of conflicting. Types extend each other with interface extends or intersection types, and keyof produces a union of an object's keys for indexed access. Unions describe 'one of', intersections describe 'all of', and keyof turns keys into a type you can iterate over.",

  ideas: [
    { id: "declaration-merge", text: "Same-named interfaces in one scope merge their members; this powers library augmentation" },
    { id: "extend", text: "interface extends copies members; type aliases combine with & (intersection) instead" },
    { id: "union-intersection", text: "A | B is 'one of'; A & B is 'all of' — intersections combine members, unions offer choices" },
    { id: "keyof", text: "keyof T is the union of T's keys, usable for indexed access and mapped types" },
    { id: "merge-limits", text: "Merging only works for interfaces and namespaces; identical property types must agree, and type aliases cannot merge" },
  ],

  misconceptions: [
    {
      id: "merge-is-import",
      belief: "two interfaces named Config in different files automatically become one type",
      correction: "Merging happens only within the same declaration scope (or via module augmentation). Two unrelated files each get their own Config unless one imports or augments the other.",
    },
    {
      id: "intersection-either",
      belief: "A & B means a value can be either A or B",
      correction: "A & B means a value must satisfy both at once. 'Either' is A | B, the union type.",
    },
    {
      id: "keyof-values",
      belief: "keyof gives you the values of an object, not its keys",
      correction: "keyof T is a union of the key names as string literals. The values come from indexed access T[K].",
    },
  ],

  sections: [
    {
      id: "merging",
      title: "Declaration merging",
      simpler:
        "Two people editing the same sign both get their words on it. Interfaces with the same name in the same scope don't fight — their fields combine into one bigger contract.",
      blocks: [
        text(
          "merge-1",
          `Declare \`interface User\` twice in the same scope and TypeScript does not error — it **merges** them. The result is one interface with every member from both declarations:

\`\`\`ts
interface User {
  id: number;
}
interface User {
  name: string;
}
// User is now { id: number; name: string }
\`\`\`\`

This is not an accident; it is a feature. It is how libraries let you extend their types without editing them: a **module augmentation** reopens an interface from a package and adds fields, and every consumer of that package sees the addition.

The rules that bite:

- Merging works for **interfaces** (and namespaces, functions in specific ways). \`type\` aliases cannot merge — a second \`type User = ...\` is a duplicate-identifier error.
- If both declarations define the same property, the types must be **identical**, or the compiler errors.
- Across files it only merges when the declarations are in the same scope — a global \`.d.ts\` and your module do not merge unless you augment the module explicitly.`,
        ),
        {
          id: "merge-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// in your app, augmenting an Express-style Request:
import "express";

declare module "express" {
  interface Request {
    userId?: string;   // merged into Request everywhere
  }
}

// now req.userId type-checks in every handler

// same scope, plain merge:
interface Config { host: string }
interface Config { port: number }
// Config = { host: string; port: number }

// conflict is an error:
interface Bad { x: string }
interface Bad { x: number }
// Error: Subsequent property declarations must have the same type.`,
        },
        question(
          "q-merge",
          "declaration-merge",
          "Two `interface Config` blocks in the same file declare different fields. What happens?",
          {
            merge: "They merge into one Config with all fields",
            error: "A duplicate identifier error",
            last: "The second replaces the first",
          },
          "merge",
          "Interface declarations merge. Only a conflicting property type errors.",
        ),
        question(
          "q-merge-limits",
          "merge-limits",
          "Which cannot be declaration-merged?",
          {
            typealias: "A `type` alias declared twice",
            interface: "An interface declared twice",
            namespace: "A namespace merged with a function",
          },
          "typealias",
          "Type aliases are single declarations; a second one is a duplicate-identifier error. Interfaces and namespaces merge.",
        ),
        realCase(
          "merge-case",
          "The userId that appeared everywhere",
          "A service used an auth middleware that attached userId to every request, but handlers could not see it in types.",
          "Every handler cast req as any to reach userId, so a typo in the field name compiled fine and failed at run time.",
          "The Request type lived in the framework package; nothing declared userId on it.",
          "A module augmentation `declare module \"express\" { interface Request { userId?: string } }` added the field once, and every handler got the type for free.",
        ),
      ],
    },
    {
      id: "extend",
      title: "Extending types",
      simpler:
        "Extending is subcontracting: the child contract inherits everything the parent promised and adds its own clauses. You can extend an interface; for type aliases you write the combination yourself with &.",
      blocks: [
        text(
          "extend-1",
          `Reuse object types two ways:

**\`interface B extends A\`** copies every member of A into B and adds B's own. B must satisfy A completely — you cannot weaken a member's type in the child.

\`\`\`ts
interface Named { name: string }
interface User extends Named { id: number }
// User = { name: string; id: number }
\`\`\`

**Intersection \`A & B\`** does the same job for any types, including unions and primitives: the result must satisfy both sides. \`{ a: string } & { b: number }\` is an object with both fields.

Reach for \`extends\` when both sides are object shapes you control — it gives better error messages ('Interface B incorrectly extends A'). Reach for \`&\` when combining types that are not interfaces, or when you want the combination inline.`,
        ),
        {
          id: "extend-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Entity { id: string; createdAt: Date }
interface User extends Entity {
  email: string;
}

// ok: User has all of Entity plus email
const u: User = { id: "1", createdAt: new Date(), email: "a@b.c" };

// intersections combine without extends:
type WithId = { id: string };
type Timestamps = { createdAt: Date; updatedAt: Date };
type Row = WithId & Timestamps;

// extending a union is not allowed, intersect instead:
type Kind = "a" | "b";
// interface X extends Kind {}  // Error: an interface can only extend an object type
// use: type X = Kind & { id: string }`,
        },
        question(
          "q-extends-vs-intersect",
          "extend",
          "When should you prefer `A & B` over `interface B extends A`?",
          {
            nonobject: "When A is a union, primitive or otherwise not an object type you can extend",
            always: "Always; intersections are strictly better",
            never: "Never; extends is always better",
          },
          "nonobject",
          "extends needs an object type on the right of 'extends'. Intersections work on anything.",
          { difficulty: 2 },
        ),
        question(
          "q-weaken",
          "extend",
          "Can `interface B extends A` redeclare a member of A with a wider type?",
          {
            no: "No — the child must keep the member compatible; widening it is an error",
            yes: "Yes, the child's declaration wins",
            merge: "Yes, the two declarations merge",
          },
          "no",
          "Extending is a contract: B promises everything A promised, so it cannot loosen a member.",
        ),
      ],
    },
    {
      id: "combine",
      title: "Union, intersection and keyof",
      simpler:
        "A union is a menu: pick one dish. An intersection is a combo plate: you get everything on it. keyof reads the menu's section headers — the names of the dishes, not the dishes.",
      blocks: [
        text(
          "combine-1",
          `**Union \`A | B\`** means 'A or B (or both, when they overlap)'. A value of the union must satisfy at least one member. \`string | number\` accepts either; you narrow before using members of only one.

**Intersection \`A & B\`** means 'A and B together'. The result has every member of both. Useful for mixing in behavior: \`type Timestamped = { at: Date } & ({ ok: true } | { ok: false })\`.

**\`keyof T\`** produces the union of T's keys as string literals. For \`{ id: number; name: string }\`, \`keyof\` is \`"id" | "name"\`. It is the bridge to indexed access \`T[K]\` and to mapped types, which let you transform every key at once.

A common pattern: \`function pick<K extends keyof T>(obj: T, key: K): T[K]\` — the parameter type is computed from the object's own keys, so the return type is exact.`,
        ),
        {
          id: "combine-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Status = "idle" | "loading" | "done";

interface Timestamps { createdAt: Date }
type Log = Timestamps & { level: "info" | "error" };
// Log has createdAt AND level

interface User { id: number; name: string; email: string }
type UserKeys = keyof User;        // "id" | "name" | "email"

function get<K extends keyof User>(u: User, k: K): User[K] {
  return u[k];                     // return type tracks the key
}
const n = get(user, "name");       // string
const i = get(user, "id");         // number
// const bad = get(user, "nope");  // Error: 'nope' is not assignable to 'keyof User'`,
        },
        compare(
          "combine-compare",
          `type Either = { a: string } | { b: number };
// a value has a OR b — not both required`,
          `type Both = { a: string } & { b: number };
// a value has a AND b — both required`,
          "| offers alternatives; & demands everything. Pick | for states, & for combined capabilities.",
        ),
        question(
          "q-keyof",
          "keyof",
          "For `interface U { id: number; name: string }`, what is `keyof U`?",
          {
            keys: '"id" | "name"',
            vals: "number | string",
            obj: "{ id: number; name: string }",
          },
          "keys",
          "keyof yields the key names as a union of string literals, not the values.",
        ),
        question(
          "q-indexed",
          "keyof",
          "In `function get<K extends keyof U>(u: U, k: K): U[K]`, what does the caller get for `get(u, \"name\")` when name is a string?",
          {
            string: "The return type is string, computed from U[\"name\"]",
            union: "The return type is the union of all U's value types",
            any: "The return type is any",
          },
          "string",
          "Indexed access U[K] resolves per call: the literal key picks exactly one property type.",
          { difficulty: 2 },
        ),
        realCase(
          "combine-case",
          "The settings merge that ate a field",
          "A settings system stored user prefs as `type Prefs = Defaults & Overrides`. A new 'theme' field was added to Defaults.",
          "Existing overrides written before the field existed suddenly 'had' a theme of undefined at run time, breaking the theme picker.",
          "The intersection promised every member of Defaults, but old data lacked the new key. The type described the shape code expects, not the data that exists.",
          "Overrides became Partial<Defaults> so missing keys are explicit, and a migration backfilled theme for old rows.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "interface extends for object shapes you control; it gives clearer errors",
      "Intersections (&) to combine non-object types or inline combinations",
      "keyof plus indexed access T[K] for functions that must return the right property type",
      "Module augmentation when a library's types need a field your app adds",
    ],
    avoid: [
      "Relying on declaration merging across unrelated files; it only works in one scope",
      "Intersections over unions when you mean 'either'; they demand both",
      "Assuming an intersection means the runtime data has every field — old data may not",
    ],
  },

  explain: {
    prompt: "How does declaration merging work, when do you use extends versus an intersection, and what does keyof produce?",
    modelAnswer:
      "Same-named interfaces in one scope merge their members, which is how module augmentation adds fields to library types; type aliases cannot merge and conflicting property types error. interface extends copies all members and requires the child to stay compatible, while A & B intersects any types and demands both sides — use extends for object shapes, & for unions, primitives or inline combinations. keyof T yields the union of T's key names as string literals, and indexed access T[K] reads the value type for a given key, which powers generic accessors like get<K extends keyof T>(obj, key): T[K]. Unions (|) describe alternatives and intersections (&) describe combinations; an intersection also cannot guarantee old data actually has every field.",
  },

  reviewQuestions: [
    reviewQuestion("r-merge", "declaration-merge", "Two interface Config declarations in one scope with different fields produce...", { error: "A duplicate identifier error", merge: "One Config with all fields", last: "Only the second declaration" }, "merge", "Interfaces merge; only conflicting property types error."),
    reviewQuestion("r-typealias", "merge-limits", "Can a `type` alias be declaration-merged by declaring it twice?", { yes: "Yes, like interfaces", no: "No, the second is a duplicate-identifier error", maybe: "Only in .d.ts files" }, "no", "Merging is an interface/namespace feature; type aliases are single-shot."),
    reviewQuestion("r-intersection", "union-intersection", "What does `{ a: string } & { b: number }` require of a value?", { both: "Both a and b", either: "a or b", none: "Neither" }, "both", "& is 'all of'; | is 'one of'."),
    reviewQuestion("r-keyof", "keyof", "For `{ id: number; name: string }`, keyof gives...", { keys: '"id" | "name"', vals: "number | string", both: "id and name as values" }, "keys", "keyof produces key names as string literals."),
    reviewQuestion("r-indexed", "keyof", "In get<K extends keyof U>(u: U, k: K): U[K], calling get(u, \"id\") where id: number returns...", { number: "number", union: "The union of all property types", any: "any" }, "number", "U[K] resolves to the exact property type for that literal key."),
    reviewQuestion("r-augment", "declaration-merge", "How do you add a field to a library's exported interface without editing it?", { augment: "declare module augmentation in your own .d.ts", fork: "Copy the interface and rename it", cast: "Cast to any everywhere" }, "augment", "Module augmentation reopens the interface in the same program."),
  ],

  summary: [
    "Same-scope interfaces merge members; type aliases cannot merge",
    "Module augmentation is merging applied to a library's types",
    "interface extends for object shapes; A & B intersections for anything else",
    "A | B is 'one of', A & B is 'all of'",
    "keyof T is the union of key names; T[K] reads the value type",
    "Intersections describe expected shape, not guaranteed runtime data",
  ],

  sources: [
    { label: "TypeScript Handbook: Declaration Merging", url: "https://www.typescriptlang.org/docs/handbook/declaration-merging.html" },
    { label: "TypeScript Handbook: Interfaces", url: "https://www.typescriptlang.org/docs/handbook/2/objects.html" },
    { label: "TypeScript Handbook: Unions and Intersections", url: "https://www.typescriptlang.org/docs/handbook/2/objects.html#union-and-intersection-types" },
    { label: "TypeScript Handbook: keyof operator", url: "https://www.typescriptlang.org/docs/handbook/2/keyof-types.html" },
    { label: "TypeScript Handbook: Module Augmentation", url: "https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html" },
  ],
};
