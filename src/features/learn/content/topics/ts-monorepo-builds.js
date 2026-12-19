// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-monorepo-builds",
  title: "Monorepos: project references, incremental builds and Turborepo",
  mystery: "A monorepo with 12 packages took 8 minutes to type-check. Developers ran tsc once in the morning and hoped nothing changed. CI ran the full check on every PR. Half the team had given up on running tests locally. What was missing?",
  minutes: 50,
  lang: "ts",
  requires: ["ts-tsconfig-advanced", "ts-module-resolution", "ts-declaration-files"],

  shortAnswer:
    "Project references let TypeScript build packages in dependency order — each project's .d.ts feeds the next, so unchanged packages skip recompilation. composite: true and incremental: true enable this. Build orchestrators like Turborepo/Nx add caching and parallelism on top — they hash inputs and skip work whose outputs are already cached.",

  ideas: [
    { id: "project-refs", text: "references + composite:true build projects in order, consuming .d.ts outputs not sources" },
    { id: "incremental", text: "incremental: true stores build info (.tsbuildinfo) — unchanged files skip re-checking" },
    { id: "tsc-build", text: "tsc -b (build mode) respects references, builds dependencies first, is incremental by default" },
    { id: "turbo", text: "Turborepo caches task outputs by input hash — unchanged packages skip entirely, local and CI" },
    { id: "composite", text: "composite: true is required for referenced projects — forces declaration emit + build info" },
  ],

  misconceptions: [
    {
      id: "refs-speed-only",
      belief: "Project references are just a speed optimization",
      correction: "They also enforce correct dependency boundaries — a package can only import what its references declare. Circular dependencies become build errors, not runtime surprises.",
    },
    {
      id: "turbo-replaces-tsc",
      belief: "Turborepo replaces tsc — you don't need project references",
      correction: "Turborepo orchestrates tasks (build, test, lint) and caches results, but the TypeScript compiler still does the type-checking. References make tsc itself efficient; Turborepo makes the whole pipeline efficient.",
    },
    {
      id: "incremental-safe",
      belief: "incremental: true is always safe to enable",
      correction: "It caches type-check results in .tsbuildinfo — if dependencies change without the cache knowing, stale results can occur. Always pair with proper project references or clean builds in CI.",
    },
  ],

  sections: [
    {
      id: "project-refs",
      title: "Project references",
      simpler:
        "Project references turn a monorepo into an assembly line: each package builds only after its dependencies, and downstream packages consume the built .d.ts files — not the source. Unchanged packages don't rebuild.",
      blocks: [
        text(
          "refs-1",
          `**Project references** link TypeScript projects in dependency order:

\`\`\`json
// packages/core/tsconfig.json — the dependency
{
  "compilerOptions": {
    "composite": true,          // REQUIRED for referenced projects
    "declaration": true,
    "outDir": "dist",
    "rootDir": "src",
    "strict": true
  },
  "include": ["src"]
}

// packages/app/tsconfig.json — depends on core
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "outDir": "dist" },
  "references": [{ "path": "../core" }],
  "include": ["src"]
}
\`\`\`

**How it works**: \`app\` imports \`@myorg/core\` — tsc resolves it to \`core/dist/*.d.ts\` (the built declarations), NOT \`core/src/*.ts\`. This means:

- \`core\` builds first, \`app\` type-checks against its **output**
- Changing \`core/src\` doesn't force \`app\` to recompile unless \`core\`'s .d.ts changes
- Circular references are impossible — the dependency graph must be a DAG

**Build with**: \`tsc -b\` (build mode) instead of \`tsc -p\`:

\`\`\`bash
tsc -b packages/app        # builds core first, then app
tsc -b packages/app --watch  # rebuilds on changes
tsc -b --clean             # removes build outputs
\`\`\`

\`tsc -b\` is incremental by default — it tracks what changed via \`.tsbuildinfo\` files and skips unchanged work.`,
        ),
        {
          id: "refs-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// monorepo structure:
// packages/
//   core/          — shared types, utils
//   api/           — backend, depends on core
//   web/           — frontend, depends on core
//   cli/           — CLI tool, depends on core + api

// packages/api/tsconfig.json
{
  "compilerOptions": { "composite": true, "outDir": "dist", "rootDir": "src" },
  "references": [{ "path": "../core" }],
  "include": ["src"]
}

// packages/web/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "composite": true, "outDir": "dist", "rootDir": "src" },
  "references": [{ "path": "../core" }],
  "include": ["src"]
}

// packages/cli/tsconfig.json — depends on TWO packages
{
  "compilerOptions": { "composite": true, "outDir": "dist", "rootDir": "src" },
  "references": [{ "path": "../core" }, { "path": "../api" }],
  "include": ["src"]
}

// build everything in order:
// tsc -b packages/cli   → builds core → api → cli`,
        },
        question(
          "q-refs-how",
          "project-refs",
          "Project references make downstream packages consume...",
          {
            dts: "The dependency's built .d.ts output — not its source files",
            src: "Source files directly",
            both: "Both source and output",
          },
          "dts",
          "References redirect imports to declaration outputs — that's what makes incremental builds possible.",
        ),
        question(
          "q-composite",
          "composite",
          "composite: true is required for referenced projects because...",
          {
            emit: "It forces declaration emit + build info tracking for incremental builds",
            speed: "It makes builds faster only",
            strict: "It enables strict mode",
          },
          "emit",
          "References need .d.ts outputs and .tsbuildinfo tracking — composite guarantees both.",
          { difficulty: 2 },
        ),
        question(
          "q-tsc-b",
          "tsc-build",
          "tsc -b vs tsc -p?",
          {
            build: "-b builds project references in order, incrementally; -p builds a single project",
            same: "They are identical",
            fast: "-b is faster always",
          },
          "build",
          "Build mode respects references and is incremental by default — the right choice for monorepos.",
        ),
        realCase(
          "refs-case",
          "The circular dependency that compiled fine",
          "Package A imported from B, B imported from A. Each package's tsconfig compiled independently — no error.",
          "At runtime, circular imports caused undefined exports — A's module loaded before B finished initializing. Tests passed because each package tested in isolation.",
          "Independent tsc -p builds don't see cross-package cycles — each compiles alone.",
          "Project references made the dependency graph explicit — the cycle became a build error ('referenced project may not disable emit' / circular reference detected), caught at compile time.",
        ),
      ],
    },
    {
      id: "incremental",
      title: "Incremental compilation",
      simpler:
        "Incremental compilation is a construction crew's memory: 'we already checked these files, nothing changed, skip them.' The .tsbuildinfo file is the notebook recording what was checked and its results.",
      blocks: [
        text(
          "inc-1",
          `**Incremental compilation** stores type-check results so unchanged files skip re-checking:

\`\`\`json
{
  "compilerOptions": {
    "incremental": true,        // or composite: true (implies incremental)
    "tsBuildInfoFile": "./dist/.tsbuildinfo"
  }
}
\`\`\`

After the first build, tsc writes \`.tsbuildinfo\` — a JSON file tracking:
- Which files were checked and their versions
- The type-check results (semantic diagnostics)
- Dependencies between files

On the next build, tsc compares file hashes/timestamps — unchanged files' results are **reused**, not recomputed. Only changed files and their dependents re-check.

**Impact**: a 12-package monorepo going from 8 minutes to ~30 seconds on incremental rebuilds — you only pay for what changed.

**With project references**: \`tsc -b\` is incremental **by default** — you don't even need to set \`incremental: true\` explicitly on referenced projects (composite implies it).

**Watch mode**: \`tsc -b --watch\` keeps the build info warm — file saves trigger only affected rebuilds, not full recompiles.

**CI caveat**: .tsbuildinfo files are build artifacts — cache them between CI runs (actions/cache) for incremental CI builds, or do clean builds for correctness verification.`,
        ),
        {
          id: "inc-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// tsconfig.json — incremental for a single package
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "outDir": "dist",
    "incremental": true,
    "tsBuildInfoFile": "dist/.tsbuildinfo",
    "strict": true
  },
  "include": ["src"]
}

// first build: full check, writes dist/.tsbuildinfo
// npx tsc

// second build (no changes): reads .tsbuildinfo, skips everything
// npx tsc — completes in milliseconds

// change one file: only that file + dependents re-check
// npx tsc — partial rebuild

// watch mode for dev:
// npx tsc --watch — stays incremental across saves`,
        },
        question(
          "q-incremental",
          "incremental",
          "What does .tsbuildinfo store?",
          {
            results: "File versions, type-check results, and dependencies — enabling skip-unchanged rebuilds",
            types: "Only type definitions",
            cache: "Runtime cache",
          },
          "results",
          "It's a build notebook — records what was checked so unchanged files don't re-check.",
        ),
        question(
          "q-incremental-safe",
          "incremental",
          "When is incremental compilation risky?",
          {
            stale: "When dependencies change without the cache knowing — stale results can occur; pair with references or clean CI builds",
            never: "Never — always safe",
            slow: "It makes builds slower",
          },
          "stale",
          "The cache assumes it knows all dependencies — external changes (new @types, updated deps) can invalidate silently.",
          { difficulty: 2 },
        ),
        realCase(
          "inc-case",
          "The CI that rebuilt everything every time",
          "A 15-package monorepo ran tsc on every file for every PR — 8 minutes of pure type-checking, most of it redundant.",
          "Developers stopped running checks locally; CI became the only feedback, slowing every iteration.",
          "No incremental compilation — every build started from scratch regardless of what changed.",
          "Enabling project references + incremental reduced rebuilds to ~30 seconds — only changed packages re-checked. CI cached .tsbuildinfo between runs for the same benefit.",
        ),
      ],
    },
    {
      id: "turborepo",
      title: "Turborepo and build orchestration",
      simpler:
        "Turborepo is the foreman: it watches which packages depend on which, hashes their inputs, and skips work that's already been done — cached locally and in CI. tsc handles type-checking; Turborepo handles scheduling and caching.",
      blocks: [
        text(
          "turbo-1",
          `**Turborepo** orchestrates monorepo tasks — it doesn't replace tsc, it schedules and caches:

\`\`\`json
// turbo.json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],        // build dependencies first
      "outputs": ["dist/**", ".tsbuildinfo"]
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": []
    },
    "lint": {},
    "typecheck": {
      "dependsOn": ["^typecheck"]
    }
  }
}
\`\`\`

\`\`\`bash
turbo run build    # builds all packages in dependency order
turbo run test     # runs tests, caching results
turbo run lint     # parallel lint across packages
\`\`\`

**How caching works**: Turborepo hashes each task's inputs (source files, configs, env vars, dependency versions). If the hash matches a previous run's cache, it **replays the cached output** — no execution.

\`\`\`bash
# first run: builds everything, caches outputs
turbo run build

# second run (no changes): all cache hits, completes in seconds
turbo run build

# change one file in packages/api: only api + dependents rebuild
\`\`\`

**Local + remote caching**: local cache in \`.turbo/\`; remote cache (Vercel) shares across team and CI — a developer's build can hit cache from CI's earlier run.

**vs project references**: they solve different problems — references make tsc efficient within a build; Turborepo makes the whole pipeline efficient across tasks. Use both: references for tsc's internal ordering, Turborepo for task orchestration and caching.`,
        ),
        {
          id: "turbo-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// turbo.json — task pipeline for TS monorepo
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["src/**", "tsconfig*.json", "package.json"],
      "outputs": ["dist/**", "*.tsbuildinfo"]
    },
    "typecheck": {
      "dependsOn": ["^typecheck"],
      "outputs": []
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": ["coverage/**"]
    },
    "lint": {
      "outputs": []
    }
  }
}

// package.json scripts per package:
// "build": "tsc -b",
// "typecheck": "tsc -b --noEmit",
// "test": "vitest run"

// root package.json:
// "build": "turbo run build",
// "test": "turbo run test",`,
        },
        question(
          "q-turbo-cache",
          "turbo",
          "How does Turborepo skip work?",
          {
            hash: "Hashes task inputs (files, configs, deps) — matching hashes replay cached outputs",
            time: "Skips based on time since last run",
            manual: "Manual cache clearing",
          },
          "hash",
          "Input hashing determines cache hits — same inputs = same outputs = replay cache, no execution.",
        ),
        question(
          "q-turbo-vs-refs",
          "turbo",
          "Turborepo vs project references?",
          {
            layers: "References make tsc efficient within builds; Turborepo orchestrates tasks and caches across the pipeline — complementary",
            replace: "Turborepo replaces references",
            same: "They do the same thing",
          },
          "layers",
          "Different layers: references for compiler ordering, Turborepo for task scheduling + caching. Use both.",
          { difficulty: 2 },
        ),
        realCase(
          "turbo-case",
          "The CI that ran everything twice",
          "A 20-package monorepo's CI ran lint, typecheck, test, and build on every PR — even for docs-only changes. Each task rebuilt dependencies from scratch.",
          "CI took 25 minutes; developers avoided pushing because feedback was too slow.",
          "No task orchestration or caching — every task ran fully regardless of what changed.",
          "Turborepo's input hashing skipped unchanged packages entirely — docs-only PRs completed in under a minute. Remote caching shared results across the team.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Project references (references + composite) for monorepo dependency ordering",
      "tsc -b for building referenced projects — incremental by default",
      "incremental: true for single-package builds that need fast rebuilds",
      "Turborepo for task orchestration + caching across packages (build, test, lint)",
      "Remote caching to share build results across team and CI",
      "Both together: references for compiler efficiency, Turborepo for pipeline efficiency",
    ],
    avoid: [
      "tsc -p in monorepos — it ignores references and builds everything independently",
      "Circular package dependencies — references require a DAG",
      "Relying on incremental without proper references — stale cache risk",
      "Turborepo without project references — you lose tsc's internal ordering",
      "Committing .tsbuildinfo or dist/ — they're build artifacts, cache them not commit them",
    ],
  },

  explain: {
    prompt: "Explain project references, incremental compilation, and Turborepo — how they work together in a TypeScript monorepo.",
    modelAnswer:
      "Project references link tsconfig files in dependency order: each package declares references to its dependencies, and composite: true (required) forces declaration emit + build info. Downstream packages consume .d.ts outputs, not sources — so unchanged dependencies don't trigger rebuilds, and circular dependencies become impossible (the graph must be a DAG). tsc -b (build mode) respects references, builds in order, and is incremental by default via .tsbuildinfo files. Incremental compilation stores type-check results so unchanged files skip re-checking — 12 packages go from 8 minutes to ~30 seconds on rebuilds. Turborepo orchestrates on top: it hashes task inputs (source, configs, deps) and replays cached outputs for unchanged work — scheduling build/test/lint across packages with dependsOn ordering and local/remote caching. References make tsc efficient within a build; Turborepo makes the whole pipeline efficient across tasks. Use both: references for compiler ordering, Turborepo for task orchestration and caching.",
  },

  reviewQuestions: [
    reviewQuestion("r-refs", "project-refs", "Project references make packages consume...", { dts: "Built .d.ts outputs, not sources", src: "Source files", both: "Both" }, "dts", "Declaration outputs enable incremental builds."),
    reviewQuestion("r-composite", "composite", "composite: true is required because...", { emit: "Forces .d.ts emit + build info tracking", speed: "Speed", strict: "Strict mode" }, "emit", "References need declarations and incremental tracking."),
    reviewQuestion("r-tsc-b", "tsc-build", "tsc -b vs tsc -p...", { build: "-b respects references, incremental; -p single project", same: "Same", fast: "-b faster" }, "build", "Build mode for monorepos; -p for standalone."),
    reviewQuestion("r-incremental", "incremental", ".tsbuildinfo stores...", { results: "Check results + dependencies for skip-unchanged", types: "Types", cache: "Runtime" }, "results", "Build notebook enabling partial rebuilds."),
    reviewQuestion("r-turbo", "turbo", "Turborepo caches by...", { hash: "Input hashing — same inputs replay cached outputs", time: "Time", manual: "Manual" }, "hash", "Hash match = cache hit = skip execution."),
    reviewQuestion("r-layers", "turbo", "References vs Turborepo...", { complement: "References for tsc ordering; Turborepo for task orchestration — complementary", replace: "Replace each other", same: "Same" }, "complement", "Different layers — use both."),
  ],

  summary: [
    "Project references: dependency-ordered builds consuming .d.ts outputs",
    "composite: true required — forces declarations + build info",
    "tsc -b builds references in order, incremental by default",
    ".tsbuildinfo caches check results — unchanged files skip",
    "Turborepo hashes inputs and caches task outputs across packages",
    "References for compiler efficiency; Turborepo for pipeline efficiency — use both",
  ],

  sources: [
    { label: "TypeScript docs: Project References", url: "https://www.typescriptlang.org/docs/handbook/project-references.html" },
    { label: "TypeScript docs: tsc -b build mode", url: "https://www.typescriptlang.org/docs/handbook/project-references.html#build-mode" },
    { label: "Turborepo documentation", url: "https://turbo.build/repo/docs" },
    { label: "TypeScript docs: tsconfig reference (composite, incremental)", url: "https://www.typescriptlang.org/tsconfig/composite.html" },
  ],
};
