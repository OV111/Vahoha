// Same shape as ts-typed-api-data.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-narrowing",
  title: "How TypeScript narrows types",
  mystery: "The function accepted `string | number` and inside `if (typeof x === \"string\")` the compiler suddenly knew every string method. Same variable, same declaration — different type. What changed it?",
  minutes: 40,
  lang: "ts",
  requires: ["ts-object-types", "ts-tagged-unions"],

  shortAnswer:
    "Narrowing is the compiler's flow analysis: inside a branch guarded by typeof, instanceof, in, a discriminant check or a truthiness test, the variable's type shrinks to what the check proved. The declared type never changes; the narrowed type applies only on that path. An exhaustive switch leaves never, which is how the compiler proves no case was missed.",

  ideas: [
    { id: "flow-analysis", text: "The checker tracks what each branch proves and shrinks the type inside it" },
    { id: "typeof-guards", text: "typeof, instanceof, Array.isArray and the in operator are the main narrowing guards" },
    { id: "truthiness", text: "if (x) removes falsy members; === and !== narrow literal unions" },
    { id: "discriminant", text: "A literal tag field narrows a union to one variant" },
    { id: "never-proof", text: "A fully handled union leaves never in the default branch — the exhaustiveness proof" },
  ],

  misconceptions: [
    {
      id: "narrowing-declares",
      belief: "narrowing changes the variable's declared type permanently",
      correction: "Narrowing is per-path. Inside the guarded branch the type is smaller; after the branch it is the declared union again (or the joined result of both paths).",
    },
    {
      id: "truthy-safe",
      belief: "if (x) proves x is a non-empty string",
      correction: "Truthiness removes only the falsy members of the union: null, undefined, 0, \"\", false, NaN. A remaining string can still be empty only if empty string wasn't in the union — check the actual union members.",
    },
    {
      id: "in-checks-type",
      belief: "the in operator proves the object's declared type",
      correction: "'prop' in obj narrows structurally at run time and in types, but it checks property presence, not the declared class — two different shapes with the same key both pass.",
    },
  ],

  sections: [
    {
      id: "how",
      title: "What the checker does",
      simpler:
        "The compiler reads your if-statements like a detective reading clues. Each condition is evidence; inside the branch, the detective only considers suspects that fit the evidence.",
      blocks: [
        text(
          "how-1",
          `TypeScript's checker does **control-flow analysis**: it walks your code path by path and tracks what each test proves about each variable. The declared type never changes — \`let x: string | number\` stays that — but inside \`if (typeof x === "string")\` the checker treats \`x\` as \`string\`, because that is the only possibility left on that path.

The narrowing survives until something could invalidate it: a function call that might reassign \`x\`, an assignment, or the end of the block. After the if/else, the checker **joins** the paths: \`x\` is \`string | number\` again, unless both branches narrowed to the same type.

This is why narrowing is safe and powerful: it is not a cast you asked for, it is what the code's own logic already guarantees.`,
        ),
        {
          id: "how-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function describe(x: string | number | null) {
  if (x === null) return "nothing";
  // here x is string | number — null was removed
  if (typeof x === "string") {
    return x.toUpperCase();   // x: string on this path
  }
  return x.toFixed(2);        // x: number here
}

// assignments reset narrowing:
let y: string | number = 1;
if (typeof y === "string") {
  y = 42;                     // y is number again from here
  // y.toUpperCase();         // Error: Property does not exist on type 'number'`,
        },
        question(
          "q-path",
          "flow-analysis",
          "After the if/else in `describe`, what is the type of `x`?",
          {
            union: "string | number | null — paths join back to the declared type",
            never: "never",
            string: "string",
          },
          "union",
          "Narrowing is per-path. Once the branches merge, the checker unions what each path proved.",
        ),
        question(
          "q-reset",
          "flow-analysis",
          "Inside `if (typeof y === \"string\")`, you write `y = 42`. What is y's type on the next line?",
          {
            number: "number — the assignment re-narrows it",
            string: "string — narrowing persists",
            union: "string | number",
          },
          "number",
          "Assignments are flow events: the checker trusts the new value's type from that point.",
        ),
      ],
    },
    {
      id: "typeof-guards",
      title: "The narrowing guards",
      simpler:
        "Each guard is a different kind of evidence: typeof asks 'what species?', instanceof asks 'which family?', in asks 'does the box have this slot?', Array.isArray asks 'is it a list?'.",
      blocks: [
        text(
          "guards-1",
          `The guards that do the work:

- **\`typeof x === "string" | "number" | "boolean" | "undefined" | "object" | "function" | "symbol" | "bigint"\`** — narrows primitives. Note \`typeof null === "object"\`, a famous trap.
- **\`x instanceof Class\`** — narrows to the class (and its subclasses).
- **\`Array.isArray(x)\`** — narrows \`T[]\` out of unions containing arrays.
- **\`"prop" in obj\`** — narrows unions by property presence.
- **\`x !== null && x !== undefined\`** or simply **\`if (x)\`** — removes null/undefined and other falsy members.
- **Discriminant checks** like \`x.kind === "circle"\` or \`x.status === 200\` — narrow tagged unions (previous topic).

Combine them freely: \`if (typeof x === "object" && x !== null && "name" in x)\` is the standard 'is this a named thing?' ladder for \`unknown\` data.`,
        ),
        {
          id: "guards-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function area(shape: unknown): number {
  if (typeof shape !== "object" || shape === null) {
    throw new Error("not a shape");
  }
  if ("radius" in shape) {
    // shape is object & Record<"radius", unknown> — still need the value's type
    const r = shape.radius;
    if (typeof r === "number") return Math.PI * r * r;
  }
  if ("side" in shape) { /* ... */ }
  return 0;
}

// instanceof narrows class unions:
class Dog { bark() {} }
class Cat { meow() {} }
function speak(pet: Dog | Cat) {
  if (pet instanceof Dog) pet.bark();  // Dog on this path
  else pet.meow();                     // Cat here`,
        },
        question(
          "q-instanceof",
          "typeof-guards",
          "What does `pet instanceof Dog` narrow `pet: Dog | Cat` to inside the if?",
          {
            dog: "Dog (and subclasses of Dog)",
            union: "Still Dog | Cat",
            object: "object",
          },
          "dog",
          "instanceof checks the prototype chain; inside the branch the type is Dog-side.",
        ),
        question(
          "q-in-guard",
          "typeof-guards",
          "For `shape: { radius: number } | { side: number }`, what does `\"radius\" in shape` prove?",
          {
            radius: "shape has radius — narrows to the first variant (when types allow)",
            both: "shape has both fields",
            runtime: "Nothing at compile time; in is runtime only",
          },
          "radius",
          "in narrows unions by discriminating property presence, as long as the variants are distinguishable by that key.",
          { difficulty: 2 },
        ),
        realCase(
          "guards-case",
          "The typeof null trap",
          "A validator did `if (typeof value === \"object\") { return value.name; }` on API data typed unknown.",
          "Records with a literal null crashed the page: typeof null is \"object\", so null slipped into the branch and .name threw.",
          "typeof cannot distinguish null from objects; the check needed `value !== null` too.",
          "The guard became `typeof value === \"object\" && value !== null && \"name\" in value`, and a schema validator now runs before any property access.",
        ),
      ],
    },
    {
      id: "truthiness",
      title: "Equality and truthiness narrowing",
      simpler:
        "Checking `x === \"done\"` is like matching one exact word on a list of allowed words — everything else drops off. Checking `if (x)` just removes the empty seats.",
      blocks: [
        text(
          "equality-1",
          `Two everyday narrowings:

**Equality**: \`x === "done"\`, \`x !== null\`, \`status === 200\`. Comparing against a literal removes every union member that cannot equal it. \`x === null\` and \`x !== undefined\` are the standard null guards; \`x == null\` (loose) covers both at once but most style guides ban \`==\`.

**Truthiness**: \`if (x)\` removes the falsy members — \`null\`, \`undefined\`, \`0\`, \`""\`, \`false\`, \`NaN\`. What remains depends on the union: \`if (x)\` on \`string | null\` leaves \`string\`. Note that \`""\` is a string AND falsy, so at run time x is guaranteed non-empty — but the type cannot express 'non-empty string', so it just says string. The narrowing is real at run time and invisible in the type.

The trap: \`if (count)\` treats \`0\` as absent. When 0 is a real value, write \`count !== undefined\` or \`count != null\` explicitly.`,
        ),
        {
          id: "equality-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type State = "idle" | "loading" | "done" | "error";

function label(s: State) {
  if (s === "done") return "Finished";
  // s is "idle" | "loading" | "error" here
  if (s !== "error") return "Working";
  return "Failed";   // s is "error"
}

// truthiness on unions:
function name(user: { name?: string } | null) {
  if (user?.name) return user.name.toUpperCase();
  // user?.name truthy => string, non-empty at run time
  return "anon";
}

// the 0 trap:
function show(count: number | undefined) {
  if (count) return count;        // 0 falls through — bug if 0 is real
  return "many";
}
// fix: if (count !== undefined) return count;`,
        },
        question(
          "q-truthy-type",
          "truthiness",
          "For `x: string | null`, what does the compiler think `x` is inside `if (x)`?",
          {
            string: "string — null is removed; the type cannot express 'non-empty'",
            nonempty: "A special non-empty-string type",
            any: "any",
          },
          "string",
          "Truthiness removes falsy union members; 'non-empty string' is not expressible, so the type just says string.",
        ),
        question(
          "q-zero",
          "truthiness",
          "`if (count)` where count is a real number that can be 0. What is the bug?",
          {
            zero: "0 is falsy, so a legitimate 0 takes the wrong branch",
            type: "The compiler rejects it",
            none: "No bug; 0 is truthy in TS",
          },
          "zero",
          "0 is falsy in JavaScript. When zero is meaningful, compare explicitly: count !== undefined or count != null.",
        ),
      ],
    },
    {
      id: "never",
      title: "never in exhaustive checks",
      simpler:
        "After sorting every piece of mail, the 'leftover' tray should be empty. If a letter is still in it, the sorting was incomplete — and the machine that only accepts an empty tray refuses to run.",
      blocks: [
        text(
          "never-1",
          `When every variant of a union is handled, the type left in the default branch is \`never\` — the bottom type, 'no possible value'. You exploit this to prove exhaustiveness:

\`\`\`ts
function assertNever(x: never): never {
  throw new Error("Unhandled case: " + JSON.stringify(x));
}

switch (shape.kind) {
  case "circle": /* ... */ break;
  case "square": /* ... */ break;
  default: return assertNever(shape); // shape: never — all covered
}
\`\`\`\`

Add a variant to the union and forget its case: \`shape\` in default is no longer \`never\`, and \`assertNever(shape)\` fails to compile with 'Argument of type ... is not assignable to parameter of type never'. The build catches the missing branch before it ships.

This is the same mechanism as discriminated-union narrowing: the tag field narrows each case, and after all cases the remainder is empty. It is the reason large switches over API states, AST nodes and protocol messages stay maintainable.`,
        ),
        {
          id: "never-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Event =
  | { type: "click"; x: number; y: number }
  | { type: "key"; key: string }
  | { type: "scroll"; dy: number };

function handle(e: Event) {
  switch (e.type) {
    case "click": return e.x + e.y;
    case "key": return e.key.length;
    case "scroll": return e.dy;
    default: return assertNever(e); // e: never — exhaustive
  }
}

// add { type: "resize" } to Event and forget the case:
// Error: Argument of type '{ type: "resize"; ... }' is not assignable
//        to parameter of type 'never'.`,
        },
        question(
          "q-leftover",
          "never-proof",
          "In the default branch of an exhaustive switch, what is the narrowed type of the discriminated value?",
          {
            never: "never — every variant was eliminated",
            union: "The full union again",
            any: "any",
          },
          "never",
          "Each case removes its variant; a complete switch leaves nothing, which is never.",
        ),
        question(
          "q-assert",
          "never-proof",
          "Why does `assertNever(x)` take `x: never` instead of just throwing?",
          {
            proof: "The never parameter makes an unhandled variant a compile error; a plain throw would compile anyway",
            runtime: "It runs faster",
            log: "It logs better",
          },
          "proof",
          "The type signature is the check: only never is assignable to never, so any leftover fails the build.",
          { difficulty: 2 },
        ),
        realCase(
          "never-case",
          "The event type that grew silently",
          "An analytics pipeline switched over a tagged union of event types with an assertNever default. Six months later a new 'scroll_depth' event was added to the union.",
          "The deploy failed type-check: the new variant had no case. The team had assumed the default would just ignore it.",
          "assertNever turned 'forgot a case' into a build error — working as designed, but surprising to devs who expected a runtime fallback.",
          "The scroll_depth case was added with real handling, and the team documented that assertNever defaults are intentional exhaustiveness gates, not fallbacks.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "typeof/instanceof/in/Array.isArray for runtime-shaped data (unknown, JSON, unions)",
      "Discriminant checks for tagged unions",
      "assertNever in switch defaults for exhaustiveness",
      "Explicit !== checks when 0, \"\" or false are real values",
    ],
    avoid: [
      "if (x) when falsy values like 0 or \"\" are meaningful",
      "typeof x === \"object\" without a null check",
      "Assuming narrowing persists across assignments or function calls",
    ],
  },

  explain: {
    prompt: "How does TypeScript's control-flow narrowing work, which guards exist, and how does never prove a switch is exhaustive?",
    modelAnswer:
      "The checker performs control-flow analysis: the declared type never changes, but inside a guarded branch the variable's type shrinks to what the test proves, and after the branches merge the paths join back. The main guards are typeof for primitives, instanceof for classes, Array.isArray for arrays, the in operator for property presence, equality checks against literals, truthiness for removing falsy members, and discriminant checks on tagged unions. Narrowing resets on assignment and does not survive calls that could mutate the variable. When every union variant is handled in a switch, the leftover in default is never; passing it to assertNever(x: never) makes any forgotten variant a compile error, which is the standard exhaustiveness proof. Watch the traps: typeof null is 'object', if (x) treats 0 as absent, and 'non-empty string' cannot be expressed in the type.",
  },

  reviewQuestions: [
    reviewQuestion("r-flow", "flow-analysis", "Does narrowing change a variable's declared type?", { no: "No, it shrinks the type per path; the declaration is unchanged", yes: "Yes, permanently", cast: "Only with a cast" }, "no", "Narrowing is control-flow analysis, not reassignment."),
    reviewQuestion("r-guards", "typeof-guards", "Which guard narrows `unknown` data that is an array?", { isarray: "Array.isArray(x)", typeof: 'typeof x === "array"', in: '"length" in x' }, "isarray", "typeof has no 'array' result; Array.isArray is the guard."),
    reviewQuestion("r-truthy", "truthiness", "if (x) on x: string | null removes...", { null: "null and the empty string at run time; the type becomes string", nothing: "Nothing at type level", undef: "Only undefined" }, "null", "Truthy narrowing removes falsy members; '' is a runtime fact the type cannot express."),
    reviewQuestion("r-zero", "truthiness", "count can legitimately be 0. Which check is correct?", { neq: "count !== undefined", truthy: "if (count)", eq: "count === 0" }, "neq", "0 is falsy; explicit comparison preserves it."),
    reviewQuestion("r-never", "never-proof", "In an exhaustive switch's default, the discriminated value has type...", { never: "never", union: "the full union", any: "any" }, "never", "All variants were eliminated; never proves completeness."),
    reviewQuestion("r-in", "typeof-guards", "What does '\"radius\" in shape' check?", { prop: "Property presence at run time, narrowing unions by key", type: "The declared class", value: "The value's type" }, "prop", "in narrows structurally by key presence."),
  ],

  summary: [
    "Narrowing shrinks a type per code path; the declaration never changes",
    "Guards: typeof, instanceof, in, Array.isArray, equality, truthiness, discriminants",
    "Narrowing resets on assignment and does not cross calls that could mutate",
    "if (x) removes falsy members; 0 and \"\" need explicit checks when real",
    "typeof null is 'object' — always pair object checks with !== null",
    "assertNever in a switch default proves exhaustiveness at compile time",
  ],

  sources: [
    { label: "TypeScript Handbook: Narrowing", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html" },
    { label: "TypeScript Handbook: Control Flow Analysis", url: "https://www.typescriptlang.org/docs/handbook/2/control-flow-analysis.html" },
    { label: "TypeScript Handbook: Discriminated Unions", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions" },
    { label: "TypeScript Handbook: The instanceof operator", url: "https://www.typescriptlang.org/docs/handbook/2/classes.html" },
    { label: "TypeScript docs: Every day types — narrowing", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html" },
  ],
};
