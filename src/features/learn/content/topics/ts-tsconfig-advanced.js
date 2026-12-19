// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-tsconfig-advanced",
  title: "tsconfig deep dive: strict flags, target and lib",
  mystery: "Two files in the same project: one compiled with full strict checks, the other silently accepted `undefined` arithmetic. Same tsconfig — or was it? One folder had its own tsconfig.json extending the base but forgetting to re-enable strict. What does 'extends' actually inherit?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-compiler-setup", "ts-module-resolution"],

  shortAnswer:
    "tsconfig.json controls the whole compile: 'strict': true enables a family of flags (strictNullChecks, noImplicitAny, strictFunctionTypes, etc.) that can also be toggled individually. 'target' sets the emitted JS version; 'lib' sets which API types are visible (DOM, ES2022, etc.) independently of target. 'extends' merges configs with child values winning; 'references' links project builds.",

  ideas: [
    { id: "strict-family", text: "strict:true enables ~10 flags at once; each can be overridden individually" },
    { id: "key-flags", text: "strictNullChecks, noImplicitAny, strictFunctionTypes, noUncheckedIndexedAccess are the flags people actually fight with" },
    { id: "target-vs-lib", text: "target controls emitted syntax; lib controls which type declarations are visible — they are independent" },
    { id: "extends", text: "extends merges a base config; the child's compilerOptions override the parent's per-key" },
    { id: "no-unchecked", text: "noUncheckedIndexedAccess makes arr[i] return T | undefined — catches the classic off-by-one" },
  ],

  misconceptions: [
    {
      id: "strict-all-or-nothing",
      belief: "strict is all-or-nothing — you either enable it fully or not at all",
      correction: "strict is a bundle of independent flags. You can enable strictNullChecks alone, or disable strictFunctionTypes while keeping the rest — common in strict-but-pragmatic codebases.",
    },
    {
      id: "target-is-lib",
      belief: "target ES2020 means only ES2020 APIs are available",
      correction: "target controls syntax emit, not API surface. lib controls which declarations exist — you can target ES5 syntax while using ES2022 types (and polyfilling at runtime).",
    },
    {
      id: "extends-replaces",
      belief: "extends replaces the base config entirely",
      correction: "extends merges: the child's fields override the parent's, but anything not mentioned is inherited. Arrays like 'include' are replaced, not merged.",
    },
  ],

  sections: [
    {
      id: "strict-flags",
      title: "The strict family",
      simpler:
        "'strict' is a light switch for a whole panel of breakers. Flip it on and ten safety checks engage at once; each breaker can still be flipped back individually when one is too strict for your code.",
      blocks: [
        text(
          "strict-1",
          `\`"strict": true\` enables a family of flags — the ones that matter most:

- \`strictNullChecks\` — \`null\`/\`undefined\` aren't assignable to every type; the single biggest bug-catcher
- \`noImplicitAny\` — parameters and variables can't silently become \`any\`
- \`strictFunctionTypes\` — function parameter types checked contravariantly (catches unsafe callbacks)
- \`strictBindCallApply\` — \`call\`/\`apply\`/\`bind\` check argument types
- \`strictPropertyInitialization\` — class fields must be initialized or definitely assigned
- \`noImplicitThis\` — \`this\` can't be implicitly \`any\`
- \`alwaysStrict\` — emits \`"use strict"\` and parses accordingly
- \`useUnknownInCatchVariables\` — \`catch (e)\` gives \`unknown\`, not \`any\` (part of strict since 4.4)
- \`noUncheckedIndexedAccess\` — **not** in strict by default! \`arr[i]\` stays \`T\`, not \`T | undefined\`. Opt in separately.
- \`exactOptionalPropertyTypes\` — also opt-in; distinguishes \`prop?: T\` from \`prop: T | undefined\`

\`\`\`json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}
\`\`\`

The pragmatic pattern: \`strict: true\` plus the two opt-ins most teams want. Turn individual flags off only with a comment explaining why.`,
        ),
        {
          id: "strict-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// with strictNullChecks OFF (the old default):
function greet(name: string) { return "hi " + name; }
greet(undefined);        // compiles! crashes at runtime

// with strictNullChecks ON:
greet(undefined);        // Error: Argument of type 'undefined' not assignable

// noUncheckedIndexedAccess ON:
const arr = [1, 2, 3];
const x = arr[10];       // number | undefined — not just number
// x.toFixed();          // Error: possibly undefined

// exactOptionalPropertyTypes ON:
interface Opts { mode?: "a" | "b" }
const o: Opts = { mode: undefined };  // Error: undefined not assignable to "a"|"b"`,
        },
        question(
          "q-strict-bundle",
          "strict-family",
          "What does \"strict\": true enable?",
          {
            bundle: "A family of ~10 flags including strictNullChecks, noImplicitAny, strictFunctionTypes",
            one: "Only strictNullChecks",
            none: "Nothing — it's a placeholder",
          },
          "bundle",
          "strict is shorthand for the whole family; each flag can still be overridden individually.",
        ),
        question(
          "q-unchecked",
          "no-unchecked",
          "Is noUncheckedIndexedAccess part of strict?",
          {
            no: "No — it is opt-in; arr[i] stays T unless you enable it",
            yes: "Yes, always on with strict",
            partial: "Only with strictNullChecks",
          },
          "no",
          "It's deliberately not in strict — many codebases find it too noisy. Enable it deliberately.",
          { difficulty: 2 },
        ),
        realCase(
          "strict-case",
          "The undefined that strict would have caught",
          "A settings page read config.theme.name where theme was optional. Tests passed because fixtures always set theme.",
          "Production crashed for users who never opened settings — theme was undefined and .name threw.",
          "strictNullChecks was off (or the file opted out); the compiler saw `theme` as always defined.",
          "Enabling strictNullChecks (or noUncheckedIndexedAccess for array access) made `theme?.name` mandatory — the crash became a compile error.",
        ),
      ],
    },
    {
      id: "target-lib",
      title: "target vs lib",
      simpler:
        "target is the dialect your code is translated INTO — 'speak ES2020'. lib is the vocabulary you may use — 'you may say Promise.allSettled'. You can speak an old dialect while using new words, as long as something else provides them at runtime.",
      blocks: [
        text(
          "tl-1",
          `**\`target\`** controls the emitted JavaScript version — what syntax tsc downlevels:

\`\`\`json
{ "compilerOptions": { "target": "es2020" } }
\`\`\`

\`target: es2020\` keeps \`async/await\`, optional chaining, \`??\` as-is; \`target: es5\` transpiles them to generators and ternaries. It affects **syntax only**.

**\`lib\`** controls which **type declarations** are visible — the API surface, not the syntax:

\`\`\`json
{ "compilerOptions": { "lib": ["ES2022", "DOM", "DOM.Iterable"] } }
\`\`\`

- \`DOM\` — \`document\`, \`window\`, browser APIs
- \`ES2022\` — \`Array.prototype.at\`, \`Object.hasOwn\`, top-level await types, etc.
- \`WebWorker\` — worker globals instead of DOM

They are independent: \`target: es5\` + \`lib: ES2022\` means 'emit old syntax but let me use modern APIs' — you must polyfill at runtime. Conversely \`target: es2022\` + \`lib: ES2020\` compiles modern syntax but hides newer APIs.

Default: target sets a default lib, but once you specify \`lib\` explicitly you own the list — forgetting \`DOM\` in a browser app is a classic 'Cannot find name document' cause.`,
        ),
        {
          id: "tl-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// tsconfig for a browser app on modern syntax
{
  "compilerOptions": {
    "target": "ES2022",        // emit modern JS — browsers handle it
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true
  }
}

// lib WITHOUT DOM (node service):
// "lib": ["ES2022"] — document/window unknown

// common trap: target es5 + lib es2022
// "target": "ES5", "lib": ["ES2022", "DOM"]
// Promise types exist but runtime needs a polyfill on old browsers`,
        },
        question(
          "q-target-lib",
          "target-vs-lib",
          "target ES2020 with lib ES2022 means...",
          {
            mix: "Emit ES2020 syntax but allow ES2022 API types — polyfill runtime if needed",
            same: "Only ES2020 APIs are available",
            error: "It's a compile error",
          },
          "mix",
          "target = syntax emit; lib = type surface. They are independent knobs.",
        ),
        question(
          "q-dom-missing",
          "target-vs-lib",
          "A browser file errors 'Cannot find name document' despite target ES2022. Likely cause?",
          {
            lib: "lib was set explicitly without 'DOM'",
            target: "target is too low",
            strict: "strict mode",
          },
          "lib",
            "Once you list lib explicitly, the default (which included DOM for target defaults) is replaced — add 'DOM' back.",
        ),
        realCase(
          "tl-case",
          "The polyfill that wasn't there",
          "A library targeted ES2017 but set lib ES2022. Consumers on Node 12 got types saying Array.prototype.at exists — it didn't.",
          "Runtime 'at is not a function' errors in production for consumers on older engines the types promised would work.",
          "lib advertises APIs regardless of what the runtime provides; target only controls syntax.",
          "Aligning lib with the actual minimum runtime (or documenting required polyfills) made the types honest about what consumers can call.",
        ),
      ],
    },
    {
      id: "extends",
      title: "extends, references and include/exclude",
      simpler:
        "extends is 'start from this config and change only what I list'. references is 'these projects build in order, and I can import their outputs'. include/exclude decide which files are part of the program at all.",
      blocks: [
        text(
          "ext-1",
          `**\`extends\`** inherits a base config — per-key override in \`compilerOptions\`, wholesale replace for \`include\`/\`exclude\`/\`files\`:

\`\`\`json
// tsconfig.base.json
{ "compilerOptions": { "strict": true, "target": "ES2022" } }

// tsconfig.app.json
{ "extends": "./tsconfig.base.json",
  "compilerOptions": { "lib": ["ES2022", "DOM"] },
  "include": ["src"] }
\`\`\`

Relative paths inside the base (like \`include\`) resolve relative to the **base file's** location — a common surprise.

**\`references\`** links projects for incremental, ordered builds (monorepos): project A's \`tsconfig\` lists B in \`references\`; building A first builds B. Imports across the boundary use the referenced project's **declaration output** — this is what makes project references work.

**\`include\`/\`exclude\`/\`files\`** control program membership: \`include\` defaults to all TS files under the config dir; \`exclude\` removes patterns (node_modules, dist are default-excluded). \`files\` is an explicit allowlist — rare, used for entry-point-only programs.

\`composite: true\` is required on referenced projects — it forces declaration emit and incremental build info so dependents can consume the .d.ts without recompiling sources.`,
        ),
        {
          id: "ext-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// monorepo: packages/core builds before packages/app
// packages/core/tsconfig.json
{
  "compilerOptions": {
    "composite": true,          // required for references
    "declaration": true,
    "outDir": "dist",
    "strict": true
  },
  "include": ["src"]
}

// packages/app/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "lib": ["ES2022", "DOM"] },
  "references": [{ "path": "../core" }],
  "include": ["src"]
}

// app imports core's OUTPUT types:
// import { createStore } from "@myorg/core";  // resolves dist/*.d.ts`,
        },
        question(
          "q-extends",
          "extends",
          "How does extends merge configs?",
          {
            merge: "compilerOptions merge per-key (child wins); include/exclude/files are replaced wholesale",
            replace: "Everything is replaced",
            append: "Everything is appended",
          },
          "merge",
          "Options deep-merge with child precedence; file-list fields replace entirely.",
        ),
        question(
          "q-composite",
          "extends",
          "Why must a referenced project set composite: true?",
          {
            decl: "It forces declaration emit + build info so dependents consume .d.ts without recompiling sources",
            speed: "It makes builds faster only",
            strict: "It enables strict mode",
          },
          "decl",
          "References work through declaration outputs; composite guarantees they're produced and tracked incrementally.",
          { difficulty: 2 },
        ),
        realCase(
          "ext-case",
          "The include that silently grew",
          "A base tsconfig had include: ['src']. A package extended it and added its own include: ['lib'] — expecting both.",
          "Only 'lib' was compiled; 'src' files were silently excluded from the program, so their errors never surfaced.",
          "extends replaces file-list fields rather than merging them — the child's include won entirely.",
          "The package listed both patterns explicitly, or used references to share a base without inheriting its include.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "strict: true plus noUncheckedIndexedAccess and exactOptionalPropertyTypes as deliberate opt-ins",
      "Individual strict flags off only with a documented reason",
      "target for syntax level; lib for API surface — set lib explicitly for apps",
      "extends for shared base configs; references + composite for monorepo project builds",
      "include/exclude to control program membership precisely",
    ],
    avoid: [
      "Assuming target controls available APIs — that's lib",
      "Setting lib without 'DOM' in browser code",
      "Expecting include/exclude to merge under extends — they replace",
      "references without composite on the referenced project",
    ],
  },

  explain: {
    prompt: "Explain the strict flag family, the difference between target and lib, and how extends/references/include work in tsconfig.",
    modelAnswer:
      "\"strict\": true bundles about ten flags — strictNullChecks, noImplicitAny, strictFunctionTypes, strictBindCallApply, strictPropertyInitialization, noImplicitThis, alwaysStrict, useUnknownInCatchVariables and more — each individually overridable. Two valuable flags are NOT in strict: noUncheckedIndexedAccess (makes arr[i] return T | undefined) and exactOptionalPropertyTypes (distinguishes prop?: T from prop: T | undefined); enable them deliberately. target controls emitted syntax version; lib controls which API declarations are visible — independent knobs, so target ES5 + lib ES2022 is legal but needs runtime polyfills. lib must be set explicitly for apps (forgetting 'DOM' hides document/window). extends merges compilerOptions per-key with child precedence but replaces include/exclude/files wholesale; relative paths in a base resolve against the base file. references link projects for ordered monorepo builds — the referenced project needs composite: true so it emits declarations and build info that dependents consume as .d.ts.",
  },

  reviewQuestions: [
    reviewQuestion("r-strict", "strict-family", "\"strict\": true enables...", { bundle: "~10 flags as a bundle, each overridable", one: "Only strictNullChecks", none: "Nothing" }, "bundle", "It's shorthand for the strict family."),
    reviewQuestion("r-unchecked", "no-unchecked", "noUncheckedIndexedAccess is...", { optin: "Opt-in, not part of strict", strict: "Part of strict", default: "Default off forever" }, "optin", "Enable it deliberately for arr[i] → T | undefined."),
    reviewQuestion("r-target-lib", "target-vs-lib", "target controls..., lib controls...", { syntax: "target = emitted syntax; lib = visible API types", reverse: "Opposite", same: "Same thing" }, "syntax", "Syntax vs API surface — independent knobs."),
    reviewQuestion("r-dom", "target-vs-lib", "'Cannot find name document' in browser code usually means...", { lib: "lib set explicitly without DOM", target: "target too low", strict: "strict on" }, "lib", "Explicit lib replaces the default which included DOM."),
    reviewQuestion("r-extends", "extends", "extends merges by...", { perkey: "compilerOptions per-key (child wins); file lists replaced", all: "Replacing everything", appending: "Appending everything" }, "perkey", "Options merge; include/exclude/files replace."),
    reviewQuestion("r-composite", "extends", "Referenced projects need composite: true because...", { decl: "It forces .d.ts emit + build info for dependents", speed: "Speed only", strict: "Strict mode" }, "decl", "References consume declaration outputs."),
  ],

  summary: [
    "strict:true bundles ~10 flags; each individually overridable",
    "noUncheckedIndexedAccess and exactOptionalPropertyTypes are opt-in, not in strict",
    "target = emitted syntax; lib = visible API types — independent",
    "Set lib explicitly for apps; don't forget DOM in browser code",
    "extends merges options per-key but replaces file lists",
    "references + composite:true power monorepo project builds",
  ],

  sources: [
    { label: "TypeScript docs: tsconfig reference", url: "https://www.typescriptlang.org/tsconfig/" },
    { label: "TypeScript docs: strict mode", url: "https://www.typescriptlang.org/tsconfig/strict.html" },
    { label: "TypeScript docs: target", url: "https://www.typescriptlang.org/tsconfig/target.html" },
    { label: "TypeScript docs: lib", url: "https://www.typescriptlang.org/tsconfig/lib.html" },
    { label: "TypeScript docs: Project References", url: "https://www.typescriptlang.org/docs/handbook/project-references.html" },
  ],
};
