// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-ci-quality",
  title: "CI quality gates: tsc --noEmit and type coverage",
  mystery: "A PR merged with 40 new `any` types — the compiler passed because any is valid TypeScript. Six months later, a refactor broke 12 call sites that 'worked' because the types were fake. What CI check would have caught the any-infection before merge?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-compiler-setup", "ts-monorepo-builds"],

  shortAnswer:
    "tsc --noEmit type-checks without emitting files — the CI gate that catches type errors before merge. Type coverage tools (type-coverage, ts-morph based) measure what % of your codebase is typed vs any/unknown — a rising any-count is a quality regression. ESLint rules (no-explicit-any) enforce the policy at commit time; CI runs the full check.",

  ideas: [
    { id: "noemit", text: "tsc --noEmit type-checks without writing files — fast CI gate for type errors" },
    { id: "type-coverage", text: "type-coverage measures % of code that is typed vs any — a metric for type safety debt" },
    { id: "no-explicit-any", text: "ESLint no-explicit-any bans new any types — catches them at commit time" },
    { id: "ci-pipeline", text: "CI runs tsc --noEmit + lint + tests on every PR — type errors block merge" },
    { id: "strict-baseline", text: "For legacy codebases: enable strict incrementally per-directory or per-file, ratchet over time" },
    { id: "eslint-rules", text: "Type-aware ESLint rules (ban-ts-comment, no-floating-promises) catch unsafe patterns the compiler allows" },
  ],

  misconceptions: [
    {
      id: "compile-is-check",
      belief: "If tsc passes, the types are good",
      correction: "tsc passing means no type ERRORS — but `any` is a valid type. A file full of any passes compilation while providing zero type safety. Type coverage measures the quality tsc can't.",
    },
    {
      id: "coverage-runtime",
      belief: "Code coverage % measures type safety",
      correction: "Test coverage measures which lines EXECUTE; type coverage measures which lines are TYPED. A fully tested file full of any has 100% test coverage and 0% type safety.",
    },
    {
      id: "ban-any",
      belief: "Banning any entirely is always right",
      correction: "any is sometimes necessary (interoperability, gradual migration). The goal is preventing NEW any from spreading — eslint disable comments for legitimate cases, CI tracking the trend.",
    },
  ],

  sections: [
    {
      id: "noemit",
      title: "tsc --noEmit in CI",
      simpler:
        "tsc --noEmit is the spell-checker that doesn't print: it runs the full type-check and reports errors, but doesn't write any output files. In CI it runs on every PR — type errors become merge blockers.",
      blocks: [
        text(
          "noemit-1",
          `\`tsc --noEmit\` type-checks your project **without emitting files**:

\`\`\`bash
npx tsc --noEmit          # check, don't write
npx tsc --noEmit --watch  # continuous checking in dev
\`\`\`

**In CI**, this is the primary type-safety gate:

\`\`\`yaml
# .github/workflows/ci.yml
- name: Type check
  run: npx tsc --noEmit
- name: Lint
  run: npm run lint
- name: Test
  run: npm test
\`\`\`

Every PR runs all three — type errors, lint violations, and test failures all block merge. The order matters: typecheck first (fastest fail), then lint, then tests (slowest).

**vs tsc -b --noEmit**: for monorepos with project references, use \`tsc -b --noEmit\` — it respects the reference graph and checks incrementally. Plain \`tsc --noEmit\` on a monorepo root might miss project boundaries.

**Speed matters in CI**: typecheck should complete in under 2-3 minutes even on large codebases — if it's slower, your tsconfig or project structure needs attention (incremental builds, project references, or splitting the check).

**Pre-commit hook**: run \`tsc --noEmit\` (or lint-staged + tsc on changed files) before commit — catches errors before they reach CI at all.`,
        ),
        {
          id: "noemit-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// package.json scripts
{
  "scripts": {
    "typecheck": "tsc --noEmit",
    "typecheck:watch": "tsc --noEmit --watch",
    "lint": "eslint . --ext ts,tsx",
    "test": "vitest run",
    "ci": "npm run typecheck && npm run lint && npm run test"
  }
}

// CI runs: npm run ci
// fails fast on typecheck, then lint, then tests

// pre-commit (lint-staged):
// "*.{ts,tsx}": ["eslint --fix", "tsc --noEmit"]`,
        },
        question(
          "q-noemit",
          "noemit",
          "tsc --noEmit does what?",
          {
            check: "Type-checks without writing output files — fast CI gate",
            emit: "Emits declarations only",
            test: "Runs tests",
          },
          "check",
          "It runs the full compiler check but skips emit — exactly what CI needs for type errors.",
        ),
        question(
          "q-ci-order",
          "ci-pipeline",
          "Why run typecheck before tests in CI?",
          {
            fast: "It fails faster — type errors are cheaper to catch than test failures",
            types: "Types are more important",
            order: "No reason — any order works",
          },
          "fast",
          "Fastest-fail-first: typecheck (seconds) → lint (seconds) → tests (minutes). Catches cheap errors before expensive ones.",
        ),
        realCase(
          "noemit-case",
          "The PR that broke types silently",
          "A PR changed a function signature but didn't update callers. tsc wasn't run in CI — only tests, which passed because the changed path wasn't tested.",
          "Production broke on the untested path; type errors that tsc would have caught immediately were discovered by users.",
          "No type-check step in CI — type errors aren't runtime errors so tests didn't catch them.",
          "Adding tsc --noEmit to CI made the signature change a merge blocker — every caller had to be updated before the PR could land.",
        ),
      ],
    },
    {
      id: "type-coverage",
      title: "Type coverage tools",
      simpler:
        "Type coverage is a percentage: how much of your codebase is fully typed vs any/unknown. It's the metric that catches 'any creep' — the slow infection of untyped code spreading through a typed codebase.",
      blocks: [
        text(
          "coverage-1",
          `**Type coverage** measures what % of your code is typed vs \`any\`:

\`\`\`bash
npx type-coverage --detail
\`\`

Output shows per-file and total coverage:

\`\`\`
src/utils.ts: 95.2%
src/api.ts: 72.1%  ← lots of any
src/legacy.ts: 34.8% ← mostly any
TOTAL: 87.3%
\`\`\`

**What counts as uncovered**: \`any\` types, untyped function params (implicit any), \`// @ts-ignore\`/\`@ts-expect-error\` without justification, \`as any\` casts.

**The ratchet pattern**: set a minimum threshold and enforce it in CI:

\`\`\`bash
npx type-coverage --at-least 85
# fails if coverage drops below 85%
\`\`\`

New code must maintain or improve coverage — you can't add \`any\` without the metric dropping. Over time, raise the threshold as you clean up legacy code.

**ESLint enforcement**: \`@typescript-eslint/no-explicit-any\` bans explicit \`any\` — catches it at commit time:

\`\`\`json
{ "rules": { "@typescript-eslint/no-explicit-any": "error" } }
\`\`\`

For legitimate cases (interoperability, migration), use \`// eslint-disable-next-line\` with a comment explaining why — the disable is visible in review.

**unknown vs any**: prefer \`unknown\` — it forces narrowing before use, providing safety that \`any\` lacks. Type coverage tools count both as uncovered, but unknown is the safer choice when you must be vague.`,
        ),
        {
          id: "coverage-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// CI check — fails if type coverage drops
// package.json
{
  "scripts": {
    "type-coverage": "type-coverage --at-least 85 --detail"
  }
}

// eslint.config.js — ban new any
export default [
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      // stricter: also catch ts-ignore without description
      "@typescript-eslint/ban-ts-comment": ["error", {
        "ts-ignore": "allow-with-description",
        "ts-expect-error": "allow-with-description",
      }],
    },
  },
];

// legitimate any — documented escape hatch:
// eslint-disable-next-line @typescript-eslint/no-explicit-any
// Reason: third-party SDK returns untyped JSON, validated by zod at boundary
const raw = response as any;`,
        },
        question(
          "q-type-coverage",
          "type-coverage",
          "Type coverage measures...",
          {
            pct: "What % of code is typed vs any/unknown — catches any-creep",
            tests: "Test coverage",
            speed: "Build speed",
          },
          "pct",
          "It's the type-safety metric — 87% typed means 13% of your code has no type protection.",
        ),
        question(
          "q-ratchet",
          "type-coverage",
          "The 'ratchet' pattern for type coverage...",
          {
            threshold: "Set a minimum % in CI — new code can't decrease it, forcing gradual improvement",
            all: "Require 100% immediately",
            none: "Don't measure it",
          },
          "threshold",
          "Start where you are, set the floor, raise it over time — prevents regression without blocking all progress.",
          { difficulty: 2 },
        ),
        realCase(
          "coverage-case",
          "The any that multiplied",
          "A codebase started at 92% type coverage. Over 6 months, new code added `any` for 'quick fixes' — coverage dropped to 71%.",
          "A refactor broke 15 call sites that compiled because they were any — the type system had abandoned them months earlier.",
          "No type coverage tracking — any accumulated silently until the safety net had holes everywhere.",
          "Adding type-coverage --at-least 85 to CI stopped the decline immediately. The team then worked the number back up file by file.",
        ),
      ],
    },
    {
      id: "lint-rules",
      title: "ESLint rules for type safety",
      simpler:
        "ESLint catches type-safety violations at commit time — before they reach CI. The rules ban any, require explicit return types on exports, and flag unsafe patterns the compiler allows but shouldn't.",
      blocks: [
        text(
          "lint-1",
          `Key ESLint rules for TypeScript type safety:

**\`@typescript-eslint/no-explicit-any\`** — bans \`any\`:

\`\`\`json
{ "rules": { "@typescript-eslint/no-explicit-any": "error" } }
\`\`\`

\`\`\`ts
function process(data: any) {}        // Error: Unexpected any
function process(data: unknown) {}    // ok — forces narrowing
\`\`\`

**\`@typescript-eslint/ban-ts-comment\`** — requires justification for @ts-ignore:

\`\`\`json
{ "rules": {
  "@typescript-eslint/ban-ts-comment": ["error", {
    "ts-ignore": "allow-with-description",
    "ts-expect-error": "allow-with-description",
    minimumDescriptionLength: 10
  }]
}}
\`\`\`

\`\`\`ts
// @ts-expect-error — SDK returns wrong type, validated by zod below
const data = sdk.getData() as User;
\`\`\`

**\`@typescript-eslint/explicit-function-return-type\`** — requires return types on exported functions (optional, stricter):

\`\`\`ts
export function getUser(id: number) { ... }        // inferred — ok for internal
export function getUser(id: number): Promise<User> { ... }  // explicit — better for public API
\`\`\`

**\`@typescript-eslint/no-unnecessary-type-assertion\`** — flags \`as T\` that doesn't change anything:

\`\`\`ts
const x: string = "hi";
const y = x as string;  // Error: unnecessary assertion
\`\`\`

**\`@typescript-eslint/no-floating-promises\`** — catches unhandled promises:

\`\`\`ts
fetchData();           // Error: Promise must be handled
await fetchData();     // ok
fetchData().catch();   // ok — handled
\`\`\``,
        ),
        {
          id: "lint-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// eslint.config.js — TypeScript strict rules
import tseslint from "typescript-eslint";

export default tseslint.config(
  ...tseslint.configs.strictTypeChecked,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      "@typescript-eslint/ban-ts-comment": ["error", {
        "ts-ignore": "allow-with-description",
        "ts-expect-error": "allow-with-description",
        minimumDescriptionLength: 10,
      }],
    },
  },
);`,
        },
        question(
          "q-no-any",
          "no-explicit-any",
          "@typescript-eslint/no-explicit-any does what?",
          {
            ban: "Errors on any `any` type annotation — forces unknown or proper types",
            warn: "Warns only",
            remove: "Removes any automatically",
          },
          "ban",
          "It makes any a lint error — the only way to use it is eslint-disable with justification.",
        ),
        question(
          "q-ts-comment",
          "eslint-rules",
          "ban-ts-comment with allow-with-description requires...",
          {
            reason: "A comment explaining WHY the ts-ignore/ts-expect-error is needed (min length)",
            nothing: "Nothing — allows all",
            type: "A type annotation",
          },
          "reason",
          "Forces justification — @ts-ignore without explanation is banned; with description it's visible in review.",
          { difficulty: 2 },
        ),
        question(
          "q-floating",
          "eslint-rules",
          "no-floating-promises catches...",
          {
            unhandled: "Promise calls without await/catch/then — unhandled rejections",
            slow: "Slow promises",
            any: "Any promise",
          },
          "unhandled",
          "fetchData() without await creates a floating promise — errors become unhandled rejections invisible to the caller.",
        ),
        realCase(
          "lint-case",
          "The floating promise that crashed silently",
          "A fire-and-forget analytics call `trackEvent()` returned a promise nobody awaited. When the API went down, the rejection was unhandled.",
          "Unhandled promise rejections crashed the Node process in production — no error handler caught it because the promise was floating.",
          "trackEvent() returned a promise that was never awaited or caught — floating promises reject silently.",
          "no-floating-promises flagged it at lint time — the fix was `void trackEvent()` (explicit fire-and-forget) or proper await/catch. The crash became impossible.",
        ),
      ],
    },
    {
      id: "legacy-strict",
      title: "Incremental strict adoption",
      simpler:
        "You can't flip strict on for a legacy codebase overnight — 500 errors at once is overwhelming. The ratchet approach: strict for new code, gradual migration for old, measured by type coverage.",
      blocks: [
        text(
          "legacy-1",
          `**The strict adoption problem**: enabling \`strict: true\` on a legacy codebase produces hundreds of errors — you can't fix them all at once.

**Strategy 1: Per-directory strict**

\`\`\`json
// tsconfig.base.json — non-strict base
{ "compilerOptions": { "strict": false } }

// tsconfig.strict.json — for new/refactored code
{ "extends": "./tsconfig.base.json",
  "compilerOptions": { "strict": true, "noImplicitAny": true } }
\`\`\`

New directories/packages get the strict config; legacy stays non-strict until migrated.

**Strategy 2: Per-file strict via eslint**

\`\`\`json
// eslint overrides — strict rules only for new files
{ "files": ["src/new-feature/**"], "rules": { "@typescript-eslint/no-explicit-any": "error" } }
\`\`\`

**Strategy 3: The ratchet**

1. Measure baseline: \`npx type-coverage\` → 62%
2. Set CI floor: \`--at-least 62\` — can't get worse
3. New code must be typed — coverage can't drop
4. Gradually raise floor as legacy improves: 62% → 70% → 80% → 90%

**Strategy 4: ts-morph / ts-expect-error migration**

For files that can't be strict yet, use \`// @ts-nocheck\` at the top with a tracking ticket — visible debt, not hidden. Remove file-by-file as you fix them.

**The goal**: every PR either maintains or improves type coverage. Strict is the destination; the ratchet is the road.`,
        ),
        {
          id: "legacy-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// migration tracking — visible debt
// src/legacy/old-module.ts
// @ts-nocheck — TODO: migrate to strict (issue #1234)
// This file predates strict mode; tracked for incremental migration.

export function oldFunction(data) {  // implicit any — known debt
  return processData(data);
}

// new code — strict from day one
// src/features/new-feature/service.ts
export function newFunction(data: InputType): OutputType {  // fully typed
  return transform(data);
}

// CI enforces: type-coverage can't drop below baseline
// eslint enforces: no-explicit-any in non-legacy paths`,
        },
        question(
          "q-strict-adopt",
          "strict-baseline",
          "Best approach for strict adoption in legacy code?",
          {
            ratchet: "Incremental: strict for new code, ratchet type coverage floor, migrate file-by-file",
            all: "Enable strict everywhere immediately",
            never: "Never enable strict",
          },
          "ratchet",
          "Big-bang strict fails; the ratchet prevents regression while allowing gradual improvement.",
        ),
        question(
          "q-ts-nocheck",
          "strict-baseline",
          "When is @ts-nocheck appropriate?",
          {
            legacy: "For legacy files pending migration — with a tracking ticket, visible debt",
            always: "Always — it suppresses errors",
            never: "Never use it",
          },
          "legacy",
          "It's a migration marker — visible, tracked, temporary. Better than hidden any or broken strict.",
          { difficulty: 2 },
        ),
        realCase(
          "legacy-case",
          "The strict migration that stalled",
          "A team tried enabling strict on a 200k-line codebase — 3,000 errors. They reverted after a week; strict stayed off for a year.",
          "Type safety remained aspirational; new code copied legacy patterns because 'that's how we do it here.'",
          "All-or-nothing approach — too many errors to fix in one PR, no incremental path.",
          "The ratchet approach: strict for new directories immediately, type-coverage floor in CI preventing decline, @ts-nocheck with tickets for legacy files. Coverage went 62% → 89% over 8 months.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "tsc --noEmit (or tsc -b --noEmit for monorepos) in CI on every PR",
      "type-coverage --at-least N in CI — set floor at current %, raise over time",
      "@typescript-eslint/no-explicit-any as error — ban new any",
      "ban-ts-comment with allow-with-description — force justification for @ts-ignore",
      "no-floating-promises — catch unhandled async errors",
      "Strict for new code; ratchet + @ts-nocheck with tickets for legacy migration",
    ],
    avoid: [
      "Trusting tsc pass as 'types are good' — any passes compilation",
      "Measuring test coverage as type safety — they measure different things",
      "Banning any without escape hatch — legitimate cases need documented disables",
      "Big-bang strict migration — use the ratchet approach",
      "@ts-nocheck without tracking — it becomes permanent invisible debt",
    ],
  },

  explain: {
    prompt: "Explain CI type-checking (tsc --noEmit), type coverage measurement, ESLint type-safety rules, and incremental strict adoption.",
    modelAnswer:
      "tsc --noEmit type-checks without emitting files — the CI gate that catches type errors before merge, run on every PR alongside lint and tests (ordered fastest-first). But tsc passing doesn't mean types are good — any is valid TypeScript. Type coverage tools measure what % of code is typed vs any/unknown; the ratchet pattern sets a CI floor (--at-least N) so coverage can't decline while you improve it. ESLint enforces at commit time: no-explicit-any bans any annotations, ban-ts-comment requires justification for @ts-ignore/@ts-expect-error, no-floating-promises catches unhandled async, no-unnecessary-type-assertion flags redundant casts. For legacy codebases, strict adoption is incremental: strict config for new directories, @ts-nocheck with tracking tickets for unmigrated files, and a rising type-coverage floor — the ratchet prevents regression while allowing gradual improvement from 60% toward 100%.",
  },

  reviewQuestions: [
    reviewQuestion("r-noemit", "noemit", "tsc --noEmit...", { check: "Type-checks without emitting — CI gate", emit: "Emits declarations", test: "Runs tests" }, "check", "Full check, no output files."),
    reviewQuestion("r-coverage", "type-coverage", "Type coverage measures...", { pct: "% typed vs any — catches any-creep", tests: "Test coverage", speed: "Speed" }, "pct", "Type safety metric, not test metric."),
    reviewQuestion("r-ratchet", "type-coverage", "The ratchet pattern...", { floor: "Set minimum % in CI — can't decline, forces improvement", all: "Require 100%", none: "Don't measure" }, "floor", "Prevent regression while migrating gradually."),
    reviewQuestion("r-no-any", "no-explicit-any", "no-explicit-any...", { ban: "Errors on any — forces unknown or proper types", warn: "Warns", remove: "Removes" }, "ban", "Any becomes a lint error."),
    reviewQuestion("r-ts-comment", "eslint-rules", "ban-ts-comment requires...", { reason: "Justification comment for ts-ignore/ts-expect-error", nothing: "Nothing", type: "Type annotation" }, "reason", "Forces visible justification in review."),
    reviewQuestion("r-strict", "strict-baseline", "Legacy strict adoption uses...", { ratchet: "Incremental — strict for new code, ratchet coverage, migrate file-by-file", all: "All at once", never: "Never" }, "ratchet", "Big-bang fails; ratchet prevents regression."),
  ],

  summary: [
    "tsc --noEmit in CI on every PR — typecheck → lint → test order",
    "tsc passing ≠ good types — any is valid; measure type coverage",
    "type-coverage --at-least N sets a floor that can't decline",
    "no-explicit-any, ban-ts-comment, no-floating-promises enforce at commit",
    "Legacy: strict for new code, @ts-nocheck+ticket for old, ratchet coverage up",
    "unknown over any when you must be vague — it forces narrowing",
  ],

  sources: [
    { label: "TypeScript docs: tsc CLI reference", url: "https://www.typescriptlang.org/docs/handbook/compiler-options.html" },
    { label: "type-coverage npm package", url: "https://github.com/planttheidea/type-coverage" },
    { label: "typescript-eslint: no-explicit-any", url: "https://typescript-eslint.io/rules/no-explicit-any" },
    { label: "typescript-eslint: no-floating-promises", url: "https://typescript-eslint.io/rules/no-floating-promises" },
    { label: "TypeScript docs: tsconfig strict", url: "https://www.typescriptlang.org/tsconfig/strict.html" },
  ],
};
