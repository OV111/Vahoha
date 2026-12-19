// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-testing",
  title: "Testing TypeScript: Vitest, Jest and type assertions",
  mystery: "A test asserted `expect(result).toEqual({ id: 1 })` — and passed. Then someone changed the return type to `{ id: string }` and updated the mock. The test still passed because toEqual doesn't check types. The type broke silently. What test primitive catches type regressions?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-tooling", "ts-runtime-validation"],

  shortAnswer:
    "Vitest runs TypeScript natively with esbuild — no extra transpile config beyond the tsconfig. Jest needs ts-jest or babel for TypeScript. expectTypeOf (Vitest) and expect-type style assertions check types at compile time inside tests — they fail the build when types drift, not just runtime assertions.",

  ideas: [
    { id: "vitest-ts", text: "Vitest handles TypeScript natively via esbuild — tsconfig paths and types just work" },
    { id: "jest-ts", text: "Jest needs ts-jest (type-checking transform) or babel/swc (transpile-only, faster but no type errors)" },
    { id: "expecttypeof", text: "expectTypeOf<T>() asserts compile-time types — fails the build on type mismatches" },
    { id: "type-tests", text: "Type-level tests catch signature drift that runtime assertions miss — toEqual doesn't check types" },
    { id: "test-types", text: "Test files need their own tsconfig or types for globals (describe/it/expect) — Vitest provides vitest/globals types" },
  ],

  misconceptions: [
    {
      id: "runtime-only",
      belief: "If the test passes at runtime, the types are fine",
      correction: "Runtime assertions check values, not types. `expect(x).toBe(1)` passes whether x is number or string '1' won't... actually it checks value equality — but type changes that keep the same runtime value pass silently. expectTypeOf catches those.",
    },
    {
      id: "jest-easy",
      belief: "Jest works with TypeScript out of the box",
      correction: "Jest needs a transform: ts-jest (type-checks, slower) or babel/swc (transpile-only, faster). Without one, Jest can't parse .ts files.",
    },
    {
      id: "type-tests-slow",
      belief: "Type-level tests slow down the test suite",
      correction: "expectTypeOf assertions are compile-time only — they add zero runtime cost. The 'test' is the TypeScript compiler failing on a type mismatch during the test run's type-check pass.",
    },
  ],

  sections: [
    {
      id: "vitest",
      title: "Vitest + TypeScript",
      simpler:
        "Vitest is Vite's test runner — it uses the same esbuild transform as your dev server, so TypeScript 'just works' with your existing tsconfig. No babel config, no ts-jest dance.",
      blocks: [
        text(
          "vitest-1",
          `Vitest uses **esbuild** to transpile TypeScript — same as Vite dev. Your \`tsconfig.json\` paths, decorators, and target settings carry over automatically.

\`\`\`ts
// vitest.config.ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },  // match tsconfig paths
  },
  test: {
    globals: true,          // describe/it/expect without imports
    environment: "node",    // or "jsdom" for DOM tests
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
});
\`\`\`

\`\`\`ts
// src/utils.test.ts — TypeScript test, no extra setup
describe("formatDate", () => {
  it("formats ISO strings", () => {
    expect(formatDate("2024-01-15")).toBe("Jan 15, 2024");
  });
});
\`\`\`

**Types for test globals**: with \`globals: true\`, add Vitest's types to tsconfig:

\`\`\`json
{ "compilerOptions": { "types": ["vitest/globals"] } }
\`\`\`

or import explicitly: \`import { describe, it, expect } from "vitest"\` — works either way.

**Watch mode**: \`vitest\` runs once, \`vitest --watch\` (or \`vitest dev\`) re-runs on file changes — same HMR speed as Vite.`,
        ),
        {
          id: "vitest-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// vitest.config.ts — minimal TypeScript setup
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",          // for React/component tests
    setupFiles: ["./src/test/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
    },
  },
});

// tsconfig.json — include test types
// "types": ["vitest/globals"]

// src/test/setup.ts
import "@testing-library/jest-dom/vitest";  // adds toBeInTheDocument etc.`,
        },
        question(
          "q-vitest-transform",
          "vitest-ts",
          "How does Vitest handle TypeScript?",
          {
            esbuild: "Via esbuild — same transform as Vite dev, tsconfig paths work automatically",
            babel: "Via babel with preset-typescript",
            tsc: "Via tsc compilation",
          },
          "esbuild",
          "Vitest shares Vite's pipeline — esbuild transpiles TS fast, no separate config.",
        ),
        question(
          "q-globals",
          "test-types",
          "With globals: true, how do you get describe/it/expect types?",
          {
            types: "Add \"vitest/globals\" to tsconfig types array",
            import: "Always import from vitest",
            any: "They're untyped",
          },
          "types",
          "Vitest ships type declarations for its globals — add them to tsconfig so the compiler knows describe/it/expect exist.",
        ),
        realCase(
          "vitest-case",
          "The Jest config that fought the tsconfig",
          "A Vite project used Jest for tests. Jest's babel transform didn't respect tsconfig paths — every '@/...' import failed in tests but worked in the app.",
          "The team maintained two separate alias configs (vite.config + jest.config) that kept drifting apart.",
          "Jest uses its own transform pipeline independent of Vite's — module resolution differed.",
          "Switching to Vitest unified the pipeline — tests and app share the same Vite config, aliases, and transforms. One config, zero drift.",
        ),
      ],
    },
    {
      id: "jest",
      title: "Jest with TypeScript",
      simpler:
        "Jest predates native TS support — it needs a transform to understand .ts files. ts-jest type-checks while transpiling; babel/swc just strips types faster but can't catch type errors.",
      blocks: [
        text(
          "jest-1",
          `Jest can't parse TypeScript natively — you need a **transform**:

**ts-jest** — the standard TypeScript transform:

\`\`\`js
// jest.config.js
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },  // tsconfig paths
};
\`\`\`

\`\`\`json
// tsconfig.json — ts-jest reads this
{ "compilerOptions": { "types": ["jest", "node"] } }
\`\`\`

ts-jest **type-checks during transform** — type errors in test files fail the test run. Slower but catches type bugs.

**babel-jest + @babel/preset-typescript** — faster, transpile-only:

\`\`\`js
module.exports = {
  transform: { "^.+\\.tsx?$": ["babel-jest", { presets: ["@babel/preset-typescript", "@babel/preset-env"] }] },
};
\`\`\`

Strips types without checking — faster, but type errors slip through to tsc separately.

**@swc/jest** — Rust-based, fastest option, also transpile-only.

**When to choose**: new projects → Vitest (simpler). Existing Jest codebase → keep Jest, add ts-jest for type safety or swc for speed. Migrating Jest→Vitest is usually straightforward for most test patterns.`,
        ),
        {
          id: "jest-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// jest.config.js — ts-jest setup
module.exports = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  roots: ["<rootDir>/src"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",     // match tsconfig paths
    "\\.(css|less|scss)$": "identity-obj-proxy",
  },
  setupFilesAfterEnv: ["<rootDir>/src/test/setup.ts"],
};

// babel alternative — faster, no type-checking:
// transform: { "^.+\\.(ts|tsx)$": ["babel-jest", { presets: [...] }] }

// test file — same API as Vitest:
// describe("add", () => { it("adds", () => { expect(add(1,2)).toBe(3); }); });`,
        },
        question(
          "q-jest-transform",
          "jest-ts",
          "Jest needs a transform for TypeScript because...",
          {
            parse: "Jest's default parser can't read .ts syntax — ts-jest/babel/swc strip or compile it first",
            slow: "It's faster without one",
            types: "Types aren't supported",
          },
          "parse",
          "Jest was built for JavaScript; TypeScript syntax needs transpilation before Jest can run it.",
        ),
        question(
          "q-tsjest-vs-babel",
          "jest-ts",
          "ts-jest vs babel-jest for TypeScript?",
          {
            check: "ts-jest type-checks during transform (catches type errors); babel/swc transpile-only (faster)",
            same: "They are identical",
            babel: "babel is always better",
          },
          "check",
          "ts-jest integrates type-checking into the test run; babel/swc are faster but leave type errors to tsc.",
          { difficulty: 2 },
        ),
        realCase(
          "jest-case",
          "The type error tests missed",
          "A Jest+babel setup ran tests fine but type errors in test files only surfaced in CI's separate tsc step — after tests had 'passed'.",
          "Developers merged code with broken types because Jest's transpile-only transform never checked them.",
          "babel-jest strips types without checking; the type-check step was separate and easy to skip locally.",
          "Switching to ts-jest (or adding a pre-commit tsc check) made type errors fail at test time — same feedback loop as the code itself.",
        ),
      ],
    },
    {
      id: "expecttypeof",
      title: "expectTypeOf: type assertions in tests",
      simpler:
        "expectTypeOf is a compile-time assertion disguised as a test. It checks that types match EXACTLY — catching drift that runtime assertions can't see.",
      blocks: [
        text(
          "expect-1",
          `Runtime assertions check **values**; \`expectTypeOf\` checks **types**:

\`\`\`ts
import { expectTypeOf } from "vitest";
import { fetchUser } from "./api";

it("fetchUser returns a User", async () => {
  const user = await fetchUser(1);

  // runtime check — passes even if types drift
  expect(user.id).toBe(1);

  // type check — fails the BUILD if return type changes
  expectTypeOf(user).toEqualTypeOf<User>();
  expectTypeOf(user.name).toBeString();
  expectTypeOf(fetchUser).returns.resolves.toEqualTypeOf<User>();
});
\`\`\`

**What it catches**: someone changes \`fetchUser\` to return \`{ id: number; name: string | null }\` — the runtime test still passes (id is still 1), but \`expectTypeOf(user.name).toBeString()\` fails type-checking. The test run errors before any test executes.

**Common matchers**:

- \`toEqualTypeOf<T>()\` — exact type match (branded vs unbranded, optional vs required all matter)
- \`toMatchTypeOf<T>()\` — assignable to T (looser)
- \`.toBeString()/.toBeNumber()/.toBeBoolean()\` — primitive checks
- \`.returns.resolves\` — unwrap Promise return types
- \`.parameter(0)\` — check function parameter types
- \`.branded\` — check for branded types

**Zero runtime cost** — these are compile-time only; the 'test' is tsc failing during the test run's type-check pass.`,
        ),
        {
          id: "expect-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `import { expectTypeOf, describe, it } from "vitest";
import { createUser, type User } from "./users";

describe("createUser types", () => {
  it("accepts correct params", () => {
    expectTypeOf(createUser).parameter(0).toEqualTypeOf<{
      name: string;
      email: string;
    }>();
    expectTypeOf(createUser).returns.toEqualTypeOf<User>();
  });

  it("rejects bad input at compile time", () => {
    // @ts-expect-error — name must be string, not number
    createUser({ name: 123, email: "a@b.com" });
  });
});

// @ts-expect-error — verifies the error EXISTS
// createUser({ name: "x" });  // missing email — should error

// if the error DOESN'T occur, @ts-expect-error itself errors —
// the test fails because the type system got MORE permissive`,
        },
        question(
          "q-expecttypeof",
          "expecttypeof",
          "What does expectTypeOf check that expect() doesn't?",
          {
            types: "Compile-time types — catches type drift even when runtime values match",
            faster: "Speed",
            values: "Values more precisely",
          },
          "types",
          "expect checks runtime values; expectTypeOf checks the type system itself — they catch different bugs.",
        ),
        question(
          "q-ts-expect-error",
          "type-tests",
          "What does @ts-expect-error do in a test?",
          {
            verify: "Asserts that the next line HAS a type error — fails if the error doesn't occur",
            ignore: "Ignores the error",
            suppress: "Suppresses all errors",
          },
          "verify",
          "@ts-expect-error is a meta-assertion: it verifies the type system rejects bad code — if types get too permissive, the test fails.",
          { difficulty: 2 },
        ),
        realCase(
          "expect-case",
          "The type that drifted silently",
          "A User type gained an optional `deletedAt` field. All runtime tests passed — the field didn't affect assertions.",
          "A downstream consumer's exhaustive switch on User fields broke — the new field wasn't handled. No test caught it because runtime values looked the same.",
          "Runtime assertions can't detect type-level changes that don't affect tested values.",
          "expectTypeOf(user).toEqualTypeOf<User>() in a contract test caught the drift — the type change failed the build before merge, forcing consumers to update their exhaustive checks.",
        ),
      ],
    },
    {
      id: "setup",
      title: "Test setup and configuration",
      simpler:
        "Test setup is where you wire mocks, polyfills, and globals once — so every test file starts clean. Vitest setupFiles run before each test file; Jest uses setupFilesAfterEach similarly.",
      blocks: [
        text(
          "setup-1",
          `**Setup files** run before tests — configure mocks, extend matchers, set env vars:

\`\`\`ts
// src/test/setup.ts
import "@testing-library/jest-dom/vitest";  // adds toBeInTheDocument etc.

// mock browser APIs not in jsdom
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false, media: query,
    addListener: () => {}, removeListener: () => {},
    addEventListener: () => {}, removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// env vars for tests
process.env.API_URL = "http://test.local";
\`\`\`

**Vitest config for TypeScript**:

\`\`\`ts
export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    // typecheck mode — runs tsc on test files:
    typecheck: {
      enabled: true,              // enables expectTypeOf checking
      include: ["src/**/*.test-d.ts"],  // or all test files
    },
  },
});
\`\`\`

**test-d.ts convention**: files ending in \`.test-d.ts\` are type-only tests — Vitest's typecheck mode runs them through tsc without executing. Perfect for expectTypeOf assertions that shouldn't run at runtime.

**Coverage**: \`vitest --coverage\` uses V8 coverage — shows which lines/branches your tests hit. Type coverage tools (type-coverage) measure what % of your code is typed vs any.`,
        ),
        {
          id: "setup-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// vitest.config.ts — full TypeScript setup
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    typecheck: {
      enabled: true,
      include: ["src/**/*.test-d.ts"],
    },
    coverage: { provider: "v8", include: ["src/**/*.{ts,tsx}"], exclude: ["src/test/**"] },
  },
});

