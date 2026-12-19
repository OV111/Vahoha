// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-declaration-files",
  title: "Declaration files (.d.ts)",
  mystery: "A tiny utility package — 40 lines of JS — generated a 200-line error report for every consumer: 'Could not find a declaration file for module utils'. The code worked perfectly. What was missing, and why did TypeScript demand paperwork for working code?",
  minutes: 50,
  lang: "ts",
  requires: ["ts-module-resolution", "ts-compiler-setup", "ts-tsconfig-advanced"],

  shortAnswer:
    ".d.ts files describe the types of code without containing implementations — they are the contract tsc checks against. Ambient module declarations ('declare module \"x\"') type untyped packages; 'declare global' and module augmentation extend existing types; @types/* packages on DefinitelyTyped provide declarations for plain-JS libraries; writing your own .d.ts means describing exports precisely enough for inference to work.",

  ideas: [
    { id: "dts-role", text: "A .d.ts file declares types for code it doesn't implement — the compile-time contract" },
    { id: "ambient-module", text: "declare module \"pkg\" { ... } types a package that ships no types" },
    { id: "augmentation", text: "Module augmentation adds to an existing module's types; declare global adds to global scope" },
    { id: "types-packages", text: "@types/<pkg> on npm (DefinitelyTyped) supplies declarations for untyped JS libraries" },
    { id: "wildcard", text: "Wildcard ambient modules (declare module \"*.css\") type whole families of imports" },
  ],

  misconceptions: [
    {
      id: "dts-runtime",
      belief: "A .d.ts file contains code that runs",
      correction: "Declaration files are types only — they emit nothing. The real implementation lives in .js (or is generated from .ts). tsc reads them; the runtime never sees them.",
    },
    {
      id: "any-fix",
      belief: "The fix for missing types is always 'declare module \"x\": any'",
      correction: "That silences the error but gives up all checking. Prefer @types packages, or write a real .d.ts describing the actual exports — a wrong-shaped declaration is worse than none.",
    },
    {
      id: "augment-replace",
      belief: "Module augmentation replaces the original module's types",
      correction: "Augmentation merges — you can add exports or extend interfaces, but you can't remove or redefine existing ones. It's additive only.",
    },
  ],

  sections: [
    {
      id: "dts-basics",
      title: "What a .d.ts file is",
      simpler:
        "A .d.ts file is a spec sheet, not the machine: it tells the compiler 'this is what the code looks like from outside' — every export, every parameter type — while the actual code lives elsewhere.",
      blocks: [
        text(
          "dts-1",
          `TypeScript has two kinds of files:

- **\`.ts\`** — implementation + types. Compiles to \`.js\`.
- **\`.d.ts\`** — types only. Emits **nothing**. Pure contract.

When you write \`declare function greet(name: string): string\` in a .d.ts, you're saying 'somewhere there's a function with this signature' — the body is irrelevant because there isn't one in this file.

\`\`\`ts
// greet.d.ts — the contract
declare function greet(name: string): string;
declare const VERSION: string;
export { greet, VERSION };
\`\`\`

\`\`\`js
// greet.js — the implementation (invisible to tsc)
export function greet(name) { return "hi " + name; }
export const VERSION = "1.0.0";
\`\`\`

Every compiled .ts produces a .d.ts describing its public surface — that's how consumers get types without your source. Packages ship \`dist/index.d.ts\` next to \`dist/index.js\`; the \`types\`/\`typings\` field in package.json points tsc at it.

Key rule: inside .d.ts, \`declare\` is implied for top-level statements — you write signatures, not bodies.`,
        ),
        {
          id: "dts-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// utils.d.ts — hand-written declarations for utils.js
export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
}

export function paginate<T>(items: T[], opts: { page: number; size: number }): {
  data: T[];
  meta: Pagination;
};

export const DEFAULT_PAGE_SIZE: number;

// consumers get full checking:
// import { paginate } from "./utils.js";
// paginate([1,2,3], { page: 1, size: 10 }); // typed!`,
        },
        question(
          "q-dts-emit",
          "dts-role",
          "What does a .d.ts file emit at compile time?",
          {
            nothing: "Nothing — it's types only; the .js implementation is separate",
            js: "JavaScript",
            types: "More .d.ts files",
          },
          "nothing",
          "Declaration files are erased entirely — they exist only for the compiler's benefit.",
        ),
        question(
          "q-declare",
          "dts-role",
          "Inside a .d.ts file, why write `declare function`?",
          {
            ambient: "It marks the function as existing elsewhere — no body needed or allowed",
            export: "It's required for all exports",
            async: "It makes it async",
          },
          "ambient",
          "declare means 'this exists in the implementation'; .d.ts holds signatures, not code.",
        ),
        realCase(
          "dts-case",
          "The package with no manual",
          "A team shipped a JS utility package. Every TypeScript consumer got 'Could not find a declaration file' errors on import.",
          "Consumers either added @ts-ignore everywhere or the package gained a reputation for 'bad TypeScript support' despite working fine.",
          "The package.json lacked a types field and no .d.ts existed — tsc had no contract to check against.",
          "Shipping a hand-written (or tsc-generated) index.d.ts plus 'types' in package.json gave consumers full autocomplete and compile-time checking.",
        ),
      ],
    },
    {
      id: "ambient",
      title: "Ambient modules and wildcard declarations",
      simpler:
        "When a package ships no types at all, you can write a 'declare module' block that tells tsc 'trust me, this is what it looks like' — for one package, or for a whole family like '*.css'.",
      blocks: [
        text(
          "amb-1",
          `An **ambient module declaration** types a module that has no types of its own:

\`\`\`ts
// globals.d.ts
declare module "legacy-analytics" {
  export function track(event: string, props?: Record<string, unknown>): void;
  export const VERSION: string;
}
\`\`\`

Now \`import { track } from "legacy-analytics"\` type-checks — tsc never looks at the JS, it trusts your declaration.

**Wildcard** declarations cover patterns:

\`\`\`ts
declare module "*.css" {
  const styles: Record<string, string>;
  export default styles;
}
declare module "*.png" {
  const src: string;
  export default src;
}
\`\`\`

Every \`import logo from "./logo.png"\` now types as \`string\`. This is how Vite/webpack projects type assets without per-file declarations.

**\`declare global\`** extends the global scope from inside a module:

\`\`\`ts
// env.d.ts
declare global {
  interface Window { __APP_CONFIG__: { apiUrl: string } }
}
export {};  // makes this a module so 'declare global' is allowed
\`\`\`

Now \`window.__APP_CONFIG__\` is typed everywhere.`,
        ),
        {
          id: "amb-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// types/assets.d.ts — wildcard ambient modules
declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

// types/legacy.d.ts — untyped package gets a contract
declare module "old-payment-sdk" {
  interface Charge {
    id: string;
    amount: number;
    status: "pending" | "succeeded" | "failed";
  }
  export function charge(amount: number, currency: string): Promise<Charge>;
}

// usage — fully typed despite no real types existing:
// import styles from "./Button.module.css";
// import { charge } from "old-payment-sdk";`,
        },
        question(
          "q-ambient",
          "ambient-module",
          "What does `declare module \"legacy-lib\"` do?",
          {
            contract: "Provides types for a module that ships none — tsc trusts the declaration",
            import: "Imports the module at runtime",
            wrap: "Wraps the module in types",
          },
          "contract",
          "Ambient declarations are promises to the compiler: 'this is the shape.' No runtime effect.",
        ),
        question(
          "q-wildcard",
          "wildcard",
          "`declare module \"*.png\"` types...",
          {
            family: "Every import matching the pattern — './logo.png', './icon.png', etc.",
            one: "Only files literally named '*.png'",
            dir: "A directory called *.png",
          },
          "family",
          "The * wildcard matches any specifier suffix — one declaration covers all asset imports.",
        ),
        realCase(
          "amb-case",
          "The CSS import that broke types",
          "A Vite project imported .css and .svg files. Without declarations, every asset import was an implicit-any error under strict mode.",
          "The team added @ts-nocheck to every component file — losing type checking on real code to silence asset imports.",
          "No ambient declarations existed for asset file types; tsc didn't know what `import logo from './logo.svg'` returns.",
          "A single assets.d.ts with `declare module \"*.svg\"` and \"*.css\" wildcards typed every asset import correctly — @ts-nocheck removed everywhere.",
        ),
      ],
    },
    {
      id: "augmentation-types",
      title: "Module augmentation and @types packages",
      simpler:
        "Module augmentation is adding a room to someone else's house — you can't knock walls down, but you can add a window. @types packages are pre-built addition kits for popular untyped libraries, maintained by the community.",
      blocks: [
        text(
          "aug-1",
          `**Module augmentation** extends an existing module's types — additive only:

\`\`\`ts
// express-augmentation.d.ts
import "express";

declare module "express" {
  interface Request {
    user?: { id: string; role: string };  // adds a field
  }
}
\`\`\`

After this, \`req.user\` is typed in every Express handler — without forking the library. You can add exports, extend interfaces, add to namespaces. You **cannot** remove or change existing declarations.

**Global augmentation** (\`declare global\`) does the same for global types — adding \`Window\` fields, or \`process.env\` custom vars.

**@types packages** are the community-maintained answer for untyped libraries:

\`\`\`bash
npm install -D @types/lodash @types/express
\`\`

They live on DefinitelyTyped, a massive repo of .d.ts files. tsc finds them automatically via \`typeRoots\`/\`types\` — no import needed, they're ambient. For libraries that ship their own types (most modern ones), you don't need @types — check the package first.

**Writing your own .d.ts** for a JS library: describe each export's signature. If the JS is simple, hand-write it; if complex, generate it with \`tsc --allowJs --declaration\` or \`tsup\`/\`tsdown\` which emit .d.ts from JSDoc-annotated JS.`,
        ),
        {
          id: "aug-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// src/types/express.d.ts — module augmentation
import "express-serve-static-core";

declare module "express-serve-static-core" {
  interface Request {
    requestId: string;        // added by middleware
    tenant?: string;
  }
}

// now in any route handler:
// app.get("/", (req, res) => {
//   console.log(req.requestId);  // typed!
// });

// global augmentation for env vars
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DATABASE_URL: string;   // required — not just string | undefined
      FEATURE_FLAG_X?: string;
    }
  }
}
export {};`,
        },
        question(
          "q-augment",
          "augmentation",
          "What can module augmentation do?",
          {
            add: "Add exports and extend interfaces — additive only, can't remove or redefine",
            replace: "Replace the module's types entirely",
            remove: "Remove existing declarations",
          },
          "add",
          "Augmentation merges into the existing declarations; it's purely additive.",
        ),
        question(
          "q-types-pkg",
          "types-packages",
          "When do you need @types/<pkg>?",
          {
            untyped: "When the library ships no types of its own — @types provides them from DefinitelyTyped",
            always: "Always, for every dependency",
            never: "Never — all libraries have types",
          },
          "untyped",
          "Most modern packages bundle their own .d.ts; @types is for the ones that don't.",
        ),
        realCase(
          "aug-case",
          "The middleware field that wasn't typed",
          "An auth middleware attached req.user to every Express request. Route handlers accessed it via (req as any).user.",
          "A refactor renamed the field; every `as any` access silently broke at runtime — no compile errors anywhere.",
          "Express's Request type had no 'user' field; the middleware's addition was invisible to tsc.",
          "A module augmentation file added `user` to the Request interface — every handler got req.user typed, and the rename became a compile error everywhere at once.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Ship .d.ts with every published package — it's the consumer's contract",
      "declare module for untyped dependencies you can't replace",
      "Wildcard ambient modules for asset imports (*.css, *.png, *.svg)",
      "declare global for Window extensions and required env vars",
      "Module augmentation to add fields to library types (Express req.user)",
      "@types/* for untyped packages; check if the package ships its own first",
    ],
    avoid: [
      "declare module \"x\": any as a first resort — write real shapes",
      "Hand-maintaining .d.ts for complex APIs — generate from source when possible",
      "Augmentation to 'fix' a library's bad types — fork or wrap instead",
      "Relying on @types when the package has bundled types (version conflicts)",
    ],
  },

  explain: {
    prompt: "Explain what .d.ts files are, ambient module declarations, module/global augmentation, and @types packages — and when to write your own declarations.",
    modelAnswer:
      "A .d.ts file is a compile-time contract: it declares the types of code implemented elsewhere and emits nothing at runtime. Every compiled .ts produces one describing its public surface; packages point to it via the 'types' field in package.json. When a dependency ships no types, an ambient declaration — declare module \"pkg\" { ... } — gives tsc a shape to check against, and wildcards like declare module \"*.css\" cover whole file families (assets). declare global extends global types (Window fields, required env vars) and must live in a module file. Module augmentation (declare module \"express\" { interface Request { ... } }) additively extends an existing package's types — how you add req.user to Express without forking it. @types/* packages on DefinitelyTyped supply community-written declarations for untyped JS libraries; tsc picks them up automatically. Write your own .d.ts when shipping JS, when a library's types are wrong, or for wildcard asset types — describe exports precisely enough for inference to work; 'any' declarations silence errors but give up all checking.",
  },

  reviewQuestions: [
    reviewQuestion("r-dts", "dts-role", "A .d.ts file...", { contract: "Declares types for code elsewhere; emits nothing", runtime: "Contains runnable code", js: "Is the implementation" }, "contract", "Pure types — the .js does the work."),
    reviewQuestion("r-ambient", "ambient-module", "declare module \"pkg\" provides...", { types: "Types for a module that ships none", runtime: "Runtime code", import: "An import statement" }, "types", "Ambient declarations are compile-time contracts."),
    reviewQuestion("r-wildcard", "wildcard", "declare module \"*.png\" covers...", { family: "All imports matching the pattern", one: "One file", dir: "A directory" }, "family", "Wildcard matches any specifier suffix."),
    reviewQuestion("r-augment", "augmentation", "Module augmentation can...", { add: "Add exports/extend interfaces — additive only", replace: "Replace types", remove: "Remove declarations" }, "add", "It merges; never removes or redefines."),
    reviewQuestion("r-types-pkg", "types-packages", "@types/lodash is needed when...", { untyped: "Lodash ships no bundled types", always: "Always", never: "Never" }, "untyped", "For packages without their own .d.ts."),
    reviewQuestion("r-global", "augmentation", "declare global requires...", { module: "The file to be a module (have import/export)", nothing: "Nothing special", strict: "Strict mode" }, "module", "Global augmentation only works inside a module file."),
  ],

  summary: [
    ".d.ts = types-only contract; emits nothing, describes code elsewhere",
    "declare module types untyped packages; wildcards cover *.css/*.png families",
    "declare global extends global scope; must be in a module file",
    "Module augmentation is additive — extend interfaces, can't remove",
    "@types/* on DefinitelyTyped covers untyped JS libraries",
    "Write precise declarations; 'any' silences errors but loses checking",
  ],

  sources: [
    { label: "TypeScript docs: Declaration Files", url: "https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html" },
    { label: "TypeScript docs: Modules - Ambient Modules", url: "https://www.typescriptlang.org/docs/handbook/modules/the-basics.html#ambient-modules" },
    { label: "TypeScript docs: Declaration Merging", url: "https://www.typescriptlang.org/docs/handbook/declaration-merging.html" },
    { label: "DefinitelyTyped", url: "https://definitelytyped.org/" },
    { label: "TypeScript docs: tsconfig reference (types/typeRoots)", url: "https://www.typescriptlang.org/tsconfig/types.html" },
  ],
};
