// Same shape as ts-type-system.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-compiler-setup",
  title: "The compiler pipeline, erasure and tsconfig",
  mystery: "The build printed eleven type errors and still produced a dist folder full of JavaScript. A teammate deleted the folder, sure the build had failed. It hadn't. Why does tsc keep going?",
  minutes: 35,
  lang: "ts",
  requires: ["ts-type-system"],

  shortAnswer:
    "tsc parses your files, type-checks them, then emits plain JavaScript. Type errors are reported but do not stop the emit unless noEmitOnError is set. All types are erased in that emit, though enums and parameter properties leave runtime code behind. tsconfig.json controls the whole run: which files, which target and module format, and the strict family of checks.",

  ideas: [
    { id: "pipeline", text: "tsc parses, type-checks, then emits; type errors are reported but emit continues unless noEmitOnError is set" },
    { id: "erasure", text: "Type annotations are erased from the output; the running code is plain JavaScript" },
    { id: "enum-survives", text: "Not everything is erased: enums and constructor parameter properties generate real runtime code" },
    { id: "tsconfig", text: "tsconfig.json controls the compile: files, target, module format and checker options in one place" },
    { id: "strict-family", text: "strict turns on a family of checks at once; strictNullChecks and noImplicitAny are the core" },
    { id: "indexed-access", text: "noUncheckedIndexedAccess adds undefined to index lookups, catching a crash strict alone misses" },
  ],

  misconceptions: [
    {
      id: "errors-stop-emit",
      belief: "if tsc reports type errors, it produces no output",
      correction: "By default tsc emits JavaScript even with type errors. Set noEmitOnError: true, or use tsc --noEmit for a pure check, if you want errors to block output.",
    },
    {
      id: "types-in-output",
      belief: "the compiled JavaScript still contains the type annotations",
      correction: "Types are erased. What remains is plain JS. Only a few constructs, like enums and parameter properties, generate runtime code from type-level syntax.",
    },
    {
      id: "strict-everything",
      belief: "strict mode catches every unsafe pattern",
      correction: "strict covers null checks, implicit any and a few more, but not index access: arr[i] still claims a defined value. noUncheckedIndexedAccess closes that gap.",
    },
  ],

  sections: [
    {
      id: "pipeline",
      title: "What tsc actually does",
      simpler:
        "tsc is a translator with a proofreader. It reads the whole book, marks the mistakes in the margin, and hands you the translated copy anyway — unless you tell it not to.",
      blocks: [
        text(
          "pipeline-1",
          `Running \`tsc\` does three jobs in order:

1. **Parse** every \`.ts\` file into a syntax tree. Syntax errors stop here.
2. **Check** the program against the types. This is where \`Type 'string' is not assignable to type 'number'\` comes from.
3. **Emit** JavaScript into \`outDir\` (or next to each file).

The part that surprises people: **type errors do not stop the emit**. Unless \`noEmitOnError\` is set, tsc prints every error and still writes the .js files. The errors are warnings about your types, not a failed build in the compiler's eyes. CI and editors usually run \`tsc --noEmit\`, which skips step 3 entirely: pure checking, no output.

Two flags worth knowing on day one: \`tsc --watch\` recompiles on save, and \`tsc --noEmit\` is what you run in CI and pre-commit hooks.`,
        ),
        {
          id: "pipeline-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// src/total.ts
export function total(prices: number[]) {
  return prices.reduce((sum, p) => sum + p, 0);
}

// Error: Argument of type 'string' is not assignable to parameter of type 'number'.
total([1, "oops", 3]);

// tsc still emits total.js unless noEmitOnError is set:
//   "use strict";
//   function total(prices) { ... }   // no types anywhere`,
        },
        question(
          "q-emit",
          "pipeline",
          "You run `tsc` on a file with a type error and no special flags. What happens?",
          {
            both: "It prints the error and still writes the .js file",
            stop: "It prints the error and writes nothing",
            silent: "It writes the .js file without printing the error",
          },
          "both",
          "Emit is independent of checking by default. noEmitOnError or --noEmit changes that.",
        ),
        question(
          "q-noemit",
          "pipeline",
          "What does `tsc --noEmit` do?",
          {
            check: "Parses and type-checks, but writes no JavaScript",
            nothing: "Skips checking entirely and just emits",
            fast: "Emits faster by skipping the checker",
          },
          "check",
          "--noEmit runs the check without the emit step. It is the standard CI and editor command.",
        ),
      ],
    },
    {
      id: "erasure",
      title: "Type erasure: what the output keeps",
      simpler:
        "The annotations are the scaffolding around a building. When construction ends, the scaffolding comes down. Almost everything type-level is scaffolding — but the elevator (enums, parameter properties) stays because the building uses it.",
      blocks: [
        text(
          "erasure-1",
          `Everything you write **only for the checker** disappears in the emit: parameter types, return types, \`interface\` and \`type\` declarations, \`as\` casts, generics on functions. The JavaScript that runs has none of it. That is why a type error cannot crash a program by itself, and why you cannot do \`instanceof\` against an interface — there is nothing left to check against.

Two constructs look like types but are **not** fully erased:

- \`enum\` compiles to a real object, because other code reads \`Direction.Up\` at run time.
- **Parameter properties** (\`constructor(private x: number)\`) compile to assignments in the constructor body.

TypeScript 5.8 added \`erasableSyntaxOnly\`, a flag that rejects syntax which would need non-erased output, so you can run your .ts files directly on Node's type stripping. If you want truly erasable-only code, turn it on.`,
        ),
        {
          id: "erasure-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Point { x: number; y: number }

enum Direction { Up, Down }   // NOT erased: emits a Direction object

class Vec {
  // parameter property: emits this.x = x in the constructor
  constructor(private x: number, public y: number) {}
}

function dist(a: Point, b: Point): number {  // all three annotations erased
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// import type is erased completely — use it for type-only imports
import type { Point as P } from "./types";`,
        },
        compare(
          "erasure-compare",
          `enum Color { Red, Green }
// emits: const Color = { Red: 0, Green: 1, ... } — a real object`,
          `type Color = "red" | "green";
// emits: nothing at all — only the union survives in the checker`,
          "enum generates runtime code; a type alias generates none. Prefer literal unions when you do not need the runtime object.",
        ),
        question(
          "q-enum",
          "enum-survives",
          "Which of these leaves code in the emitted JavaScript?",
          {
            enum: "enum Direction { Up }",
            iface: "interface Point { x: number }",
            type: "type Id = string",
          },
          "enum",
          "Enums exist at run time, so they must be emitted. Interfaces and type aliases are pure types and vanish.",
        ),
        realCase(
          "erasure-case",
          "The guard that guarded nothing",
          "A library shipped .js files built by tsc. A consumer wrote `if (user instanceof UserProfile)` where UserProfile came from a .d.ts that declared an interface.",
          "The check always failed in production, though it worked in the consumer's tests against the source .ts files.",
          "Interfaces are erased, so there is no UserProfile value at run time. instanceof threw a TypeError or compared against undefined.",
          "The .d.ts was changed to declare a class (or a const with a type), and the build now fails loudly if a type-only name leaks into runtime code.",
        ),
      ],
    },
    {
      id: "tsconfig",
      title: "tsconfig.json: one file runs the compile",
      simpler:
        "tsconfig is the recipe card for the whole kitchen. Which ingredients (files), which oven temperature (target), and which safety checks (strict) — written once, applied everywhere.",
      blocks: [
        text(
          "tsconfig-1",
          `\`tsconfig.json\` sits at the project root and tells tsc what to compile and how. The important parts:

- \`compilerOptions\`: everything about the output and the checker — \`target\`, \`module\`, \`moduleResolution\`, \`strict\`, \`outDir\`, \`noEmit\`.
- \`include\` / \`exclude\` / \`files\`: which .ts files belong to the program. Without \`include\`, tsc compiles everything under the folder.
- \`extends\`: inherit another config, so a team shares a base and each project adds its own.

A minimal strict setup looks like this:

\`\`\`json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noEmit": true
  },
  "include": ["src"]
}
\`\`\`

\`target\` picks the JavaScript version the emit targets; \`module\` and \`moduleResolution\` pick the module format and how imports are found. Those three interact, and getting them wrong is the most common config bug — a later topic covers module resolution in depth.`,
        ),
        {
          id: "tsconfig-code",
          type: "code",
          lang: "json",
          runnable: false,
          source: `{
  "compilerOptions": {
    "target": "ES2022",        // emit modern JS: optional chaining, etc.
    "module": "NodeNext",      // emit ESM or CJS based on package.json "type"
    "moduleResolution": "NodeNext",
    "strict": true,            // the whole strict family
    "noUncheckedIndexedAccess": true,
    "outDir": "dist",
    "rootDir": "src",
    "sourceMap": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["src/**/*.test.ts"]
}`,
        },
        question(
          "q-include",
          "tsconfig",
          "Your tsconfig has no `include` or `files`. What does tsc compile?",
          {
            all: "Every .ts file under the project folder (minus exclude and node_modules)",
            none: "Nothing; include is required",
            main: "Only index.ts",
          },
          "all",
          "With no file list, the program defaults to all TypeScript files in the containing directory tree.",
        ),
        question(
          "q-extends",
          "tsconfig",
          "A team shares `tsconfig.base.json`. How does a service use it?",
          {
            extends: '`{ "extends": "./tsconfig.base.json", "compilerOptions": { "outDir": "dist" } }`',
            copy: "Copy the whole file and edit it",
            env: "Set an environment variable",
          },
          "extends",
          "extends merges configs, so the shared strict settings stay in one place.",
        ),
      ],
    },
    {
      id: "strict",
      title: "Strict mode: the family of checks",
      simpler:
        "strict is not one rule but a bundle of seatbelts clicked in at once. You can click them one by one, but new projects should click all of them.",
      blocks: [
        text(
          "strict-1",
          `\`"strict": true\` turns on a fixed set of flags. The ones you will meet:

- **strictNullChecks**: \`null\` and \`undefined\` are not assignable to other types unless the type says so. This is the single biggest safety win — it kills the 'cannot read property of undefined' class of bugs at compile time.
- **noImplicitAny**: a parameter or variable with no inferable type is an error instead of silently \`any\`.
- **strictFunctionTypes**: function parameters are checked contravariantly, so a handler cannot accept a wider type than declared.
- **strictPropertyInitialization**: class fields must be initialized or definitely assigned.
- **noImplicitThis**, **strictBindCallApply**, **alwaysStrict**: smaller guarantees around \`this\` and call signatures.

You can enable them individually, and some projects turn one off for legacy code — but the default for anything new is \`strict: true\` plus \`noUncheckedIndexedAccess\`.`,
        ),
        {
          id: "strict-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// with strictNullChecks OFF this compiles:
function shout(name: string) {
  return name.toUpperCase();
}
shout(null); // boom at run time

// with strict ON:
// Error: Argument of type 'null' is not assignable to parameter of type 'string'.
shout(null);

// strictNullChecks also makes optionality explicit:
let name: string | undefined;
// Error: 'name' is possibly 'undefined'.
console.log(name.length);`,
        },
        question(
          "q-null",
          "strict-family",
          "Which flag makes `shout(null)` a compile error when the parameter is `string`?",
          {
            nullchecks: "strictNullChecks",
            any: "noImplicitAny",
            unused: "noUnusedLocals",
          },
          "nullchecks",
          "strictNullChecks keeps null and undefined out of every type unless you write them in.",
        ),
        question(
          "q-implicitany",
          "strict-family",
          "What does noImplicitAny do?",
          {
            error: "Makes a parameter with no inferable type a compile error instead of silently any",
            ban: "Bans the keyword any everywhere",
            infer: "Infers types for all parameters automatically",
          },
          "error",
          "Without it, `function f(x) {}` gives x the type any and checks nothing. The flag forces you to say what x is.",
        ),
        realCase(
          "strict-case",
          "The checkout that shipped without strict",
          "An early service ran with strict off 'until we have time'. Eighteen months later a PR added strictNullChecks.",
          "The build reported 400 errors, and the team could not tell which were real bugs and which were noise.",
          "Years of code relied on null flowing through string types. Every one of those spots was a potential crash the compiler had been ignoring.",
          "The migration was done flag by flag, worst offender first, with `// @ts-expect-error` notes on intentional cases. New services started with strict on from day one.",
        ),
      ],
    },
    {
      id: "indexed",
      title: "Beyond strict: unchecked index access",
      simpler:
        "strict checks that your friends showed up to the party. It does not check that seat 12 exists. noUncheckedIndexedAccess is the usher who does.",
      blocks: [
        text(
          "indexed-1",
          `Even with \`strict: true\`, one unsafe assumption survives: **index access always succeeds**. \`arr[0]\` is typed \`T\`, not \`T | undefined\`, and \`obj[key]\` is typed as if the key exists. But arrays can be empty and objects can lack keys — the type was lying.

\`noUncheckedIndexedAccess: true\` adds \`| undefined\` to every index signature lookup. Now \`arr[0]\` is \`T | undefined\`, and you must check before using it. It is the flag that catches the 'undefined is not a function' crashes that strict misses.

It is not free: code that was safe by discipline now needs explicit checks. That is the point — the checks move from your head into the compiler.`,
        ),
        {
          id: "indexed-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `const names = ["Ada", "Bo"];

// strict only:
const first = names[0];       // typed string — but names could be empty!
first.toUpperCase();          // crash if names is []

// with noUncheckedIndexedAccess:
//   const first = names[0];   // typed string | undefined
//   first.toUpperCase();      // Error: 'first' is possibly 'undefined'

// record lookups get the same treatment:
type Cache = Record<string, number>;
declare const cache: Cache;
// strict:        cache["missing"]  -> number      (a lie)
// noUncheck...:  cache["missing"]  -> number | undefined`,
        },
        question(
          "q-index",
          "indexed-access",
          "With `noUncheckedIndexedAccess`, what is the type of `names[0]` for `names: string[]`?",
          {
            undef: "string | undefined",
            string: "string",
            opt: "string | null",
          },
          "undef",
          "Every index lookup can miss, so undefined joins the type.",
        ),
        question(
          "q-strict-gap",
          "indexed-access",
          "A strict-mode project still crashed on `items[i].name` when `items` was empty. Why didn't the compiler catch it?",
          {
            index: "Index access was typed as always defined; noUncheckedIndexedAccess was off",
            strict: "strict mode does not check arrays at all",
            runtime: "The compiler cannot know array lengths",
          },
          "index",
          "strict trusts the index signature. The flag adds undefined so the check is forced.",
          { difficulty: 2 },
        ),
        realCase(
          "indexed-case",
          "The empty-cart crash",
          "A cart page did `const item = items[0]; render(item.name)` under strict mode. It worked in every demo because the demo cart was never empty.",
          "A user who removed the last item hit a white screen: cannot read 'name' of undefined.",
          "items[0] was typed as always defined, so the compiler saw no problem. The empty array was a runtime fact types did not model.",
          "noUncheckedIndexedAccess was enabled project-wide; the crash sites became compile errors and now render an empty-cart state explicitly.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "tsc --noEmit for checking in CI, hooks and editors",
      "tsc --watch or a bundler's TS plugin while developing",
      "strict: true plus noUncheckedIndexedAccess for every new project",
      "tsconfig extends to share a base config across a monorepo",
    ],
    avoid: [
      "Assuming type errors block the emit; they do not unless noEmitOnError is set",
      "Relying on types surviving into the output; they are erased",
      "Running tsc with strict off 'temporarily' on a new project",
    ],
  },

  explain: {
    prompt: "What does tsc do when it finds a type error, what survives type erasure, and which tsconfig options matter most at the start?",
    modelAnswer:
      "tsc parses, type-checks, then emits JavaScript. Type errors are reported but emit continues unless noEmitOnError is set, so CI should run tsc --noEmit. Almost all type syntax is erased: annotations, interfaces, type aliases and casts leave no trace in the output. The exceptions are enums and constructor parameter properties, which generate real runtime code. tsconfig.json controls the compile through compilerOptions and include/exclude. The options that matter first are target, module and moduleResolution for the output format, strict for the family of checks — strictNullChecks and noImplicitAny above all — and noUncheckedIndexedAccess, which adds undefined to index lookups that strict alone trusts.",
  },

  reviewQuestions: [
    reviewQuestion("r-emit", "pipeline", "tsc finds a type error with default settings. Does it still emit JavaScript?", { no: "No, errors stop the build", yes: "Yes, it reports the error and emits anyway", ask: "Only in watch mode" }, "yes", "Emit is independent of checking unless noEmitOnError is set."),
    reviewQuestion("r-erased", "erasure", "Which survives into the emitted JavaScript?", { iface: "interface declarations", enum: "enum declarations", type: "type aliases" }, "enum", "Enums are runtime objects; interfaces and type aliases are erased."),
    reviewQuestion("r-tsconfig", "tsconfig", "What does the include field do when omitted?", { all: "Compiles every .ts file under the project folder", none: "Compiles nothing", main: "Compiles only main.ts" }, "all", "With no file list, the whole directory tree is the program."),
    reviewQuestion("r-strict", "strict-family", "Which strict flag rejects `f(null)` for `f(x: string)`?", { null: "strictNullChecks", any: "noImplicitAny", init: "strictPropertyInitialization" }, "null", "strictNullChecks keeps null out of types that do not declare it."),
    reviewQuestion("r-indexed", "indexed-access", "What does noUncheckedIndexedAccess change?", { speed: "It makes compilation faster", undef: "Index lookups gain | undefined in their type", strict: "It disables strict mode" }, "undef", "arr[i] becomes T | undefined, forcing a check before use."),
    reviewQuestion("r-paramprop", "enum-survives", "What does `constructor(private x: number)` emit?", { nothing: "Nothing; private is type-only", assign: "An assignment this.x = x inside the constructor", field: "A #private field" }, "assign", "Parameter properties are syntactic sugar that generates constructor code."),
  ],

  summary: [
    "tsc parses, checks, then emits; type errors do not stop emit unless noEmitOnError",
    "tsc --noEmit is the pure check used in CI and editors",
    "Types are erased; enums and parameter properties are the exceptions that emit code",
    "tsconfig.json holds compilerOptions plus the file list; extends shares a base",
    "strict bundles strictNullChecks, noImplicitAny and friends — enable it whole",
    "noUncheckedIndexedAccess adds undefined to index lookups, catching empty-array crashes",
  ],

  sources: [
    { label: "TypeScript Handbook: TSConfig Reference", url: "https://www.typescriptlang.org/tsconfig" },
    { label: "TypeScript Handbook: Basic Types (erasure)", url: "https://www.typescriptlang.org/docs/handbook/2/basic-types.html" },
    { label: "TSConfig: strict", url: "https://www.typescriptlang.org/tsconfig/#strict" },
    { label: "TSConfig: noUncheckedIndexedAccess", url: "https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess" },
    { label: "TSConfig: erasableSyntaxOnly", url: "https://www.typescriptlang.org/tsconfig/#erasableSyntaxOnly" },
  ],
};
