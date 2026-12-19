// Same shape as ts-narrowing.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-guards-assertions",
  title: "Guards, assertions and overloads",
  mystery: "The validator ran, the data was fine, and the compiler still refused to believe it. Someone 'fixed' it with `as User` and the bug came back a month later. There was a third option between trusting and forcing. What was it?",
  minutes: 40,
  lang: "ts",
  requires: ["ts-narrowing"],

  shortAnswer:
    "When built-in narrowing is not enough, you can teach the compiler: a type predicate (x is T) narrows inside an if, an assertion function (asserts x is T) throws when the check fails, and `as` or `!` force the type without proof. Overload signatures give one function different typed signatures per call shape. Prefer guards and assertions; reach for as and ! only at boundaries you cannot prove.",

  ideas: [
    { id: "predicate", text: "A function returning `x is T` narrows its argument inside if/else branches" },
    { id: "assertion-fn", text: "An asserts x is T function throws on failure, so code after the call is narrowed" },
    { id: "escape-hatches", text: "as T and the non-null operator ! force types without proof; they bypass the checker" },
    { id: "overloads", text: "Overload signatures describe several call shapes; the implementation signature stays hidden" },
    { id: "honest-guard", text: "A good guard checks the real invariant, not just casts — the compiler trusts whatever you claim" },
  ],

  misconceptions: [
    {
      id: "as-is-safe",
      belief: "`as T` is a checked conversion the compiler verifies",
      correction: "as is a promise, not a proof. It silences the checker for that expression even when the claim is false. It is for cases the compiler cannot see, never for fixing a real mismatch.",
    },
    {
      id: "predicate-verifies",
      belief: "a type predicate function verifies its claim at compile time",
      correction: "The compiler trusts the predicate's return type completely. If isUser lies, everything downstream is wrong — the predicate body is the only real check.",
    },
    {
      id: "bang-fixes",
      belief: "adding ! everywhere is a quick way to handle undefined",
      correction: "! tells the compiler 'trust me, it exists'. If it does not, you get the same crash, now with the compiler's blessing. Fix the cause or use a real check.",
    },
  ],

  sections: [
    {
      id: "predicates",
      title: "Type predicate functions",
      simpler:
        "A predicate is a customs officer who stamps your bag 'contains books' after inspecting it. Everything downstream trusts the stamp — so the inspection has to be real.",
      blocks: [
        text(
          "predicates-1",
          `When a check is too complex for built-in narrowing, write a function whose return type is a **type predicate**: \`x is T\`.

\`\`\`ts
function isUser(value: unknown): value is User {
  return (
    typeof value === "object" && value !== null &&
    "id" in value && "email" in value
  );
}

if (isUser(data)) {
  data.email; // data: User inside the branch
}
\`\`\`\`

Two rules:

1. The predicate's parameter type must be a supertype of the narrowed type (\`unknown\` works for everything).
2. The compiler believes the predicate **completely** — it does not check that your function actually verifies anything. \`return true\` inside isUser compiles and poisons every caller.

Predicates compose: \`isString\`, \`isNonEmptyArray\`, \`isAdmin\`. They are the clean way to wrap 'is this shape?' logic so call sites get narrowing for free.`,
        ),
        {
          id: "predicates-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface User { id: number; email: string }

function isUser(v: unknown): v is User {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.id === "number" && typeof o.email === "string";
}

declare const payload: unknown;

if (isUser(payload)) {
  payload.email.toUpperCase(); // payload: User here
} else {
  // payload is still unknown — the predicate only narrows the true branch
}

// a lying predicate compiles and corrupts:
function fakeIsUser(v: unknown): v is User { return true; }
if (fakeIsUser(payload)) payload.email; // unchecked!`,
        },
        question(
          "q-predicate",
          "predicate",
          "What does the compiler do with the body of an `is User` predicate?",
          {
            trust: "Nothing — it trusts the declared return type completely",
            verify: "It verifies the checks inside match User",
            warn: "It warns if the body is too simple",
          },
          "trust",
          "Type predicates are claims. The compiler cannot prove your runtime check matches the type; a wrong predicate is worse than no predicate.",
        ),
        question(
          "q-param",
          "predicate",
          "Which signature is valid for narrowing `unknown` data to `User`?",
          {
            good: "function isUser(v: unknown): v is User",
            bad: "function isUser(v: User): v is User",
            wrong: "function isUser(v: unknown): v is string",
          },
          "good",
          "The input must be a supertype of the target (unknown accepts anything); the predicate names the narrowed type.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "assertions",
      title: "Assertion functions",
      simpler:
        "A predicate stamps the bag and hands it back for you to open. An assertion function is the officer who either stamps it or throws you out of the building — after the call, only stamped bags exist.",
      blocks: [
        text(
          "assertions-1",
          `An **assertion function** declares \`asserts x is T\` (or \`asserts x\`). It returns nothing; instead it **throws** when the check fails. After the call, the compiler treats \`x\` as \`T\` — there is no else branch, because failure means the program already stopped.

\`\`\`ts
function assertUser(v: unknown): asserts v is User {
  if (!isUser(v)) throw new Error("not a user");
}

assertUser(payload);
payload.email; // payload: User — no if needed
\`\`\`

Use assertions at boundaries: after parsing config, loading env vars, validating a cached blob. The function's job is 'make this true or die'. Because it throws, the code after it can assume the type — which is exactly what you want for invariants that must hold.

Plain \`asserts x\` (no \`is T\`) narrows \`x\` to non-null/non-undefined — the built-in \`asserts condition\` form for 'this must be truthy'.`,
        ),
        {
          id: "assertions-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function assertIsNumber(v: unknown): asserts v is number {
  if (typeof v !== "number") throw new TypeError("expected number");
}

function assertPresent<T>(v: T | null | undefined): asserts v is T {
  if (v === null || v === undefined) throw new Error("missing value");
}

// usage — no branching, just a contract:
const raw: unknown = JSON.parse(text);
assertIsNumber(raw);
raw.toFixed(2); // raw: number

const maybe: string | undefined = getName();
assertPresent(maybe);
maybe.toUpperCase(); // maybe: string`,
        },
        question(
          "q-assert-vs-predicate",
          "assertion-fn",
          "How does an assertion function differ from a type predicate in usage?",
          {
            throw: "It throws on failure, so code after the call is narrowed with no if/else",
            return: "It returns a boolean you must check",
            same: "They are identical",
          },
          "throw",
          "asserts x is T narrows unconditionally after the call; failure exits via throw.",
        ),
        question(
          "q-assert-truthy",
          "assertion-fn",
          "What does `asserts v` (without `is T`) narrow?",
          {
            truthy: "v to its non-falsy type — removes null/undefined/0/\"\"/false",
            any: "v to any",
            nothing: "Nothing; it is a no-op",
          },
          "truthy",
          "Bare asserts v means 'v is truthy'; the compiler removes the falsy members.",
          { difficulty: 2 },
        ),
        realCase(
          "assertions-case",
          "The config that loaded wrong",
          "A service read PORT from env as a string and did Number(process.env.PORT) everywhere it was needed.",
          "When PORT was unset, Number(undefined) gave NaN, the server listened on a random port, and health checks failed silently for an hour.",
          "The conversion happened per call site; nothing asserted the value was a valid port at startup.",
          "A startup assertEnv() with assertion functions validated every required var once; after it ran, PORT was typed number and guaranteed valid.",
        ),
      ],
    },
    {
      id: "escape",
      title: "as, ! and when to use them",
      simpler:
        "as and ! are the 'ignore previous instructions' sticker for the compiler. Legitimate at the border of what types can express; a cry for help everywhere else.",
      blocks: [
        text(
          "escape-1",
          `Two escape hatches bypass the checker:

- **\`value as T\`** — asserts the value is T. The compiler allows it when the types overlap 'sufficiently'; \`as unknown as T\` goes through unknown for anything. No runtime effect at all.
- **\`value!\`** — the non-null operator: asserts the value is not null/undefined. \`user!.name\` compiles even if user can be undefined.

Legitimate uses are rare and specific: interop with untyped libraries where you genuinely know more than the types say; test mocks; migrating legacy code one file at a time. The smell test: if you cannot write a sentence explaining *why the compiler is wrong here*, it is a bug you're hiding, not a limitation you're working around.

Prefer, in order: fix the type → narrow with a guard → assertion function → \`as\` → \`!\`. Each step down gives up more safety.`,
        ),
        {
          id: "escape-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Config { port: number }

const raw = JSON.parse(text) as Config;   // claim, not proof
// if raw is actually { port: "3000" }, the type lied and .toFixed crashes

// safer ladder:
const cfg = parseConfig(text);           // returns Config | null
if (cfg) cfg.port.toFixed(0);            // narrowed, no cast

// the double-cast escape hatch:
const anything = {} as unknown as Config; // compiles; almost always a smell

// non-null assertion:
const el = document.getElementById("app")!; // 'it exists, trust me'
el.textContent = "hi";`,
        },
        compare(
          "escape-compare",
          `const data = res.json() as User;
data.email.toUpperCase(); // compiles; crashes if server lied`,
          `const data: unknown = await res.json();
if (isUser(data)) data.email.toUpperCase(); // checked`,
          "as bypasses the checker at the boundary; unknown plus a guard keeps it honest.",
        ),
        question(
          "q-as",
          "escape-hatches",
          "What does `x as T` actually do at run time?",
          {
            nothing: "Nothing — it is erased; it only changes what the compiler believes",
            convert: "It converts x to T",
            check: "It validates x is T",
          },
          "nothing",
          "as is compile-time only. It cannot fix data; it only silences the checker.",
        ),
        question(
          "q-bang",
          "escape-hatches",
          "When is `user!.name` acceptable?",
          {
            dom: "When an earlier check or framework guarantee proves user exists and types can't see it",
            lazy: "Whenever the compiler complains about possibly-undefined",
            never: "Never, under any circumstances",
          },
          "dom",
          "! is for invariants the type system cannot express — not for silencing real uncertainty.",
          { difficulty: 2 },
        ),
        realCase(
          "escape-case",
          "The ! that shipped a crash",
          "A form handler did `document.getElementById('email')!.value` because 'the input is always there'.",
          "A/B testing renamed the input's id; every submit crashed with cannot read 'value' of null — and the compiler had been told to trust it.",
          "The ! suppressed the null check the compiler correctly demanded. The id lived in markup the types never saw.",
          "The lookup moved behind a guard that throws a clear error naming the missing element, and the id became a shared constant used by both markup and code.",
        ),
      ],
    },
    {
      id: "overloads",
      title: "Overload signatures",
      simpler:
        "A function with several labeled doors: 'two numbers in, number out' on one door, 'two strings in, string out' on another. The building only shows the labels; the machinery inside stays hidden.",
      blocks: [
        text(
          "overloads-1",
          `**Overloads** let one function name have several typed signatures. You write the signatures callers see, then one implementation that handles them all:

\`\`\`ts
function pick<T, K extends keyof T>(obj: T, key: K): T[K];
function pick(obj: object, key: string | number | symbol) {
  return (obj as Record<string | number | symbol, unknown>)[key];
}
\`\`\`

Callers only see the overload signatures — the implementation signature is not callable from outside. Each overload is checked independently: \`pick(user, "name")\` returns the exact property type.

Overloads shine for functions whose return type depends on argument *types*, not just values: \`parse(json: string): unknown\` vs \`parse(json: object): object\`, or APIs like \`Array.from\` with iterable vs array-like inputs. For simple cases a generic does the same job with less ceremony — reach for overloads when the shapes genuinely differ.`,
        ),
        {
          id: "overloads-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `function format(value: string): string;
function format(value: number): string;
function format(value: string | number): string {
  return String(value);
}

format("x");   // ok: matches first overload
format(42);    // ok: matches second
// format(true); // Error: no overload matches

// implementation signature is NOT callable:
// format("x" as string | number); // still ok — but a 3rd arg errors everywhere`,
        },
        question(
          "q-overload",
          "overloads",
          "Which signature can callers use?",
          {
            sigs: "Only the overload signatures, never the implementation signature",
            impl: "The implementation signature",
            all: "All of them equally",
          },
          "sigs",
          "The implementation signature is hidden; callers match against the declared overloads.",
        ),
        question(
          "q-overload-vs-generic",
          "overloads",
          "When is an overload better than a generic?",
          {
            shapes: "When argument types produce genuinely different return shapes that a single generic can't express",
            always: "Always; generics are obsolete",
            never: "Never; use generics",
          },
          "shapes",
          "Generics handle 'same shape, different type'. Overloads handle 'different shapes entirely'.",
          { difficulty: 2 },
        ),
        realCase(
          "overloads-case",
          "The logger that returned the wrong type",
          "A log() helper was typed (value: any) => void. Callers passed strings, numbers and Error objects interchangeably.",
          "A caller did log(err).stack expecting a string; when err was a string already, .stack was undefined and the log line printed 'undefined'.",
          "any erased the distinction between 'log this value' and 'log this error's stack'; the return/param contract was never modeled.",
          "Overloads now type each input: log(value: string), log(value: Error), log(value: object). Passing a string where an Error's fields are read is a compile error.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Type predicates (x is T) for reusable 'is this shape?' checks on unknown data",
      "Assertion functions for invariants that must hold or the program should die",
      "Overloads when one function name serves genuinely different typed call shapes",
      "as and ! only at boundaries the compiler cannot see, with a comment saying why",
    ],
    avoid: [
      "as T to silence a real type mismatch — fix the type or narrow instead",
      "! on values that might actually be null; it converts a compiler error into a runtime crash",
      "Predicates whose body does not actually verify the claimed type",
    ],
  },

  explain: {
    prompt: "How do type predicates, assertion functions, as/! and overloads differ, and when is each the right tool?",
    modelAnswer:
      "A type predicate function returns `x is T` and narrows its argument inside if/else branches; the compiler trusts the claim completely, so the body must really check. An assertion function declares `asserts x is T` (or `asserts x`) and throws on failure, narrowing unconditionally after the call — ideal for invariants at boundaries like config or env loading. `as T` and `!` are escape hatches that bypass the checker with no runtime effect; they are legitimate only where the compiler cannot see an invariant, never to silence a real mismatch — prefer fixing the type, then a guard, then an assertion function, then as, then !. Overload signatures give one function multiple typed call signatures while hiding the implementation, for cases where argument types produce genuinely different shapes that a single generic cannot express.",
  },

  reviewQuestions: [
    reviewQuestion("r-predicate", "predicate", "What must a type predicate's body do?", { verify: "Actually check the invariant — the compiler trusts the claim blindly", nothing: "Nothing; it is ignored", cast: "Cast the value internally" }, "verify", "x is T is a promise; a lying predicate corrupts every caller."),
    reviewQuestion("r-assert", "assertion-fn", "After `assertUser(payload)` where the function is `asserts v is User`, what is payload's type?", { user: "User — narrowed unconditionally", unknown: "Still unknown", union: "User | unknown" }, "user", "The call either returns (type holds) or throws; there is no else."),
    reviewQuestion("r-bang", "escape-hatches", "value! does what?", { nonnull: "Asserts non-null/non-undefined, erasing those types", runtime: "Throws if null", check: "Validates the value" }, "nonnull", "It is compile-time only; a wrong claim crashes at run time."),
    reviewQuestion("r-as", "escape-hatches", "`x as T` at run time...", { nothing: "Does nothing; types are erased", convert: "Converts x", validate: "Validates x" }, "nothing", "as only changes what the compiler believes."),
    reviewQuestion("r-overload", "overloads", "Who can call the implementation signature of an overloaded function?", { nobody: "Nobody outside; only the overload signatures are callable", callers: "Any caller", internal: "Only the function itself" }, "nobody", "The implementation signature is hidden from callers."),
    reviewQuestion("r-order", "escape-hatches", "Rank these from safest to least safe for handling a maybe-undefined value.", { order: "Guard check, assertion function, as, !", reverse: "!, as, assertion, guard", same: "All equal" }, "order", "Each step trades proof for convenience."),
  ],

  summary: [
    "x is T predicates narrow inside if/else; the compiler trusts them blindly",
    "asserts x is T throws on failure and narrows after the call",
    "as and ! bypass the checker with zero runtime effect — last resorts",
    "Overloads give one name several typed signatures; implementation stays hidden",
    "Prefer: fix type → guard → assertion → as → !",
    "A predicate that does not verify its claim is worse than no predicate",
  ],

  sources: [
    { label: "TypeScript Handbook: Narrowing — user-defined type guards", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates" },
    { label: "TypeScript Handbook: Assertion Functions", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-7.html#assertion-functions" },
    { label: "TypeScript Handbook: More on Functions — overloads", url: "https://www.typescriptlang.org/docs/handbook/2/functions.html#function-overloads" },
    { label: "TypeScript Handbook: Type Assertions", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions" },
    { label: "TypeScript docs: Non-null assertion operator", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-0.html#non-null-assertion-operator" },
  ],
};
