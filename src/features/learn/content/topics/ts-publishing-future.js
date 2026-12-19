// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-publishing-future",
  title: "Publishing libraries and the future of TypeScript",
  mystery: "A library author spent a week wiring tsc → rollup → dts-bundle by hand. A new tool bundles, generates types, and writes the exports map automatically — in about a second. What's it called, and what's coming next?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-declaration-files", "ts-monorepo-builds", "ts-module-resolution"],

  shortAnswer:
    "tsdown is a library bundler built on Rolldown (Rust) that handles the whole publish pipeline — bundling, .d.ts generation, and package.json exports — with sensible defaults. For distribution, you ship dist/ with declarations and a correct exports map. The TypeScript compiler itself is being ported to native code (Go) as 'TypeScript 7' — previews available now via @typescript/native-preview/tsgo, promising ~10x faster type-checking.",

  ideas: [
    { id: "tsdown", text: "tsdown bundles libraries and generates .d.ts automatically — handles exports map, formats, externalization" },
    { id: "publish-pipeline", text: "Publishing needs: bundled JS + .d.ts + correct package.json exports/types fields" },
    { id: "tsdown-defaults", text: "tsdown infers config from package.json/tsconfig — deps externalized, devDeps bundled, d.ts from types field" },
    { id: "native-ts", text: "TypeScript 7 is a native (Go) port of the compiler — ~10x faster, preview available as tsgo/@typescript/native-preview" },
    { id: "isolated-decl", text: "isolatedDeclarations makes .d.ts generation fast — explicit return types required so emit is per-file" },
  ],

  misconceptions: [
    {
      id: "tsc-publish",
      belief: "tsc alone is enough to publish a TypeScript library",
      correction: "tsc emits per-file JS + .d.ts but doesn't bundle — consumers get hundreds of files or you need a bundler on top. tsdown/tsup/rollup handle bundling + declarations + exports in one step.",
    },
    {
      id: "native-ready",
      belief: "The native TypeScript compiler is production-ready today",
      correction: "It's a preview — @typescript/native-preview/tsgo works for many projects but is still missing features (incremental builds were a gap). Check the roadmap before betting production on it.",
    },
    {
      id: "dts-manual",
      belief: "You must hand-write .d.ts files for published libraries",
      correction: "tsc generates them from your .ts source; tsdown generates them during bundling (especially fast with isolatedDeclarations). Hand-writing is only for JS-only libraries.",
    },
  ],

  sections: [
    {
      id: "publish-pipeline",
      title: "What publishing a library requires",
      simpler:
        "Publishing a TypeScript library isn't just 'compile and npm publish' — you need bundled JS, type declarations, a correct exports map, and the right package.json fields. Miss one and consumers get broken imports or no types.",
      blocks: [
        text(
          "pub-1",
          `A publishable TypeScript library needs:

**1. Compiled output** — JS that runs in the target environment (Node, browser, both)

**2. Type declarations** — .d.ts files so consumers get autocomplete and checking

**3. package.json fields**:

\`\`\`json
{
  "name": "my-lib",
  "version": "1.0.0",
  "type": "module",
  "main": "./dist/index.cjs",        // CJS fallback
  "module": "./dist/index.js",       // ESM (bundlers prefer)
  "types": "./dist/index.d.ts",      // TypeScript declarations
  "exports": {                        // modern resolution
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js",
      "require": "./dist/index.cjs"
    },
    "./utils": {
      "types": "./dist/utils.d.ts",
      "import": "./dist/utils.js"
    }
  },
  "files": ["dist"],                  // only publish dist/
  "sideEffects": false                // enables tree-shaking
}
\`\`\`

**4. Externalization** — dependencies stay as imports (consumers install them); devDependencies get bundled in.

**The manual pipeline**: tsc → rollup/esbuild → dts-bundle-generator → fix exports — works but fragile, slow, and breaks when deps update.

**Modern tools** (tsdown, tsup) handle all of this automatically — read package.json, infer everything, output correct files.`,
        ),
        {
          id: "pub-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// what tsc alone produces (per-file, unbundled):
// src/index.ts → dist/index.js + dist/index.d.ts
// src/utils.ts → dist/utils.js + dist/utils.d.ts
// src/helpers/format.ts → dist/helpers/format.js + .d.ts
// ...100 files, each importing relatively

// consumers must resolve the whole tree — works but:
// - slow (many small files)
// - internal structure exposed
// - exports map must list every entry point

// tsdown produces:
// dist/index.js (bundled) + dist/index.d.ts (bundled types)
// dist/utils.js + dist/utils.d.ts (if multi-entry)
// clean public API, no internals`,
        },
        question(
          "q-publish-need",
          "publish-pipeline",
          "What does a publishable TS library minimally need?",
          {
            four: "Compiled JS + .d.ts declarations + correct package.json exports/types + externalized deps",
            tsc: "Just tsc output",
            js: "Just JavaScript",
          },
          "four",
          "JS for runtime, .d.ts for types, exports map for resolution, externalization for deps — all four required.",
        ),
        question(
          "q-exports",
          "publish-pipeline",
          "The 'exports' field in package.json...",
          {
            map: "Defines exactly what consumers can import — subpaths, types, conditions (import/require)",
            deps: "Lists dependencies",
            files: "Lists files to publish",
          },
          "map",
          "exports is the public API contract — it controls module resolution for every import specifier.",
        ),
        realCase(
          "pub-case",
          "The package that shipped internals",
          "A library published its entire src/ directory because package.json 'files' wasn't set and .npmignore was missing.",
          "Consumers could import internal modules that weren't meant to be public — breaking changes to 'private' code affected users.",
          "No exports map + no files field — everything in the repo was published.",
          "Setting files: ['dist'] + exports map restricted the public API to intended entry points — internals became private by default.",
        ),
      ],
    },
    {
      id: "tsdown",
      title: "tsdown: the modern library bundler",
      simpler:
        "tsdown is ' batteries-included' for library publishing — it reads your package.json and tsconfig, figures out what to bundle, generates types, and writes the exports map. One command replaces a week of build config.",
      blocks: [
        text(
          "tsdown-1",
          `**tsdown** is a library bundler built on **Rolldown** (Rust-based, Vite's future bundler):

\`\`\`bash
npm install -D tsdown
npx tsdown
\`\`\`

That's it — no config file needed for most projects. tsdown reads \`package.json\` and \`tsconfig.json\` to infer:

- **Entry points**: \`src/index.ts\` by default, or \`exports\` field entries
- **Output formats**: ESM + CJS based on \`type\` field and \`exports\`
- **Externalization**: \`dependencies\`/\`peerDependencies\` stay external; \`devDependencies\` get bundled
- **Types**: generates .d.ts automatically (uses oxc-transform when \`isolatedDeclarations\` is on — much faster)
- **Exports map**: writes correct \`exports\` field if \`exports: true\`

\`\`\`ts
// minimal tsdown.config.ts (optional)
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/utils.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
});
\`\`\`

**isolatedDeclarations** — the speed trick:

\`\`\`json
{ "compilerOptions": { "isolatedDeclarations": true } }
\`\`\`

Requires explicit return types on exported functions — but makes .d.ts generation per-file (no whole-program analysis), dramatically faster. tsdown uses this for near-instant type generation.

**Requirements**: Node ^22.18 || ^24.11 || >=26 for the build tool itself (output can target lower). Check tsdown.dev for current details — the tool evolves fast.`,
        ),
        {
          id: "tsdown-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// package.json — what tsdown reads and writes
{
  "name": "my-lib",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    ".": "./src/index.ts",        // tsdown reads entries from here
    "./utils": "./src/utils.ts"
  },
  "types": "./dist/index.d.ts",
  "files": ["dist"],
  "scripts": {
    "build": "tsdown",
    "dev": "tsdown --watch"
  },
  "dependencies": {
    "zod": "^4.0.0"               // externalized — consumers install
  },
  "devDependencies": {
    "tsdown": "^0.23.0",
    "typescript": "^5.8.0"
  }
}

// tsdown output:
// dist/index.js + index.d.ts + index.cjs (if cjs format)
// dist/utils.js + utils.d.ts
// exports field updated to point at dist/`,
        },
        question(
          "q-tsdown",
          "tsdown",
          "tsdown's main advantage over manual tsc+rollup?",
          {
            auto: "Infers everything from package.json/tsconfig — bundling, types, exports in one command",
            fast: "It's faster (though it is fast — Rolldown is Rust)",
            types: "Better types",
          },
          "auto",
          "Zero-config for most projects — reads your existing config and produces correct output automatically.",
        ),
        question(
          "q-isolated-decl",
          "isolated-decl",
          "isolatedDeclarations makes .d.ts generation fast by...",
          {
            perfile: "Requiring explicit return types so declarations emit per-file without whole-program analysis",
            skip: "Skipping type checking",
            cache: "Caching results",
          },
          "perfile",
          "Explicit types on exports mean each file's .d.ts can be generated independently — no cross-file inference needed.",
          { difficulty: 3 },
        ),
        realCase(
          "tsdown-case",
          "The build config that broke every release",
          "A library's manual build pipeline (tsc → rollup → dts-bundle → exports fix) broke whenever a dependency added a new export or changed module format.",
          "Every release required debugging the build chain; consumers got stale types or broken imports.",
          "Hand-maintained build pipeline with fragile inter-tool contracts.",
          "tsdown's automatic inference handled the dependency changes — the build 'just worked' because it reads package.json fresh each time. Build time dropped from 40s to ~1s.",
        ),
      ],
    },
    {
      id: "native-ts",
      title: "The native TypeScript compiler (TypeScript 7)",
      simpler:
        "TypeScript's compiler is being rewritten in Go — a native binary instead of JavaScript running on Node. The preview is already ~10x faster on most projects. It's the biggest change to the toolchain since TypeScript itself launched.",
      blocks: [
        text(
          "native-1",
          `**TypeScript 7** is a ground-up port of the compiler and language service to **Go** — a compiled native binary:

- **~10x faster** type-checking on most projects
- Lower memory usage
- Parallel checking across files
- Same language, same types — just faster tooling

**Try it today** (preview):

\`\`\`bash
npm install -D @typescript/native-preview
npx tsgo --project tsconfig.json    # drop-in tsc replacement
\`\`\`

\`tsgo\` works like \`tsc\` — same flags, same output. A VS Code extension ("TypeScript (Native Preview)") brings the speed to your editor.

**Status** (as of late 2025):
- ✅ Command-line type-checking works on many real projects
- ✅ Language service (completions, hover, go-to-def) functional in editor
- ⚠️ Some features still missing — incremental builds were a known gap, being filled in
- 🔄 Active development toward TypeScript 7.0 release

**What it means for you**:
- Type-check times drop from minutes to seconds on large codebases
- Editor responsiveness improves dramatically
- CI type-check steps get faster
- The \`typescript\` package will eventually ship the native compiler as \`tsc\`

**Not yet**: don't bet production builds on it — it's a preview. Watch the TypeScript blog for the release roadmap. For now, \`tsc\` (JS) remains the stable choice; \`tsgo\` is for experimentation and projects that want the speed early.`,
        ),
        {
          id: "native-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// trying the native preview:
// npm install -D @typescript/native-preview

// package.json
{
  "scripts": {
    "typecheck": "tsgo --noEmit",        // native — ~10x faster
    "typecheck:stable": "tsc --noEmit"   // fallback to JS tsc
  },
  "devDependencies": {
    "@typescript/native-preview": "latest",
    "typescript": "^5.8.0"             // keep for now
  }
}

// when TS7 ships: 'typescript' package will contain the native compiler
// tsgo becomes tsc — same command, native speed`,
        },
        question(
          "q-native",
          "native-ts",
          "TypeScript 7 / tsgo is...",
          {
            port: "A native (Go) port of the compiler — ~10x faster, currently in preview",
            rewrite: "A complete language rewrite",
            faster: "Just a faster tsc flag",
          },
          "port",
          "Same TypeScript, new implementation — Go binary instead of JS-on-Node. Preview via @typescript/native-preview.",
        ),
        question(
          "q-native-status",
          "native-ts",
          "Can you use the native compiler in production today?",
          {
            preview: "It's a preview — works for many projects but missing features; check roadmap before betting on it",
            yes: "Yes, fully production-ready",
            no: "No, never use it",
          },
          "preview",
          "The preview handles type-checking and editor features for many projects, but incremental builds and edge cases are still being filled in. Watch for the TS7 release.",
          { difficulty: 2 },
        ),
        realCase(
          "native-case",
          "The 8-minute type-check that became 40 seconds",
          "A large monorepo's CI ran tsc --noEmit taking 8 minutes per PR — the longest step in the pipeline, blocking merges.",
          "Developers batched PRs to reduce CI runs; feedback loops stretched to hours.",
          "The JS-based compiler is single-threaded for most operations — type-checking scales poorly on huge codebases.",
          "The native preview (tsgo) cut type-check time to ~40 seconds on the same codebase — CI became practical again while TS7 finished development.",
        ),
      ],
    },
    {
      id: "future",
      title: "The publishing landscape ahead",
      simpler:
        "The TypeScript tooling ecosystem is consolidating: bundlers get faster (Rolldown/Vite), declaration generation gets simpler (isolatedDeclarations), and the compiler itself gets native speed. Publishing a library is becoming 'write code, run one command.'",
      blocks: [
        text(
          "future-1",
          `**Where library publishing is heading**:

**Bundlers converge**: Rolldown (Rust) powers Vite's future and tsdown — one fast bundler for apps AND libraries. The rollup/webpack/esbuild fragmentation is resolving.

**isolatedDeclarations becomes standard**: explicit return types on exports enable per-file .d.ts generation — no whole-program analysis needed. tsdown and tsc both leverage it. The TS team is pushing this as the future of declaration emit.

**Native compiler (TS7)**: ~10x faster type-checking changes what's practical — type-check on every keystroke in huge codebases, instant CI feedback, editor features that don't lag.

**Standard Schema everywhere**: validation libraries interoperate — your published library can accept any compliant schema, future-proofing against vendor changes.

**Package exports maturity**: the exports map is now the standard — conditional exports (import/require/types), subpath patterns, and runtime conditions are well-supported. Writing correct exports is table stakes.

**What this means for you**:
- Learn tsdown (or tsup) for library publishing — it's the current best answer
- Adopt isolatedDeclarations in libraries — faster builds, simpler tooling
- Watch TS7 — when it ships, type-checking speed transforms CI and editor experience
- Design APIs around Standard Schema — validation-agnostic contracts
- Keep package.json exports correct — it's the public contract consumers depend on

The tooling is consolidating around fewer, faster, more opinionated tools — the era of hand-rolled build pipelines is ending.`,
        ),
        {
          id: "future-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// the modern library publish setup:
// tsconfig.json
{
  "compilerOptions": {
    "isolatedDeclarations": true,   // fast .d.ts generation
    "declaration": true,
    "module": "NodeNext",
    "moduleResolution": "nodenext",
    "strict": true
  }
}

// tsdown.config.ts — minimal or zero config
export default {
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
};

// package.json — tsdown maintains exports automatically
// "build": "tsdown"
// "prepublishOnly": "npm run build && npm test"

// the whole pipeline:
// write TS → tsdown → dist/ with .js + .d.ts + exports
// ~1 second, correct by default`,
        },
        question(
          "q-future",
          "native-ts",
          "What's the trend in TS library tooling?",
          {
            converge: "Consolidation: faster bundlers (Rolldown), simpler declarations (isolatedDeclarations), native compiler speed",
            fragment: "More fragmentation",
            stable: "No change",
          },
          "converge",
          "The ecosystem is consolidating around faster, more opinionated tools — Rolldown powers both Vite and tsdown.",
        ),
        question(
          "q-isolated-future",
          "isolated-decl",
          "isolatedDeclarations is important because...",
          {
            fast: "It enables per-file .d.ts generation — no whole-program analysis, dramatically faster builds",
            types: "It adds types",
            strict: "It enables strict mode",
          },
          "fast",
          "Explicit return types on exports mean each file's declarations emit independently — the future of fast type generation.",
          { difficulty: 2 },
        ),
        realCase(
          "future-case",
          "The library that adopted early",
          "An early adopter switched to tsdown + isolatedDeclarations before they were mainstream. Their build went from 40s to 1s.",
          "When TS7 shipped, their CI type-check time dropped from 8 minutes to under a minute — they'd already structured for it.",
          "Adopting modern tooling early meant the TS7 transition was a config change, not a rewrite.",
          "tsdown + isolatedDeclarations + correct exports = future-proof publishing. The team spent zero time on build pipeline maintenance.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "tsdown for publishing TypeScript libraries — zero-config bundling + types + exports",
      "isolatedDeclarations in libraries — explicit return types enable fast per-file .d.ts",
      "Correct package.json exports map — types/import/require conditions per entry point",
      "files: ['dist'] to publish only build output, never src/",
      "@typescript/native-preview/tsgo to try the native compiler — ~10x faster type-checking",
      "Standard Schema for library APIs — accept any compliant validation schema",
    ],
    avoid: [
      "Hand-rolled tsc+rollup+dts pipelines — tsdown handles it automatically",
      "Publishing src/ or entire repo — use files: ['dist'] + exports map",
      "tsc alone for libraries — it doesn't bundle; consumers get file trees",
      "Betting production on tsgo preview — wait for TS7 or keep tsc fallback",
      "Hardcoding Zod types in public APIs — use Standard Schema",
    ],
  },

  explain: {
    prompt: "Explain what's required to publish a TypeScript library, how tsdown simplifies it, and what the native TypeScript compiler (TS7) means for the future.",
    modelAnswer:
      "Publishing a TS library requires compiled JS, .d.ts declarations, correct package.json exports/types fields, and dependency externalization. tsdown (built on Rolldown/Rust) automates the entire pipeline — reads package.json/tsconfig, bundles, generates declarations, writes the exports map — replacing a week of fragile build config with one command. isolatedDeclarations (explicit return types on exports) enables fast per-file .d.ts generation without whole-program analysis. The TypeScript compiler itself is being ported to Go as TypeScript 7 — the preview (@typescript/native-preview, tsgo command) delivers ~10x faster type-checking and is available now for experimentation, though some features like incremental builds are still being filled in. The broader trend: bundlers converge on Rolldown, declaration generation simplifies via isolatedDeclarations, validation interoperates via Standard Schema, and the compiler gets native speed — publishing a library is becoming 'write code, run one command.'",
  },

  reviewQuestions: [
    reviewQuestion("r-publish", "publish-pipeline", "Publishing needs...", { four: "JS + .d.ts + exports map + externalized deps", tsc: "Just tsc", js: "Just JS" }, "four", "All four required for a working typed package."),
    reviewQuestion("r-exports", "publish-pipeline", "exports field defines...", { map: "Public import contract — subpaths, types, conditions", deps: "Dependencies", files: "Files to publish" }, "map", "Controls module resolution for consumers."),
    reviewQuestion("r-tsdown", "tsdown", "tsdown's advantage...", { auto: "Infers config from package.json/tsconfig — one command does everything", fast: "Just faster", types: "Better types" }, "auto", "Zero-config bundling + types + exports."),
    reviewQuestion("r-isolated", "isolated-decl", "isolatedDeclarations speeds .d.ts by...", { perfile: "Enabling per-file generation without whole-program analysis", skip: "Skipping checks", cache: "Caching" }, "perfile", "Explicit types = independent file emit."),
    reviewQuestion("r-native", "native-ts", "TypeScript 7/tsgo is...", { port: "Native Go port of compiler — ~10x faster, in preview", rewrite: "Language rewrite", flag: "A tsc flag" }, "port", "Same TS, new native implementation."),
    reviewQuestion("r-native-status", "native-ts", "Native compiler today...", { preview: "Preview — works for many projects, missing features; check roadmap", ready: "Production-ready", never: "Never use" }, "preview", "Experimental but promising — tsc remains stable choice."),
  ],

  summary: [
    "Publishing needs: JS + .d.ts + exports map + externalized deps",
    "tsdown automates the whole pipeline — bundling, types, exports in one command",
    "isolatedDeclarations enables fast per-file .d.ts generation",
    "TypeScript 7 = native Go port, ~10x faster, preview available as tsgo",
    "Ecosystem consolidating: Rolldown bundlers, Standard Schema, native compiler",
    "Publish dist/ only; exports map is the public contract",
  ],

  sources: [
    { label: "tsdown documentation", url: "https://tsdown.dev/" },
    { label: "TypeScript: Announcing TypeScript Native Previews", url: "https://devblogs.microsoft.com/typescript/announcing-typescript-native-previews/" },
    { label: "TypeScript docs: Project References & Declaration Emit", url: "https://www.typescriptlang.org/docs/handbook/project-references.html" },
    { label: "Node.js docs: package.json exports", url: "https://nodejs.org/api/packages.html#exports" },
    { label: "TypeScript docs: isolatedDeclarations", url: "https://www.typescriptlang.org/tsconfig/isolatedDeclarations.html" },
  ],
};
