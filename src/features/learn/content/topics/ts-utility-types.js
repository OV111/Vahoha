// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-utility-types",
  title: "Built-in utility types",
  mystery: "The update endpoint accepted a partial user — but the type said every field was required, so callers had to send the whole object just to change one field. The fix was one word. Which type was missing?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-object-types", "ts-keyof-indexed", "ts-generics"],

  shortAnswer:
    "TypeScript ships utility types that transform existing types: Partial makes fields optional, Required removes optionality, Readonly freezes them; Pick and Omit select or drop keys; Record builds object shapes; Exclude, Extract and NonNullable filter unions; ReturnType, Parameters, Awaited and InstanceType read types out of functions, promises and classes. They are all mapped or conditional types you will learn to write yourself later.",

  ideas: [
    { id: "partial-family", text: "Partial<T> makes all fields optional; Required<T> and Readonly<T> do the opposite transformations" },
    { id: "pick-omit", text: "Pick<T,K> keeps selected keys; Omit<T,K> drops them; Record<K,V> builds shapes from key/value types" },
    { id: "union-filters", text: "Exclude removes union members; Extract keeps matches; NonNullable drops null and undefined" },
    { id: "function-readers", text: "ReturnType, Parameters, Awaited and InstanceType extract types from functions, promises and classes" },
    { id: "transform-not-new", text: "Utility types transform an existing type — they never invent fields the source lacks" },
  ],

  misconceptions: [
    {
      id: "partial-deep",
      belief: "Partial<T> makes nested objects optional too",
      correction: "Partial is shallow: it adds ? to top-level fields only. Nested objects keep their required fields. For deep partials you need a recursive mapped type.",
    },
    {
      id: "omit-vs-pick",
      belief: "Omit and Pick are interchangeable",
      correction: "Pick<T,K> keeps exactly the listed keys; Omit<T,K> keeps everything except them. For 'all but two fields', Omit is right; for 'just these three', Pick.",
    },
    {
      id: "required-removes-undef",
      belief: "Required<T> also removes undefined from field types",
      correction: "Required removes the ? modifier (optionality) but keeps the declared type — a field typed string | undefined stays that. It makes the key present, not the value defined.",
    },
  ],

  sections: [
    {
      id: "object-mods",
      title: "Partial, Required, Readonly",
      simpler:
        "These three are the volume knobs on a type: Partial turns every dial down to optional, Required turns them all up, Readonly locks the panel so nothing can be turned.",
      blocks: [
        text(
          "objectmods-1",
          `The first family adjusts **field modifiers** on an object type:

- \`Partial<T>\` — every field becomes optional (\`?\`). Perfect for update payloads: \`PATCH /users\` accepts \`Partial<User>\`.
- \`Required<T>\` — removes \`?\` from every field. The opposite of Partial.
- \`Readonly<T>\` — adds \`readonly\` to every field. For config objects and frozen data.

\`\`\`ts
interface User { id: number; name: string; email?: string }

type UserPatch = Partial<User>;
// { id?: number; name?: string; email?: string }

type FullUser = Required<User>;
// { id: number; name: string; email: string } — email no longer optional

type Frozen = Readonly<User>;
// every field readonly — assign once, never mutate
\`\`\`\n\nPartial is **shallow**: \`Partial<{ a: { b: number } }>\` makes \`a\` optional but \`a.b\` stays required. Deep version needs a recursive mapped type (a later topic).`,
        ),
        {
          id: "objectmods-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface CreateUser {
  name: string;
  email: string;
  age?: number;
}

// PATCH endpoint: any subset of fields
function updateUser(id: number, patch: Partial<CreateUser>) {
  // patch.name, patch.email, patch.age all optional
}
updateUser(1, { name: "Bo" });        // ok — partial update
// updateUser(1, { nickname: "B" });  // Error: unknown key

// Required for 'must have everything' cases:
type CompleteUser = Required<CreateUser>; // age: number (no ?)

// Readonly for inputs you must not mutate:
function render(config: Readonly<CreateUser>) {
  // config.name = "x"; // Error: readonly
}`,
        },
        question(
          "q-partial",
          "partial-family",
          "What does Partial<User> do to `email?: string`?",
          {
            opt: "It stays optional — Partial adds ? to fields that lack it",
            req: "It becomes required",
            undef: "It becomes string | undefined without ?",
          },
          "opt",
          "Partial makes every field optional; an already-optional field stays optional.",
        ),
        question(
          "q-shallow",
          "partial-family",
          "For `Partial<{ profile: { name: string } }>`, is profile.name optional?",
          {
            no: "No — Partial is shallow; only profile itself becomes optional",
            yes: "Yes, recursively",
            deep: "Only with Readonly",
          },
          "no",
          "Partial touches top-level modifiers only. Deep partials need a recursive mapped type.",
          { difficulty: 2 },
        ),
        realCase(
          "objectmods-case",
          "The PATCH that required everything",
          "An update endpoint was typed to accept the full User object. A settings page wanted to change only the theme.",
          "The frontend had to fetch the whole user, modify one field, and send everything back — and any field the user couldn't see got overwritten with stale data.",
          "The request type was User instead of Partial<User>; optionality was modeled at the wrong level.",
          "The endpoint accepted Partial<User>; the page sends { theme } only, and untouched fields are never clobbered.",
        ),
      ],
    },
    {
      id: "pick-omit",
      title: "Pick, Omit and Record",
      simpler:
        "Pick is a cookie cutter: press it on the type and keep only the shapes it cuts. Omit is the inverse — everything except the shapes you press out. Record is the mold itself: 'keys of this kind, values of that kind'.",
      blocks: [
        text(
          "pickomit-1",
          `**\`Pick<T, K>\`** keeps only the listed keys; **\`Omit<T, K>\`** drops them:

\`\`\`ts
interface User { id: number; name: string; email: string; passwordHash: string }

type PublicUser = Omit<User, "passwordHash">;
// { id; name; email } — the secret never leaves the server type

type Credentials = Pick<User, "email" | "passwordHash">;
// just the two fields login needs
\`\`\`\n\n**\`Record<K, V>\`** builds an object type from key and value types — the opposite direction: not 'transform this type' but 'make a type with these keys and values'. \`Record<"a" | "b", number>\` is \`{ a: number; b: number }\`; \`Record<string, unknown>\` is 'any string-keyed object'.

Pick/Omit are how you derive view models: \`PublicUser\` for API responses, \`UpdateFields\` for forms, \`AuditLog\` for internal records — all from one canonical type, so they can never drift apart.`,
        ),
        {
          id: "pickomit-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Product {
  id: string;
  title: string;
  price: number;
  cost: number;        // internal — never expose
  supplierId: string;  // internal
}

type PublicProduct = Omit<Product, "cost" | "supplierId">;
// API returns PublicProduct — internals can't leak by accident

function toPublic(p: Product): PublicProduct {
  const { cost, supplierId, ...rest } = p;
  return rest; // rest matches PublicProduct
}

// Record for lookup tables:
const labels: Record<"new" | "sale" | "clearance", string> = {
  new: "New",
  sale: "Sale",
  clearance: "Clearance",
};`,
        },
        question(
          "q-pick-omit",
          "pick-omit",
          "You need 'all User fields except passwordHash'. Which utility?",
          {
            omit: "Omit<User, \"passwordHash\">",
            pick: "Pick<User, \"passwordHash\">",
            partial: "Partial<User>",
          },
          "omit",
          "Omit removes the listed keys; Pick keeps only them.",
        ),
        question(
          "q-record",
          "pick-omit",
          "What is `Record<string, unknown>`?",
          {
            obj: "An object type with any string keys and unknown values",
            map: "A Map<string, unknown> class instance",
            any: "The any type",
          },
          "obj",
          "Record builds plain object shapes; Map is a runtime collection. unknown values force narrowing before use.",
          { difficulty: 2 },
        ),
        realCase(
          "pickomit-case",
          "The API that leaked cost prices",
          "A products endpoint returned the full Product row, including cost and supplierId — fields meant for internal use only.",
          "A competitor scraped the API and undercut every price within a week.",
          "The response type was Product; nothing separated 'internal fields' from 'public fields' in the type system.",
          "The endpoint returns Omit<Product, \"cost\" | \"supplierId\"> (PublicProduct). The internal fields cannot appear in the response type, so leaking them is a compile error.",
        ),
      ],
    },
    {
      id: "unions",
      title: "Exclude, Extract, NonNullable",
      simpler:
        "These three are strainers for union types: Exclude pours out the members you name, Extract keeps only them, NonNullable drains out the null and undefined.",
      blocks: [
        text(
          "unions-1",
          `Union filters work on the **members** of a union:

- \`Exclude<T, U>\` — removes members of T assignable to U. \`Exclude<"a" | "b" | "c", "a">\` is \`"b" | "c"\`.
- \`Extract<T, U>\` — keeps only members assignable to U (the intersection of unions). \`Extract<"a" | "b", "a" | "b">\` is \`"a" | "b"\`.
- \`NonNullable<T>\` — removes \`null\` and \`undefined\`. \`NonNullable<string | null | undefined>\` is \`string\`.

\`\`\`ts
type Events = "click" | "scroll" | "keypress" | "resize";
type MouseEvents = Extract<Events, "click" | "scroll">;   // "click" | "scroll"
type KeyboardEvents = Exclude<Events, MouseEvents>;        // "keypress" | "resize"

type MaybeName = string | null | undefined;
type Name = NonNullable<MaybeName>;                        // string
\`\`\`\n\nThey compose: \`Exclude<keyof T, "id">\` gives 'all keys except id'; \`NonNullable<T[K]>\` cleans an indexed access. They are the union-side counterpart to Pick/Omit's object-side surgery.`,
        ),
        {
          id: "unions-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Shape = "circle" | "square" | "triangle";
type Round = Extract<Shape, "circle">;        // "circle"
type Corners = Exclude<Shape, "circle">;      // "square" | "triangle"

interface Opts { a?: string; b: number | null }
type Defined = { [K in keyof Opts]: NonNullable<Opts[K]> };
// { a?: string | undefined stays? — see note: NonNullable removes null|undefined from values

// practical: strip undefined from a maybe-value without a cast
declare const maybe: string | undefined;
type S = NonNullable<typeof maybe>; // string`,
        },
        question(
          "q-exclude",
          "union-filters",
          "What is `Exclude<\"a\" | \"b\" | \"c\", \"a\" | \"b\">`?",
          {
            c: '"c"',
            ab: '"a" | "b"',
            never: "never",
          },
          "c",
          "Exclude removes union members assignable to the second type.",
        ),
        question(
          "q-extract-vs-exclude",
          "union-filters",
          "Extract and Exclude differ how?",
          {
            keep: "Extract keeps matches, Exclude removes them — opposites",
            same: "They are identical",
            order: "Extract works on objects, Exclude on unions",
          },
          "keep",
          "Extract<T,U> = members of T assignable to U; Exclude<T,U> = members not assignable.",
        ),
        question(
          "q-nonnullable",
          "union-filters",
          "What does NonNullable<string | null | undefined> give?",
          {
            string: "string",
            opt: "string | undefined",
            any: "any",
          },
          "string",
          "It removes exactly null and undefined from the union.",
        ),
      ],
    },
    {
      id: "function-types",
      title: "Reading types out of functions and classes",
      simpler:
        "These utilities are x-ray machines for signatures: ReturnType reads what a function hands back, Parameters reads what it demands, Awaited unwraps the promise layer, InstanceType reads what a class builds.",
      blocks: [
        text(
          "fntypes-1",
          `The last family extracts types **from other types**:

- \`ReturnType<F>\` — the return type of a function type. \`ReturnType<typeof fetch>\` is \`Promise<Response>\`.
- \`Parameters<F>\` — a tuple of the parameter types. \`Parameters<typeof save>\` is \`[id: number, data: User]\`.
- \`Awaited<T>\` — recursively unwraps \`Promise<T>\` (and thenables). \`Awaited<Promise<User>>\` is \`User\`; \`Awaited<Promise<Promise<User>>>\` is also \`User\`.
- \`InstanceType<C>\` — the instance type of a constructor. \`InstanceType<typeof User>\` is \`User\`.
- \`ConstructorParameters<C>\` / \`ThisParameterType<F>\` — the constructor args / this type.

\`\`\`ts
declare function save(id: number, data: User): Promise<boolean>;
type Args = Parameters<typeof save>;      // [id: number, data: User]
type Result = ReturnType<typeof save>;    // Promise<boolean>
type Done = Awaited<Result>;              // boolean
\`\`\`\n\nThey exist so wrappers stay in sync: a generic \`withLogging<F extends (...args:any[])=>any>(fn: F): F\` preserves the signature because it never names the types — it carries F through. Reading types out (ReturnType etc.) is how you build adapters that keep contracts exact.`,
        ),
        {
          id: "fntypes-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `async function loadUser(id: number): Promise<User> { /* ... */ }

type LoadArgs = Parameters<typeof loadUser>;   // [id: number]
type LoadResult = ReturnType<typeof loadUser>; // Promise<User>
type Loaded = Awaited<LoadResult>;             // User

class UserRepo {
  constructor(private db: Database) {}
  find(id: number) { return this.db.get(id); }
}
type Repo = InstanceType<typeof UserRepo>;     // UserRepo
type RepoArgs = ConstructorParameters<typeof UserRepo>; // [db: Database]

// preserving signatures through wrappers:
function timed<F extends (...args: never[]) => unknown>(fn: F): F {
  return fn; // returns F — signature untouched`,
        },
        question(
          "q-returntype",
          "function-readers",
          "What is `Awaited<Promise<Promise<User>>>`?",
          {
            user: "User — Awaited unwraps recursively",
            promise: "Promise<User>",
            never: "never",
          },
          "user",
          "Awaited peels all thenable layers, not just one.",
          { difficulty: 2 },
        ),
        question(
          "q-preserve",
          "function-readers",
          "Why does `function timed<F extends Fn>(fn: F): F` preserve the signature better than typing params explicitly?",
          {
            carry: "F carries the whole signature through; explicit params would have to be re-declared per function",
            speed: "It is faster",
            any: "It uses any internally",
          },
          "carry",
          "Generic F is the function's exact type; returning F means callers see the original signature.",
        ),
        realCase(
          "fntypes-case",
          "The wrapper that ate the return type",
          "A logging wrapper was typed (fn: (...args: any[]) => any) => (...args: any[]) => any. Every wrapped function became any-in, any-out.",
          "Callers lost autocomplete and checking on every wrapped endpoint; a wrong argument type compiled and failed at run time.",
          "The wrapper erased signatures by typing everything any instead of carrying the function type through.",
          "The wrapper became generic: <F extends (...args: never[]) => unknown>(fn: F): F. Signatures passed through untouched, and ReturnType/Parameters types powered the typed adapters around it.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Partial<T> for update/patch payloads; Required<T> when optionality must go",
      "Readonly<T> for config and frozen data",
      "Pick/Omit to derive public vs internal views from one canonical type",
      "Record<K,V> for lookup tables and string-keyed dictionaries",
      "Exclude/Extract/NonNullable for union surgery; ReturnType/Parameters/Awaited/InstanceType for signature extraction",
    ],
    avoid: [
      "Expecting Partial to work deeply — it is shallow",
      "Pick when you mean 'all but'; that is Omit",
      "Required thinking it removes undefined from value types — it only removes ?",
    ],
  },

  explain: {
    prompt: "Name the utility types for making fields optional, selecting keys, filtering unions and reading function types, and say what each transforms.",
    modelAnswer:
      "Partial<T> makes every top-level field optional — for update payloads; Required<T> removes the ? modifiers (but keeps declared value types, so string | undefined stays); Readonly<T> adds readonly to all fields. Pick<T,K> keeps only the listed keys and Omit<T,K> drops them — the standard way to derive PublicUser from User by omitting secrets. Record<K,V> builds object shapes from key and value types rather than transforming an existing one. Exclude removes union members assignable to a type, Extract keeps only matches, and NonNullable drops null and undefined. ReturnType reads a function's return type, Parameters its argument tuple, Awaited recursively unwraps promises, and InstanceType reads a constructor's instance type — together they let wrappers carry exact signatures instead of degrading to any.",
  },

  reviewQuestions: [
    reviewQuestion("r-partial", "partial-family", "Partial<User> does what?", { opt: "Makes every field optional", deep: "Makes nested fields optional too", req: "Makes fields required" }, "opt", "Shallow optionality on top-level fields only."),
    reviewQuestion("r-required", "partial-family", "Required<T> removes...", { q: "The ? optionality modifier", undef: "undefined from value types", readonly: "readonly" }, "q", "It makes keys present; declared types are unchanged."),
    reviewQuestion("r-pickomit", "pick-omit", "To hide passwordHash from a response type, use...", { omit: "Omit<User, \"passwordHash\">", pick: "Pick<User, \"passwordHash\">", partial: "Partial<User>" }, "omit", "Omit drops the listed keys; Pick keeps only them."),
    reviewQuestion("r-record", "pick-omit", "Record<\"a\" | \"b\", number> is...", { obj: "{ a: number; b: number }", map: "Map instance", array: "number[]" }, "obj", "Record builds plain object shapes."),
    reviewQuestion("r-extract", "union-filters", "Extract<\"a\"|\"b\"|\"c\", \"a\"|\"b\"> is...", { ab: '"a" | "b"', c: '"c"', never: "never" }, "ab", "Extract keeps union members matching the second type."),
    reviewQuestion("r-awaited", "function-readers", "Awaited<Promise<Promise<User>>> is...", { user: "User", promise: "Promise<User>", any: "any" }, "user", "Awaited unwraps recursively."),
    reviewQuestion("r-returntype", "function-readers", "ReturnType<typeof save> where save returns Promise<boolean> gives...", { promise: "Promise<boolean>", bool: "boolean", any: "any" }, "promise", "ReturnType reads the declared return; Awaited would unwrap it."),
  ],

  summary: [
    "Partial/Required/Readonly transform field modifiers — shallow, top-level only",
    "Pick keeps keys, Omit drops them; Record builds shapes from K and V",
    "Exclude/Extract filter unions; NonNullable removes null and undefined",
    "ReturnType/Parameters read function signatures; Awaited unwraps promises; InstanceType reads classes",
    "Utility types transform existing types — they never invent fields",
    "Deriving views (PublicUser) from one canonical type prevents drift",
  ],

  sources: [
    { label: "TypeScript Handbook: Utility Types", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html" },
    { label: "TypeScript Handbook: Mapped Types", url: "https://www.typescriptlang.org/docs/handbook/2/mapped-types.html" },
    { label: "TypeScript Handbook: Conditional Types", url: "https://www.typescriptlang.org/docs/handbook/2/conditional-types.html" },
    { label: "TypeScript docs: Awaited type", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-5.html#the-awaited-type" },
  ],
};
