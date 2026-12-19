// Same shape as ts-guards-assertions.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-generics",
  title: "Generics: type parameters and inference",
  mystery: "The helper worked for strings, then for numbers, then someone passed an array and got back the array's first element instead of the array. One function, four behaviors — and the type system watched every one. How?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-object-types"],

  shortAnswer:
    "A generic declares a type parameter, conventionally T, that the caller chooses per call. The compiler infers it from the arguments, so one function works for many types while the return type stays exact. extends constrains what T may be, and built-ins like Array<T>, Promise<T>, Map<K,V> and Record<K,V> are generics you use every day.",

  ideas: [
    { id: "type-param", text: "A type parameter lets one function or type work with many types while staying precise" },
    { id: "inference", text: "The compiler infers T from the arguments; explicit <T> is only needed when inference fails" },
    { id: "extends-constraint", text: "T extends X limits what T may be while keeping it generic" },
    { id: "builtins", text: "Array<T>, Promise<T>, Map<K,V> and Record<K,V> are generic types you already use" },
    { id: "avoid-any", text: "Generics replace any: they keep the relationship between input and output types" },
  ],

  misconceptions: [
    {
      id: "generic-is-template",
      belief: "a generic is just string substitution of type names",
      correction: "T is a real type variable the checker solves per call. It can be constrained, inferred from multiple positions, and composed — it behaves like an unknown that gets pinned down.",
    },
    {
      id: "explicit-needed",
      belief: "you must always write the type argument explicitly: f<string>(x)",
      correction: "Inference fills T from the arguments almost always. Write f(x) and let the compiler solve it; explicit arguments are for empty collections or ambiguous cases.",
    },
    {
      id: "any-equivalent",
      belief: "function f(x: any): any is the same as a generic",
      correction: "any severs the link between input and output. A generic preserves it: identity<T>(x: T): T returns exactly what you passed, any does not.",
    },
  ],

  sections: [
    {
      id: "param",
      title: "Type parameters and inference",
      simpler:
        "A generic function is a vending machine that stamps your item with its own type. You put in a string, the receipt says string; you put in a number, it says number. One machine, exact receipts.",
      blocks: [
        text(
          "param-1",
          `A **generic** is a declaration with a type parameter — a placeholder the caller fills in per use:

\`\`\`ts
function identity<T>(value: T): T {
  return value;
}

const s = identity("hi");   // s: string — T solved as string
const n = identity(42);     // n: number — T solved as number
const a = identity([1, 2]); // a: number[] — T solved as number[]
\`\`\`\`

You never wrote \`identity<string>\`. The compiler **inferred** T from the argument: the parameter is \`T\`, the argument is \`string\`, so \`T = string\`, and the return type follows. This is the whole idea — one implementation, a precise type per call.

Compare with the non-generic version: \`function identity(x: any): any\` accepts everything but returns \`any\`, so the caller loses all checking. The generic keeps the relationship: what goes in is what comes out, whatever 'it' is.`,
        ),
        {
          id: "param-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function first<T>(list: T[]): T | undefined {
  return list[0];
}

const names = ["Ada", "Bo"];
const head = first(names);        // head: string | undefined — inferred
// head.toUpperCase();             // Error: possibly undefined (noUncheckedIndexedAccess)

function wrap<T>(value: T): { value: T } {
  return { value };
}
const w = wrap(42);               // w: { value: number }

// explicit type argument only when inference has nothing to grab:
const empty = first<string>([]);  // T can't be inferred from []`,
        },
        question(
          "q-infer",
          "inference",
          "In `const n = identity(42)`, how does the compiler know the return type is number?",
          {
            infer: "It infers T = number from the argument and applies it to the return type",
            runtime: "It checks the value at run time",
            any: "It returns any and guesses",
          },
          "infer",
          "Inference solves T from argument positions, then the declared return type T becomes number.",
        ),
        question(
          "q-why-generic",
          "avoid-any",
          "Why is `identity<T>(x: T): T` better than `identity(x: any): any`?",
          {
            link: "The generic preserves the input-output type link; any erases it",
            speed: "Generics run faster",
            strict: "any is banned by the compiler",
          },
          "link",
          "With the generic, passing a string guarantees a string back. With any, the caller gets any and checks nothing.",
        ),
        realCase(
          "param-case",
          "The cache that returned the wrong type",
          "A cache helper was typed `get(key: string): any`. Callers did get(\"user\") and got back whatever was stored.",
          "One caller stored a User, another stored a Session, and both read fields off the any result. A rename in User broke Session lookups at run time.",
          "any erased the link between what was stored and what was read; nothing connected key to type.",
          "The cache became generic: get<T>(key: string): T | undefined, with per-key type maps at call sites. Wrong-type reads became compile errors.",
        ),
      ],
    },
    {
      id: "constraints",
      title: "Constraining T with extends",
      simpler:
        "The machine accepts any package, but the 'fragile' sticker means it must have a serial number. extends is that sticker: still generic, but only over things that qualify.",
      blocks: [
        text(
          "constraints-1",
          `Unconstrained \`T\` accepts anything — sometimes too much. **\`T extends X\`** constrains T to types assignable to X, while keeping T generic:

\`\`\`ts
function getLength<T extends { length: number }>(x: T): number {
  return x.length;
}
getLength("abc");      // ok: string has length
getLength([1, 2, 3]);  // ok: arrays have length
getLength(42);         // Error: number has no length
\`\`\`\`

The constraint does two jobs: it lets the body use \`x.length\` (the compiler knows T has it), and it rejects calls that can't satisfy it. Inside the function, \`T\` is still generic — the return type can mention T itself:

\`\`\`ts
function pick<T extends object, K extends keyof T>(obj: T, key: K): T[K] { ... }
\`\`\`

Here T is constrained to objects and K to T's keys — the combination is how precise accessors are built.`,
        ),
        {
          id: "constraints-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function merge<T extends object, U extends object>(a: T, b: U): T & U {
  return { ...a, ...b };
}
const m = merge({ name: "Ada" }, { age: 36 });
// m: { name: string } & { age: number }

// keyof constraint ties K to T's own keys:
function prop<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}
prop({ a: 1, b: "x" }, "b");   // returns string
// prop({ a: 1 }, "zzz");      // Error: 'zzz' is not assignable to 'keyof { a: number }'`,
        },
        question(
          "q-extends",
          "extends-constraint",
          "What does `T extends { length: number }` allow inside the function body?",
          {
            use: "Using x.length, because the compiler knows every T has it",
            nothing: "Nothing extra; extends is documentation only",
            any: "Treating x as any",
          },
          "use",
          "The constraint is a promise the body can rely on: T is assignable to the constraint, so its members are available.",
        ),
        question(
          "q-keyof-constraint",
          "extends-constraint",
          "In `pick<T, K extends keyof T>`, what stops a caller passing a key T doesn't have?",
          {
            keyof: "K must be one of T's keys; other strings fail to compile",
            runtime: "A runtime check inside pick",
            nothing: "Nothing; it compiles and returns undefined",
          },
          "keyof",
          "keyof T produces exactly the union of T's keys, so K is limited to real properties.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "builtins",
      title: "The generics you already use",
      simpler:
        "Array<T>, Promise<T>, Map<K,V>, Record<K,V> — the types you write every day are generic machines that have been running since day one.",
      blocks: [
        text(
          "builtins-1",
          `You have been using generics without naming them:

- \`Array<T>\` / \`T[]\` — the element type. \`string[]\` is \`Array<string>\`.
- \`Promise<T>\` — what the promise resolves to. \`Promise<User>\` is a promise of User; \`await\` unwraps it to \`User\`.
- \`Map<K, V>\` — key type and value type. \`Map<string, User>\` is a string-keyed user store.
- \`Record<K, V>\` — an object type with keys of type K and values of type V. \`Record<"a" | "b", number>\` is \`{ a: number; b: number }\`.
- \`Partial<T>\`, \`Pick<T,K>\`, \`Omit<T,K>\`, \`ReturnType<F>\` — utility types, a whole later topic.

Reading them as generics demystifies the syntax: \`Promise<User[]>\` is a promise of an array of Users; \`Map<string, Promise<number>>\` is a string-keyed store of promises of numbers. The type arguments compose exactly like the values do.`,
        ),
        {
          id: "builtins-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type User = { id: number; name: string };

const users: User[] = [];                    // Array<User>
const byId = new Map<number, User>();        // Map<number, User>
const cache: Record<string, Promise<User>> = {}; // string -> Promise<User>

async function load(id: number): Promise<User> {
  const res = await fetch(\`/users/\${id}\`);
  return res.json() as Promise<User>;
}

cache["ada"] = load(1);        // Promise<User>
const u = await cache["ada"];  // User (await unwraps Promise<T>)`,
        },
        compare(
          "builtins-compare",
          `function parse(x: string): any { return JSON.parse(x); }
const u = parse(text); // u: any — nothing checked downstream`,
          `function parse<T>(x: string): T { return JSON.parse(x) as T; }
const u = parse<User>(text); // u: User — declared at the boundary`,
          "Hand-rolled generics follow the same pattern as the built-ins: the type argument is chosen at the call, the mechanics stay shared.",
        ),
        question(
          "q-promise",
          "builtins",
          "What is the type of `await cache[\"ada\"]` when cache is `Record<string, Promise<User>>`?",
          {
            user: "User — await unwraps Promise<T> to T",
            promise: "Promise<User>",
            any: "any",
          },
          "user",
          "await peels one Promise layer: Promise<User> becomes User.",
        ),
        question(
          "q-record",
          "builtins",
          "How do you type 'an object whose keys are exactly \"a\" or \"b\" and values are numbers'?",
          {
            record: "Record<\"a\" | \"b\", number>",
            map: "Map<\"a\" | \"b\", number>",
            partial: "Partial<{ a: number; b: number }>",
          },
          "record",
          "Record<K,V> builds the object shape directly; Map is a runtime collection, Partial makes keys optional.",
          { difficulty: 2 },
        ),
        realCase(
          "builtins-case",
          "The Map typed as an object",
          "A cache was declared `const cache: Record<string, User> = {}` but the code called cache.set(id, user).",
          "Every call threw 'cache.set is not a function' in production; tests passed because the mock used a plain object with a set method.",
          "Record describes plain objects; Map is a class with methods. The declared type and the runtime value disagreed.",
          "The type became Map<string, User> with new Map(), matching the runtime object; the mock was typed the same way so the mismatch surfaced in tests.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Generics for any function whose output type depends on its input type",
      "extends constraints when the body needs members of the constraint",
      "keyof T constraints for property accessors",
      "Built-in generics (Array, Promise, Map, Record) as the vocabulary of typed collections",
    ],
    avoid: [
      "any where a generic would preserve the type relationship",
      "Explicit type arguments when inference already works",
      "Constraints so tight they defeat the generic's purpose",
    ],
  },

  explain: {
    prompt: "What is a type parameter, how does inference solve it, what does extends constrain, and which built-in types are generics?",
    modelAnswer:
      "A type parameter like T is a placeholder the caller fills per use, letting one function work for many types while the return type stays exact. The compiler infers T from argument positions — identity(42) solves T = number — so explicit type arguments are rarely needed. T extends X constrains what T may be: the body can rely on X's members and calls that violate the constraint fail. Built-in generics you use daily include Array<T>, Promise<T>, Map<K,V>, Record<K,V> and the utility types like Partial and Pick. Generics replace any by preserving the link between input and output types; without them, helpers devolve into unchecked any.",
  },

  reviewQuestions: [
    reviewQuestion("r-infer", "inference", "In `first([\"a\",\"b\"])` for `first<T>(list: T[]): T`, what is T?", { string: "string — inferred from the array elements", array: "string[]", any: "any" }, "string", "T binds to the element type; the return is string | undefined."),
    reviewQuestion("r-explicit", "inference", "When do you write f<string>(x) explicitly?", { empty: "When arguments give inference nothing to grab, like an empty array", always: "Always", never: "Never" }, "empty", "Inference needs a value to solve from; empty collections need the hint."),
    reviewQuestion("r-extends", "extends-constraint", "What does T extends { length: number } guarantee inside the function?", { member: "Every T has a length member the body can use", nothing: "Nothing; it is a comment", runtime: "A runtime check" }, "member", "The constraint is a compile-time promise the body relies on."),
    reviewQuestion("r-keyof", "extends-constraint", "In pick<T, K extends keyof T>, what limits K?", { keys: "K must be one of T's keys", any: "Any string", nothing: "Nothing" }, "keys", "keyof T is exactly the union of T's property names."),
    reviewQuestion("r-builtin", "builtins", "What does await do to Promise<User>?", { unwrap: "Gives User", same: "Keeps Promise<User>", any: "Gives any" }, "unwrap", "await unwraps one Promise layer."),
    reviewQuestion("r-record", "builtins", "Record<\"a\" | \"b\", number> describes...", { obj: "An object with keys a and b, both numbers", map: "A Map instance", array: "An array of numbers" }, "obj", "Record builds plain object shapes from key and value types."),
  ],

  summary: [
    "A type parameter T lets one function serve many types with exact returns",
    "Inference solves T from arguments; explicit arguments are for empty/ambiguous cases",
    "T extends X constrains T while keeping it generic and usable in the body",
    "keyof T constraints power precise property accessors",
    "Array<T>, Promise<T>, Map<K,V>, Record<K,V> are generics you already use",
    "Generics preserve type relationships that any would erase",
  ],

  sources: [
    { label: "TypeScript Handbook: Generics", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
    { label: "TypeScript Handbook: Generic Functions", url: "https://www.typescriptlang.org/docs/handbook/2/functions.html#generic-functions" },
    { label: "TypeScript Handbook: Generics Constraints", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html#generic-constraints" },
    { label: "TypeScript Handbook: Type Parameters", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
    { label: "TypeScript docs: Utility Types", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html" },
  ],
};
