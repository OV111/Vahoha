// Same shape as react-code-splitting.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-type-system",
  title: "Structural typing and the special types",
  mystery: "We passed a plain object where a class was expected, and the compiler was happy. A week later a field rename broke production, because the shapes still matched but meant different things. How can the checker be both strict and blind?",
  minutes: 35,
  lang: "ts",
  requires: ["js-data-types"],

  shortAnswer:
    "TypeScript checks shapes, not names: a value fits a type when it has the required members with compatible types. Types exist only at compile time and are erased from the JavaScript that runs. unknown accepts anything but must be narrowed before use; any opts out of checking; never is the type of values that cannot exist; void means a return value is meant to be ignored.",

  ideas: [
    { id: "structural", text: "Compatibility is decided by shape: a value fits a type when it has the required members with compatible types" },
    { id: "two-spaces", text: "Types and values are separate worlds; types are erased, so a type cannot be used as a value" },
    { id: "unknown-top", text: "unknown accepts any value but blocks every use until the code narrows it" },
    { id: "any-optout", text: "any turns checking off for that value and everything derived from it" },
    { id: "never-void", text: "never is the type of values that cannot exist; void marks a return value to ignore" },
  ],

  misconceptions: [
    {
      id: "nominal-belief",
      belief: "two types are compatible only if they share a name or a common base class",
      correction: "TypeScript is structural. If the members match, the types are compatible, whatever they are called. That is also why a same-shaped type from another module can silently accept the wrong data.",
    },
    {
      id: "interface-runtime",
      belief: "an interface or type alias exists at run time, like a class",
      correction: "Types are erased when TypeScript compiles to JavaScript. Only values exist at run time. Writing `new User()` where User is an interface is a compile error, not a runtime one.",
    },
    {
      id: "unknown-is-any",
      belief: "unknown behaves like any: you can use it freely once it is typed",
      correction: "unknown is the safe top type. You can store anything in it, but the compiler blocks every property access and call until you narrow it with typeof, instanceof or a check.",
    },
    {
      id: "any-default",
      belief: "typing a value as any is a harmless way to silence the compiler",
      correction: "any disables checking for that value and spreads to everything computed from it. It should appear only at the edge of untyped code, never as a default.",
    },
  ],

  sections: [
    {
      id: "shape",
      title: "Structural typing: the shape is the contract",
      simpler:
        "A job posting says 'must know JavaScript and Git', not 'must have worked at Google'. If your resume shows those skills, you qualify, whatever your school was called.",
      blocks: [
        text(
          "shape-1",
          `TypeScript does not ask where a value came from or what its type is **called**. It asks whether the value has the members the target type requires, with compatible types. This is **structural typing**, sometimes called duck typing with a compiler.

\`\`\`ts
interface User {
  id: number;
  name: string;
}

function greet(user: User) {
  return \`Hi \${user.name}\`;
}
\`\`\`

A class instance, a plain object literal, or a type from another file all fit \`User\` as long as they have \`id: number\` and \`name: string\`. The class name \`Account\` is irrelevant. So is whether \`User\` was declared with \`interface\` or \`type\` — those keywords describe the same shape differently, and you will meet them in a later topic.

One extra rule applies to **object literals**: if you write \`{ id: 1, name: "A", role: "admin" }\` directly where \`User\` is expected, the compiler rejects the unknown property \`role\`. This is the **excess property check**. It only applies to fresh literals. A variable that happens to have extra properties still fits, because its declared type already accounts for them.`,
        ),
        {
          id: "shape-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface User {
  id: number;
  name: string;
}

class Account {
  id = 1;
  name = "Ada";
}

function greet(user: User) {
  return "Hi " + user.name;
}

greet(new Account());                 // ok: Account has id and name
greet({ id: 2, name: "Bo" });         // ok: literal has exactly the shape
// Error: Argument of type '{ id: number; }' is not assignable to parameter of type 'User'.
//   Property 'name' is missing in type '{ id: number; }' but required in type 'User'.
greet({ id: 3 });
// Error: Object literal may only specify known properties, and 'role' does not exist in type 'User'.
greet({ id: 4, name: "Cy", role: "admin" });`,
        },
        question(
          "q-shape",
          "structural",
          "Which value can be passed to `greet(user: User)`?",
          {
            account: "An `Account` class instance with `id` and `name`",
            name: "A string, because User has a name",
            admin: "A `{ id, name, role }` literal, because extra fields are allowed",
          },
          "account",
          "The class name does not matter; the shape does. The literal fails the excess property check.",
        ),
        question(
          "q-excess",
          "structural",
          "What does the compiler say about these two lines?",
          {
            both: "Both lines are fine",
            second: "Only the second line errors, on the excess property `role`",
            first: "Only the first line errors",
          },
          "second",
          "The excess property check applies only to fresh object literals, not to variables.",
          {
            kind: "predict",
            code: `interface Opts { size: number }
const o = { size: 1, color: "red" };
const a: Opts = o;
const b: Opts = { size: 1, color: "red" };`,
          },
        ),
        realCase(
          "shape-case",
          "Cents and dollars looked identical",
          "A payment service had `type Money = { value: number }`. The billing module used it for dollars; the ledger used it for cents. Both compiled cleanly.",
          "An invoice for $19.99 was recorded as 19.99 cents. The ledger showed a near-zero payment and nobody noticed for weeks.",
          "Both types had the identical shape `{ value: number }`, so TypeScript considered them interchangeable. The unit lived only in the author's head.",
          "The types were split into `Dollars` and `Cents` brands (distinct shapes or a `unit` field), and conversions now go through one function that cannot be skipped.",
        ),
      ],
    },
    {
      id: "two-worlds",
      title: "Two worlds: types and values",
      simpler:
        "A recipe is not the cake. You can read the recipe, but you cannot eat it. TypeScript keeps two lists: one of types you can check, one of values that exist when the program runs.",
      blocks: [
        text(
          "twoworlds-1",
          `Every name in TypeScript lives in one of two **spaces**:

- The **type space** holds types: \`interface\`, \`type\`, and the type side of \`class\` and \`enum\`.
- The **value space** holds values that exist at run time: \`const\`, \`let\`, \`function\`, \`class\`, \`enum\`, \`import\`.

Some declarations create both. A \`class\` is a value you can \`new\` and a type you can annotate with. An \`enum\` is a value and a type. An \`interface\` or \`type\` alias is **only** a type: it is erased before the JavaScript runs, so \`new User()\` or \`console.log(User)\` is a compile error.

This is why a runtime type check needs a real value. \`typeof someValue\` gives you the type **of a value**, and in type position \`type T = typeof someValue\` builds a type from a value's shape.`,
        ),
        {
          id: "twoworlds-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Point {
  x: number;
  y: number;
}

const p: Point = { x: 1, y: 2 };
console.log(p.x);            // ok: p is a value

// Error: 'Point' only refers to a type, but is being used as a value here.
const origin = Point;

// classes and enums live in both worlds
class Vec {
  constructor(public x: number, public y: number) {}
}
const v: Vec = new Vec(1, 2);   // Vec as type AND as value

enum Direction { Up, Down }
const d: Direction = Direction.Up; // Direction as type AND as value

const point = { x: 1, y: 2 };
type P2 = typeof point;          // a type built from a value's shape`,
        },
        {
          id: "twoworlds-case",
          type: "realCase",
          title: "The check that could never run",
          situation: "A config loader wanted to validate objects at run time. Someone wrote `if (config instanceof ConfigSchema)`.",
          problem: "The build failed, and the team assumed the schema class was broken.",
          cause: "ConfigSchema was an interface. Interfaces are erased at compile time, so there is no runtime value to check against.",
          fix: "Runtime checks need a value: a class, an enum, a zod schema object, or a hand-written validator. The type annotation alone cannot do it.",
        },
        question(
          "q-typevalue",
          "two-spaces",
          "What does the compiler say about this?",
          {
            error: "An error: User only refers to a type, it cannot be used as a value",
            prints: ["It prints undefined at run time", "interface-runtime"],
            ok: "Nothing; interfaces exist at run time",
          },
          "error",
          "The interface is erased, so there is no User value. The error happens at compile time, before anything runs.",
          {
            kind: "predict",
            code: `interface User { id: number }
const u: User = { id: 1 };
console.log(User);`,
          },
        ),
        question(
          "q-typeof",
          "two-spaces",
          "You have `const settings = { theme: \"dark\", size: 2 }`. How do you get a type with the same shape?",
          {
            typealias: "`type Settings = typeof settings`",
            interface: "Copy the shape into a new interface by hand",
            infer: ["`interface Settings = typeof settings`", "interface-runtime"],
          },
          "typealias",
          "typeof reads a value and produces its type. That is the bridge between the two spaces.",
        ),
      ],
    },
    {
      id: "unknown",
      title: "unknown: anything in, nothing out",
      simpler:
        "unknown is a sealed parcel. The post office accepts anything, but you cannot open it until you prove what is inside. The proof is a type check in your code.",
      blocks: [
        text(
          "unknown-1",
          `\`unknown\` is the **top type**: every value is assignable to it, and it is assignable to nothing except \`unknown\` and \`any\`. That sounds useless, and it is the point. Storing \`unknown\` means 'I do not know what this is yet', and the compiler refuses to let you touch it until you narrow.

Narrowing is the set of checks you already know: \`typeof x === "string"\`, \`x instanceof Date\`, \`Array.isArray(x)\`, or a property check with \`in\`. Each check refines the type inside its branch.

The classic source of \`unknown\` is data from outside: \`JSON.parse\` returns \`any\`, and the fix is to type it as \`unknown\` first, then validate and narrow. \`any\` would let \`data.user.name\` compile even when \`data\` is \`null\` at run time; \`unknown\` forces the check.`,
        ),
        {
          id: "unknown-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `const raw: unknown = JSON.parse(text);

// Error: 'raw' is of type 'unknown'.
//   Property 'name' does not exist on type '{}'.
console.log(raw.name);

if (typeof raw === "string") {
  console.log(raw.toUpperCase()); // ok: narrowed to string
}

function describe(value: unknown) {
  if (typeof value === "number") return "a number";
  if (Array.isArray(value)) return "a list";
  return "something else";
}`,
        },
        question(
          "q-unknown",
          "unknown-top",
          "What does the compiler say about this code?",
          {
            ok: "Nothing; unknown allows property access",
            error: "An error on data.name: data is of type 'unknown'",
            runtime: "Nothing at compile time; it crashes at run time",
          },
          "error",
          "unknown blocks property access until a narrowing check proves the shape.",
          {
            kind: "predict",
            code: `const data: unknown = JSON.parse(text);
data.user.name;`,
          },
        ),
        question(
          "q-parse",
          "unknown-top",
          "Why type the result of JSON.parse as unknown instead of any?",
          {
            safe: "unknown forces narrowing before use, so a wrong shape becomes a compile error, not a crash",
            same: "They behave identically; it is only a style choice",
            slower: "unknown is faster at run time",
          },
          "safe",
          "JSON.parse returns any because the compiler cannot know the shape. Re-typing as unknown puts the check back.",
          { difficulty: 2 },
        ),
        realCase(
          "unknown-case",
          "The profile page that trusted the API",
          "A profile page did `const data: any = await res.json()` then rendered `data.user.name` directly.",
          "When the API returned an error body `{ message: \"rate limited\" }`, every visitor saw a white screen.",
          "The any type let the property chain compile. At run time data.user was undefined, and reading .name threw.",
          "The response is now typed unknown, checked for ok and for the expected shape, and only then rendered.",
        ),
      ],
    },
    {
      id: "any",
      title: "any: the escape hatch that disables checking",
      simpler:
        "any is a broken ruler. It still measures, but it can never be wrong. If you only have a broken ruler, you cannot trust any measurement taken with it.",
      blocks: [
        text(
          "any-1",
          `\`any\` opts a value out of the type system. You can assign it to anything, call anything on it, and read any property; the compiler checks none of it. Worse, the opt-out **spreads**: \`const x: any = ...\` makes \`x.foo.bar\`, \`x()\`, and anything computed from them \`any\` too, so one any can silently untype a whole function.

TypeScript itself uses \`any\` in a few corners: an untyped parameter in a non-strict file, \`JSON.parse\`, and libraries without type declarations. The rule is to **contain** it: type the boundary value as \`unknown\` or a real type as soon as possible, and keep any inside one small function.

Lint rules such as \`@typescript-eslint/no-explicit-any\` exist because any is easy to sprinkle and hard to remove later. When you must use it, add a comment saying why.`,
        ),
        {
          id: "any-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `declare const text: string;
const data: any = JSON.parse(text);

// none of these are checked, even though they can all crash:
data.user.profile.name;
data.items[0].price * 2;
data.save();

// the same data typed unknown forces checks before use:
const safe: unknown = JSON.parse(text);
// Error: 'safe' is of type 'unknown'.
safe.user;`,
        },
        compare(
          "any-compare",
          `const data: any = JSON.parse(text);
render(data.user.name); // compiles, may crash`,
          `const data: unknown = JSON.parse(text);
if (isUser(data)) render(data.user.name); // checked`,
          "On the left, any lets the whole chain through unchecked. On the right, unknown stops at the boundary until a check proves the shape.",
        ),
        question(
          "q-any",
          "any-optout",
          "A function returns `any`. What happens to `result.items.length` inside the caller?",
          {
            checked: "The compiler verifies that items is an array",
            any: "Nothing is checked; result.items.length is also any, and a wrong shape crashes at run time",
            error: "The compiler rejects the call because any cannot be trusted",
          },
          "any",
          "any propagates: everything derived from it is any too, so the checking stops at the source.",
        ),
        question(
          "q-contain",
          "any-optout",
          "Which is the best place for an any?",
          {
            edge: "At the boundary with untyped code, contained in one function that returns a real type",
            everywhere: "Anywhere the compiler complains, to keep the build green",
            params: "On every function parameter, so callers never worry",
          },
          "edge",
          "any is a leak. Put it where untyped data enters, then convert to unknown or a real type immediately.",
          { difficulty: 2 },
        ),
        realCase(
          "any-case",
          "The type that ate the codebase",
          "One early module declared `function getConfig(): any`. Over a year, forty files called it and chained properties off the result.",
          "A config rename broke the build in none of those files. The failures appeared only in production, as undefined property crashes.",
          "The return type any flowed into every caller, so no caller was ever checked against the real shape.",
          "getConfig now returns a typed interface, the boundary parse uses unknown plus a validator, and a lint rule bans new explicit anys.",
        ),
      ],
    },
    {
      id: "never-void",
      title: "never and void: the bottom and the ignored",
      simpler:
        "never is a door that cannot open: nothing gets through. void is a bin with no label: whatever you put in, nobody reads it.",
      blocks: [
        text(
          "never-void-1",
          `\`never\` is the **bottom type**: no value belongs to it. It describes positions that cannot be reached — the end of a function that always throws, or a branch that should be impossible.

Its main use is **exhaustive checks**. If a union of shapes is handled completely, the leftover variable has type \`never\`. You can assign a \`never\` to anything, because a value that cannot exist cannot violate any type. That is also why \`throw\` works anywhere: the expression after it is unreachable.

\`void\` is different: it is about **return values**. A function typed \`: void\` may return nothing, and callers must not use a return value. Returning a value from a void function is a compile error. Note the difference from \`undefined\`: \`undefined\` is a real value you can pass around; \`void\` says 'the result is not part of the contract'.`,
        ),
        {
          id: "never-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function fail(message: string): never {
  throw new Error(message);
}

function log(message: string): void {
  console.log(message);
}

const done = fail("boom"); // ok: fail never returns, so 'done' is never
// Error: Type 'number' is not assignable to type 'never'.
const impossible: never = 5;

// Error: Type 'number' is not assignable to type 'void'.
function bad(): void {
  return 5;
}

// a union checked exhaustively leaves never:
type Shape = { kind: "circle" } | { kind: "square" };
function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return 3;
    case "square": return 4;
    // add a third kind to Shape and this line stops compiling:
    // the leftover s is no longer never
    default: return assertNever(s);
  }
}
function assertNever(x: never): never {
  throw new Error("unhandled: " + x);
}`,
        },
        question(
          "q-never",
          "never-void",
          "What does the compiler say about this code?",
          {
            error: "An error: Type 'number' is not assignable to type 'never'",
            ok: "Nothing; 5 is a valid never",
            warn: "Only a warning",
          },
          "error",
          "never is the bottom type: no value, including 5, belongs to it.",
          {
            kind: "predict",
            code: `const impossible: never = 5;`,
          },
        ),
        question(
          "q-void",
          "never-void",
          "Why does `function bad(): void { return 5; }` fail?",
          {
            contract: "void means callers ignore the result; returning a value breaks that contract",
            undef: "void is the same as undefined, and 5 is not undefined",
            strict: "It only fails without strict mode",
          },
          "contract",
          "A void function promises no usable result. If you want to return 5, type it number.",
        ),
        question(
          "q-exhaustive",
          "never-void",
          "You add `{ kind: \"triangle\" }` to the Shape union but forget a case in the switch. What happens at compile time?",
          {
            silent: "Nothing; the default still handles it",
            error: "assertNever(s) errors, because s is no longer never — the compiler finds the missed case",
            runtime: "It compiles and throws only when a triangle arrives",
          },
          "error",
          "When a union grows, the leftover in the default stops being never, and the never parameter rejects it. That is the exhaustiveness trick.",
          { difficulty: 3 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Structural types for data shapes: interfaces and type aliases describing what a value must have",
      "unknown for anything that crosses a boundary: JSON, fetch responses, user input",
      "never for functions that always throw and for exhaustive union checks",
      "void for callbacks and functions whose result callers should ignore",
    ],
    avoid: [
      "any as a default or to silence the compiler; contain it at untyped boundaries",
      "Using an interface or type alias as a value; they are erased at compile time",
      "Assuming same shape means same meaning; add a unit or brand field when it matters",
    ],
  },

  explain: {
    prompt: "Why does TypeScript accept a class instance where an interface is expected, why can't you use an interface at run time, and when should you choose unknown over any?",
    modelAnswer:
      "TypeScript is structural: compatibility is decided by shape, not by name or class. A value fits a type when it has the required members with compatible types, so a class instance, a literal or a same-shaped type from another file all work. Interfaces and type aliases are erased at compile time, so they only exist in the type space and cannot be used as values; classes and enums live in both. I choose unknown over any for external data because unknown accepts anything but blocks every use until I narrow it, while any disables checking for that value and everything derived from it. never marks positions that cannot be reached, which powers exhaustive checks, and void marks a return value callers should ignore.",
  },

  reviewQuestions: [
    reviewQuestion("r-shape", "structural", "What decides whether a value fits a TypeScript type?", { name: "The type's name and declaration keyword", shape: "Whether the value has the required members with compatible types", class: "Whether it was declared with class" }, "shape", "Structural typing compares members, not names."),
    reviewQuestion("r-excess", "structural", "A variable with extra properties is assigned to a narrower type. Does the compiler complain?", { yes: "Yes, extra properties are always an error", no: "No; the excess property check applies only to fresh object literals", onlystrict: "Only in strict mode" }, "no", "Fresh literals get the extra check; variables do not."),
    reviewQuestion("r-twospace", "two-spaces", "Why can't you write `console.log(User)` when User is an interface?", { erased: "Interfaces are erased at compile time; there is no runtime value", slow: "It would work but be slow", typeerr: "It prints undefined" }, "erased", "Types live in the type space only. Use a class, enum or schema object for runtime checks.", { difficulty: 2 }),
    reviewQuestion("r-unknown", "unknown-top", "What can you do with a value of type unknown?", { anything: "Anything, like any", store: "Store and pass it, but not read properties or call methods until narrowed", compare: "Only compare it to null" }, "store", "unknown is the safe top type: everything goes in, nothing comes out without a check."),
    reviewQuestion("r-any", "any-optout", "What does typing a value as any do to the code around it?", { local: "It disables checking only on that one line", spreads: "Checking stops for that value and everything derived from it", runtime: "It adds run time checks" }, "spreads", "any propagates through expressions, so one any can untype a whole function."),
    reviewQuestion("r-never", "never-void", "A switch over a union ends with `default: assertNever(x)`. What happens when a new union member is added but no case handles it?", { ok: "Nothing; the default catches it", error: "A compile error, because x is no longer never", warn: "A lint warning only" }, "error", "The leftover stops being never, so the never parameter rejects it."),
  ],

  summary: [
    "TypeScript is structural: a value fits a type by shape, not by name",
    "Types and values are separate worlds; interfaces are erased and cannot be used as values",
    "unknown accepts anything but requires narrowing; any disables checking and spreads",
    "never is the bottom type for impossible values and exhaustive checks",
    "void means the return value is meant to be ignored",
    "Types catch shape mistakes at compile time; they cannot check units or meaning",
  ],

  sources: [
    { label: "TypeScript Handbook: Type Compatibility", url: "https://www.typescriptlang.org/docs/handbook/type-compatibility.html" },
    { label: "TypeScript Handbook: Typeof Types", url: "https://www.typescriptlang.org/docs/handbook/2/typeof-types.html" },
    { label: "TypeScript Handbook: Functions — other types to know about (void, never)", url: "https://www.typescriptlang.org/docs/handbook/2/functions.html#other-types-to-know-about" },
    { label: "TypeScript Handbook: Basic Types (type erasure)", url: "https://www.typescriptlang.org/docs/handbook/2/basic-types.html" },
    { label: "TypeScript Handbook: Declaration Files Deep Dive (types vs values)", url: "https://www.typescriptlang.org/docs/handbook/declaration-files/deep-dive.html" },
    { label: "TypeScript 3.0 release notes: the unknown type", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-0.html#new-unknown-top-type" },
  ],
};
