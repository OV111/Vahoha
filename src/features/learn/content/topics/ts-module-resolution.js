// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-module-resolution",
  title: "Module resolution and import rules",
  mystery: "The build worked on every developer's machine and in CI, but the published package crashed on `import` — 'Cannot find module ./utils.js'. The file was utils.ts. The compiler resolved it one way; Node resolved it another. Which tsconfig setting decides who wins?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-compiler-setup", "ts-tooling"],

  shortAnswer:
    "moduleResolution controls how TypeScript finds imported files: 'bundler' matches modern bundlers (extensionless imports, package.json exports), 'nodenext' matches Node's real ESM/CJS rules (explicit .js extensions on relative imports). Subpath imports via package.json 'imports' replace baseUrl hacks. verbatimModuleSyntax keeps import/export statements exactly as written (type-only imports stay type-only), and isolatedModules requires each file to be safely transpilable alone.",

  ideas: [
    { id: "nodenext", text: "moduleResolution nodenext follows Node's ESM rules: relative imports need explicit .js extensions" },
    { id: "bundler", text: "moduleResolution bundler allows extensionless imports and reads package.json exports — for code a bundler will handle" },
    { id: "subpath-imports", text: "package.json 'imports' (#alias/...) gives path aliases without baseUrl, working in Node and tsc alike" },
    { id: "verbatim", text: "verbatimModuleSyntax emits imports exactly as written — type-only imports must use 'import type'" },
    { id: "isolated", text: "isolatedModules forbids constructs a single-file transpiler can't handle (const enums, re-exported types without 'export type')" },
  ],

  misconceptions: [
    {
      id: "baseurl-dead",
      belief: "baseUrl + paths is the standard way to alias imports",
      correction: "baseUrl is legacy and doesn't work with nodenext. Subpath imports ('imports' in package.json with # prefixes) work everywhere including plain Node — prefer them.",
    },
    {
      id: "extension-optional",
      belief: "You can always omit file extensions in imports",
      correction: "Only under bundler resolution. NodeNext ESM requires './utils.js' for './utils.ts' — the emitted JS must resolve at runtime.",
    },
    {
      id: "verbatim-types",
      belief: "verbatimModuleSyntax only affects type-only imports",
      correction: "It preserves ALL import/export syntax verbatim: value imports stay, type imports must be marked 'import type'/'export type' or they're emitted as runtime imports of erased types.",
    },
  ],

  sections: [
    {
      id: "resolution-modes",
      title: "nodenext vs bundler resolution",
      simpler:
        "Two different librarians: 'bundler' resolution trusts that a bundler will sort out the files later, so imports can be sloppy. 'nodenext' plays by Node's strict rules — say exactly which file you mean, extension included.",
      blocks: [
        text(
          "res-1",
          `\`moduleResolution\` tells tsc how to find files behind import specifiers:

**\`bundler\`** (for apps bundled by Vite/webpack/esbuild):
- Extensionless imports work: \`import { x } from "./utils"\`
- Reads \`package.json\` \`exports\`/\`imports\` fields
- No runtime Node compatibility required — the bundler handles it

**\`nodenext\`** (for libraries and Node-run code):
- Follows Node's actual resolution: relative ESM imports need extensions — \`import { x } from "./utils.js"\` (the .ts source compiles to .js)
- Respects \`type: "module"\` in package.json to decide ESM vs CJS per file
- What you write is what Node will look for at runtime

\`\`\`ts
// nodenext ESM — the .js extension is REQUIRED even though the file is .ts
import { helper } from "./helper.js";   // ok
// import { helper } from "./helper";   // Error under nodenext
\`\`\`

Rule of thumb: **bundler for apps, nodenext for libraries**. If tsc emits JS that Node runs directly, nodenext is the honest setting.`,
        ),
        {
          id: "res-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// tsconfig.json — library targeting Node ESM
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "target": "es2022",
    "strict": true
  }
}

// src/index.ts
export { formatDate } from "./date.js";      // .js → resolves to date.ts
export type { User } from "./types.js";

// src/date.ts
import type { User } from "./types.js";       // type-only, still needs .js
export function formatDate(u: User) { /* ... */ }`,
        },
        question(
          "q-nodenext",
          "nodenext",
          "Under moduleResolution nodenext (ESM), how do you import ./utils.ts?",
          {
            js: 'import ... from "./utils.js"',
            ts: 'import ... from "./utils.ts"',
            none: 'import ... from "./utils"',
          },
          "js",
          "You write the emitted extension: .js in source maps to .js at runtime; tsc resolves it back to utils.ts.",
        ),
        question(
          "q-bundler",
          "bundler",
          "When is moduleResolution 'bundler' appropriate?",
          {
            app: "Apps whose output is processed by Vite/webpack/esbuild — not run directly by Node",
            lib: "Published libraries consumed by Node directly",
            always: "Always — it is the default",
          },
          "app",
          "Bundlers resolve extensionless imports and exports maps themselves; Node cannot.",
        ),
        realCase(
          "res-case",
          "The package that worked everywhere except Node",
          "A library compiled fine, passed tests under vitest, and bundled cleanly — but consumers doing `import pkg from 'pkg'` got 'Cannot find module'.",
          "The emitted JS had extensionless relative imports (./utils) which Vite resolved during dev but Node's ESM loader rejected in production.",
          "tsconfig used moduleResolution bundler; the emitted code was never meant to run under raw Node.",
          "Switching to module/moduleResolution nodenext forced explicit .js extensions in source; emitted JS then resolved correctly under Node ESM.",
        ),
      ],
    },
    {
      id: "subpath",
      title: "Subpath imports instead of baseUrl",
      simpler:
        "baseUrl says 'look for files relative to this folder' — a global guess that breaks under Node. Subpath imports give each alias an exact address in package.json, like a mailroom with labeled slots instead of 'somewhere in the building'.",
      blocks: [
        text(
          "sub-1",
          `The old pattern — \`baseUrl\` + \`paths\` — only tsc understands. Node, vitest, and other tools need their own config to match, and \`baseUrl\` is incompatible with \`nodenext\`.

**Subpath imports** live in \`package.json\` under \`imports\` and start with \`#\`:

\`\`\`json
{
  "imports": {
    "#utils/*": "./src/utils/*",
    "#config": "./src/config/index.ts"
  }
}
\`\`\`

\`\`\`ts
import { cn } from "#utils/cn";      // resolves ./src/utils/cn
import config from "#config";
\`\`\`

Because it's in package.json, **every tool resolves it the same way** — tsc, Node (with \`--experimental-strip-types\` or after build), vitest, tsx. No per-tool alias config to drift apart. \`#\`-prefixed specifiers are reserved for this, so they can never collide with npm packages.

\`exports\` is the public-facing twin: it controls what consumers can import from your package (\`"."\`, \`"./utils"\`, etc.). \`imports\` is private — for your own code only.`,
        ),
        {
          id: "sub-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// package.json
{
  "name": "my-lib",
  "type": "module",
  "imports": {
    "#/*": "./src/*",
    "#test/*": "./test/*"
  },
  "exports": {
    ".": "./dist/index.js",
    "./utils": "./dist/utils.js"
  }
}

// anywhere in src/
import { format } from "#/lib/format";   // → src/lib/format.ts
import { helper } from "#/utils/helper";  // → src/utils/helper.ts

// old way, now discouraged:
// "baseUrl": "./src", "paths": { "@/*": ["*"] }
// import x from "@/lib/x"  — tsc-only, breaks under nodenext`,
        },
        question(
          "q-subpath",
          "subpath-imports",
          "Why prefer package.json 'imports' (#alias) over baseUrl+paths?",
          {
            universal: "Every tool (tsc, Node, vitest, tsx) resolves it identically; baseUrl is tsc-only and breaks under nodenext",
            faster: "It compiles faster",
            shorter: "Aliases are shorter",
          },
          "universal",
          "Subpath imports are a Node standard; baseUrl only exists inside tsc's world.",
        ),
        question(
          "q-imports-vs-exports",
          "subpath-imports",
          "'imports' vs 'exports' in package.json?",
          {
            private: "imports = your own code's aliases; exports = what consumers may import",
            same: "They are the same thing",
            order: "imports runs first",
          },
          "private",
          "#-prefixed specifiers in 'imports' are private; 'exports' defines the package's public API surface.",
        ),
        realCase(
          "sub-case",
          "The alias that only worked in the editor",
          "A codebase used baseUrl+paths for '@/...' imports. tsc and the IDE resolved them; `tsx` and `vitest` needed separate alias plugins.",
          "Tests failed in CI with 'Cannot find module @/...' while the same files compiled in editors — three tools, three different alias configs to keep in sync.",
          "baseUrl/paths is understood only by tsc; runtime tools each needed their own mapping.",
          "Moving aliases to package.json 'imports' with '#/' prefixes made tsc, tsx, vitest and Node resolve identically — one source of truth, zero per-tool config.",
        ),
      ],
    },
    {
      id: "verbatim-isolated",
      title: "verbatimModuleSyntax and isolatedModules",
      simpler:
        "Two guards for transpilers: verbatimModuleSyntax says 'don't touch my import statements — emit them exactly as written', and isolatedModules says 'every file must make sense on its own, because tools may compile files one at a time without type information.'",
      blocks: [
        text(
          "vi-1",
          `**\`verbatimModuleSyntax\`** stops tsc from 'helpfully' rewriting your imports. Without it, tsc may drop imports it thinks are type-only — which breaks when another tool (babel, esbuild, swc) transpiles files individually and can't tell types from values.

With it on, you must be explicit:

\`\`\`ts
import type { User } from "./types.js";   // erased — no runtime import
import { fetchUser } from "./api.js";      // kept — value import
export type { User };                       // type re-export, explicit
// export { User };  // Error: User is a type — must say 'export type'
\`\`\`

**\`isolatedModules\`** is the stricter companion: every file must be transpilable **without** cross-file type information. It bans:

- \`const enum\` — values are inlined at compile time; single-file transpilers can't see them
- Re-exporting a type without \`export type\` — the transpiler can't tell it's a type
- \`export =\` / import-require tricks that need whole-program info

Both flags exist because modern toolchains (Vite, esbuild, Babel, tsdown, swc) transpile **per file** — they never see the whole program, so every file must be self-describing. Most strict configs enable both.`,
        ),
        {
          id: "vi-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// tsconfig.json
{
  "compilerOptions": {
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "module": "nodenext",
    "moduleResolution": "nodenext"
  }
}

// ok: explicit type-only import
import type { User } from "./types.js";
import { getUser } from "./api.js";

// Error under verbatimModuleSyntax:
// import { User } from "./types.js";  // User is type-only — needs 'import type'

// Error under isolatedModules:
// const enum Role { Admin, User }     // banned — use a regular enum or union
// export { User };                    // banned — needs 'export type { User }'`,
        },
        question(
          "q-verbatim",
          "verbatim",
          "What does verbatimModuleSyntax require?",
          {
            explicit: "Type-only imports/exports must be marked 'import type'/'export type'; everything else is emitted verbatim",
            none: "Nothing — it is the default",
            strict: "All imports must be type-only",
          },
          "explicit",
          "It preserves your syntax exactly: no auto-elision of 'unused' imports, so per-file transpilers stay correct.",
        ),
        question(
          "q-isolated",
          "isolated",
          "Why does isolatedModules ban const enums?",
          {
            inline: "Their values are inlined at compile time — a single-file transpiler can't resolve them without the whole program",
            slow: "They compile slowly",
            mutable: "They are mutable",
          },
          "inline",
          "isolatedModules means every file transpiles alone; const enum members don't exist at runtime for a lone file to read.",
          { difficulty: 2 },
        ),
        realCase(
          "vi-case",
          "The enum that worked in dev and broke in build",
          "A library used `const enum` for feature flags. tsc compiled it fine; the downstream bundler (esbuild, per-file) emitted `undefined` for every flag.",
          "Feature flags silently evaluated false in production builds — dark features shipped 'off' with no error.",
          "const enum members are erased and inlined by tsc; transpilers working file-by-file never saw the values.",
          "Enabling isolatedModules flagged the const enum at compile time; switching to a regular enum (or union of literals) gave every transpiler real runtime values.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "moduleResolution nodenext for libraries and any code Node runs directly",
      "moduleResolution bundler for apps bundled by Vite/webpack/esbuild",
      "package.json 'imports' (#aliases) for internal path aliases — works in every tool",
      "verbatimModuleSyntax + isolatedModules whenever a non-tsc transpiler touches your files (Vite, esbuild, swc, tsdown)",
      "Explicit .js extensions on relative imports under nodenext",
    ],
    avoid: [
      "baseUrl+paths for new code — legacy, tsc-only, breaks under nodenext",
      "Extensionless relative imports under nodenext — they fail at runtime",
      "const enums and unmarked type re-exports under isolatedModules",
      "'bundler' resolution for published packages — consumers' Node can't resolve it",
    ],
  },

  explain: {
    prompt: "Explain moduleResolution nodenext vs bundler, subpath imports, and the verbatimModuleSyntax/isolatedModules pair — and when each applies.",
    modelAnswer:
      "moduleResolution decides how tsc finds imported files. 'bundler' trusts a downstream bundler: extensionless imports and package.json exports work, suited to apps built by Vite/webpack/esbuild. 'nodenext' mirrors Node's real rules: relative ESM imports need explicit extensions ('./utils.js' for utils.ts) and resolution respects each file's module kind — required for libraries and anything Node executes directly. For path aliases, package.json 'imports' with '#'-prefixed specifiers is the modern replacement for baseUrl+paths: every tool (tsc, Node, vitest, tsx) resolves it identically, while baseUrl is tsc-only and incompatible with nodenext. 'exports' is the public twin controlling what consumers may import. verbatimModuleSyntax stops tsc from eliding imports it deems type-only, forcing explicit 'import type'/'export type' — essential when babel/esbuild/swc transpile per file. isolatedModules bans constructs needing whole-program info (const enums, unmarked type re-exports). Enable both in any codebase touched by a non-tsc transpiler.",
  },

  reviewQuestions: [
    reviewQuestion("r-nodenext", "nodenext", "Under nodenext ESM, importing ./utils.ts requires...", { js: '"./utils.js"', ts: '"./utils.ts"', none: '"./utils"' }, "js", "Write the emitted extension; tsc maps it back to the .ts source."),
    reviewQuestion("r-bundler", "bundler", "moduleResolution bundler suits...", { app: "Bundled apps, not raw Node", lib: "Node-run libraries", all: "Everything" }, "app", "Only bundlers can resolve its relaxed rules."),
    reviewQuestion("r-subpath", "subpath-imports", "package.json 'imports' beats baseUrl because...", { universal: "All tools resolve it identically; baseUrl is tsc-only", speed: "It is faster", short: "Aliases are shorter" }, "universal", "Subpath imports are a Node standard."),
    reviewQuestion("r-verbatim", "verbatim", "verbatimModuleSyntax forces...", { explicit: "Explicit 'import type'/'export type' markers; verbatim emit", none: "Nothing", strict: "All-type imports" }, "explicit", "Per-file transpilers can't auto-detect type-only imports."),
    reviewQuestion("r-isolated", "isolated", "isolatedModules bans const enums because...", { inline: "Values are inlined; single-file transpilers can't resolve them", slow: "Slow", mutable: "Mutable" }, "inline", "Each file must transpile without whole-program info."),
    reviewQuestion("r-exports", "subpath-imports", "'exports' vs 'imports' in package.json...", { public: "exports = consumer-facing API; imports = private aliases", same: "Identical", order: "Sequence matters" }, "public", "imports uses #-prefixed private specifiers."),
  ],

  summary: [
    "bundler resolution for apps; nodenext for libraries and Node-run code",
    "nodenext requires explicit .js extensions on relative ESM imports",
    "package.json 'imports' (#aliases) replaces baseUrl — resolved by every tool",
    "'exports' defines the public API; 'imports' is private",
    "verbatimModuleSyntax requires explicit type-only import/export markers",
    "isolatedModules bans const enums and unmarked type re-exports",
  ],

  sources: [
    { label: "TypeScript docs: Module Resolution", url: "https://www.typescriptlang.org/docs/handbook/modules/module-resolution.html" },
    { label: "TypeScript docs: tsconfig reference (moduleResolution)", url: "https://www.typescriptlang.org/tsconfig/moduleResolution.html" },
    { label: "TypeScript docs: tsconfig reference (verbatimModuleSyntax)", url: "https://www.typescriptlang.org/tsconfig/verbatimModuleSyntax.html" },
    { label: "TypeScript docs: tsconfig reference (isolatedModules)", url: "https://www.typescriptlang.org/tsconfig/isolatedModules.html" },
    { label: "Node.js docs: Subpath imports", url: "https://nodejs.org/api/packages.html#subpath-imports" },
  ],
};