// package.json scripts:
// "test": "vitest run",
// "test:watch": "vitest",
// "test:types": "vitest --typecheck",
// "test:coverage": "vitest run --coverage"`,
        },
        question(
          "q-typecheck",
          "type-tests",
          "Vitest's typecheck mode...",
          {
            tsc: "Runs tsc on test files — expectTypeOf assertions become compile errors on mismatch",
            runtime: "Only checks runtime",
            slow: "Is very slow",
          },
          "tsc",
          "typecheck.enabled runs the TypeScript compiler on test files — type assertions fail the build, not just the test.",
          { difficulty: 2 },
        ),
        question(
          "q-test-d",
          "type-tests",
          "Files ending in .test-d.ts are...",
          {
            types: "Type-only tests — run through tsc, never executed at runtime",
            debug: "Debug tests",
            slow: "Slow tests",
          },
          "types",
          "The -d.ts convention tells Vitest these are type assertions only — perfect for expectTypeOf.",
        ),
        realCase(
          "setup-case",
          "The test that needed browser APIs",
          "Component tests crashed because jsdom lacks matchMedia, IntersectionObserver, and ResizeObserver — browser APIs jsdom doesn't implement.",
          "Every test file needed its own polyfill mocks; setup was duplicated and inconsistent.",
          "No centralized test setup — each file mocked what it needed, missing some.",
          "A single setup.ts polyfilled all missing browser APIs once — every test file inherited them. matchMedia mock in setup, not per-file.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Vitest for new TypeScript projects — native TS support, Vite-compatible config",
      "Jest + ts-jest when staying in an existing Jest codebase and wanting type-checking",
      "babel-jest or @swc/jest for faster Jest runs when type-checking happens separately",
      "expectTypeOf for contract tests — catch type drift that runtime assertions miss; @ts-expect-error verifies bad code IS rejected",
      "test-d.ts files for type-only tests; setupFiles for shared mocks, polyfills, env vars",
    ],
    avoid: [
      "Relying only on runtime assertions — they can't catch type changes",
      "Jest without a TypeScript transform — it can't parse .ts files",
      "babel-jest when you need type errors caught in tests — use ts-jest or separate tsc check",
      "Duplicating alias configs across vite/jest — use Vitest to unify",
      "Writing type assertions as runtime tests — use test-d.ts or typecheck mode",
    ],
  },

  explain: {
    prompt: "Explain Vitest vs Jest for TypeScript, expectTypeOf type assertions, and test setup — including when each tool fits.",
    modelAnswer:
      "Vitest uses esbuild (same as Vite dev) to transpile TypeScript natively — tsconfig paths, aliases, and types work automatically with one config. It's the modern default for new projects. Jest needs a transform: ts-jest type-checks during transpilation (catches type errors in tests, slower), while babel-jest or @swc/jest transpile-only (faster but type errors need a separate tsc pass). For existing Jest codebases, ts-jest adds type safety; for new projects, Vitest is simpler. expectTypeOf is Vitest's compile-time assertion — it checks types match exactly inside tests, catching drift that runtime assertions miss (toEqual doesn't verify types). @ts-expect-error verifies the type system rejects bad code — if types get too permissive, the test fails. Type-only tests live in .test-d.ts files run through Vitest's typecheck mode. Setup files (setupFiles) configure mocks, polyfills, and env vars once for all tests — essential for browser APIs jsdom lacks (matchMedia, IntersectionObserver).",
  },

  reviewQuestions: [
    reviewQuestion("r-vitest", "vitest-ts", "Vitest handles TypeScript via...", { esbuild: "esbuild — same as Vite dev", babel: "babel", tsc: "tsc" }, "esbuild", "Shared Vite pipeline — no separate transform config."),
    reviewQuestion("r-jest", "jest-ts", "Jest needs a transform because...", { parse: "Default parser can't read .ts syntax", speed: "It's faster", types: "Types unsupported" }, "parse", "Jest predates TS — ts-jest/babel/swc transpile first."),
    reviewQuestion("r-tsjest", "jest-ts", "ts-jest vs babel-jest...", { check: "ts-jest type-checks; babel transpiles only", same: "Identical", babel: "babel better" }, "check", "ts-jest catches type errors in tests; babel is faster."),
    reviewQuestion("r-expecttypeof", "expecttypeof", "expectTypeOf checks...", { types: "Compile-time types — catches drift runtime assertions miss", values: "Runtime values", speed: "Speed" }, "types", "Type assertions fail the build, not just the test."),
    reviewQuestion("r-ts-expect", "type-tests", "@ts-expect-error...", { verify: "Asserts the next line HAS a type error", ignore: "Ignores errors", suppress: "Suppresses all" }, "verify", "Meta-assertion: fails if the expected error doesn't occur."),
    reviewQuestion("r-typecheck", "type-tests", "Vitest typecheck mode...", { tsc: "Runs tsc on test files for type assertions", runtime: "Runtime only", slow: "Very slow" }, "tsc", "Enables expectTypeOf checking at compile time."),
  ],

  summary: [
    "Vitest: native TS via esbuild — same config as Vite dev",
    "Jest: needs ts-jest (type-checks) or babel/swc (transpile-only)",
    "expectTypeOf asserts compile-time types inside tests",
    "@ts-expect-error verifies bad code IS rejected by types",
    ".test-d.ts files for type-only tests; typecheck mode runs tsc",
    "setupFiles for shared mocks, polyfills, env vars",
  ],

  sources: [
    { label: "Vitest documentation", url: "https://vitest.dev/" },
    { label: "Vitest: Type testing (expectTypeOf)", url: "https://vitest.dev/api/expect-typeof.html" },
    { label: "Jest: TypeScript via ts-jest", url: "https://jestjs.io/docs/getting-started#using-typescript" },
    { label: "TypeScript docs: Type Checking in Tests", url: "https://www.typescriptlang.org/docs/handbook/intro-to-js-ts.html" },
  ],
};
