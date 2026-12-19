// Same shape as js-functions.js (learn_topics). Jest fundamentals for the
// MERN testing layer.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "jest-basics",
  title: "Jest basics: describe, it, expect",
  mystery: "A suite of 200 tests ran in 40 minutes — because every test re-imported the whole app and re-seeded the database inside the test body instead of beforeEach.",
  minutes: 30,
  lang: "js",
  requires: ["js-functions"],

  shortAnswer:
    "Jest organizes tests as describe blocks (groups) containing it/test cases, with beforeEach/afterEach for per-test setup and beforeAll/afterAll for suite-level setup. Assertions use expect(actual).toBe/toEqual/toThrow/toContain matchers; async tests return the promise or use async/await. Tests run in isolated module registries per file, so mocks don't leak between files — but state inside a file persists between its tests unless you reset it.",

  ideas: [
    { id: "describe-it", text: "describe groups related tests; it/test declares one case — names read as sentences" },
    { id: "matchers", text: "expect(actual).toX(matchers) is the assertion vocabulary — toBe for identity, toEqual for deep equality, toThrow for errors" },
    { id: "hooks", text: "beforeEach/afterEach run around EVERY test; beforeAll/afterAll run once per describe — pick the right scope" },
    { id: "async", text: "Async tests must return the promise or be async — a floating promise makes the test pass before it finishes" },
    { id: "isolation", text: "Each test FILE gets a fresh module registry; tests within a file share state unless reset" },
    { id: "focused", text: ".only and .skip control which tests run — never commit them; CI should run the whole suite" },
  ],

  misconceptions: [
    {
      id: "tobe-everything",
      belief: "toBe works for comparing objects and arrays",
      correction: "toBe is Object.is identity — two equal objects are different references. Use toEqual for deep equality, toBe for primitives/identity.",
    },
    {
      id: "async-fire",
      belief: "An async test passes as long as the code inside eventually works",
      correction: "If you don't return the promise or await inside, Jest finishes the test immediately — assertions may never run and the test 'passes' vacuously.",
    },
    {
      id: "beforeeach-cost",
      belief: "Put expensive setup in beforeEach because it's the safest place",
      correction: "beforeEach runs per test — 200 tests × DB seed = slow suite. Immutable setup belongs in beforeAll; per-test state resets in beforeEach.",
    },
    {
      id: "only-commit",
      belief: "Committing .only or .skip is fine during development",
      correction: "They silently shrink the suite — CI runs fewer tests than you think. Lint rules (jest/no-focused-tests) and code review catch them before merge.",
    },
  ],

  sections: [
    {
      id: "structure",
      title: "describe, it, expect",
      simpler:
        "A test file is a checklist: describe is the section header, it is one checkbox, expect is how you verify the checkbox actually got ticked correctly.",
      blocks: [
        text(
          "structure-1",
          `The anatomy of a Jest test:

\`\`\`js
describe("calculateTotal", () => {
  it("sums line items", () => {
    expect(calculateTotal([{ price: 10 }, { price: 5 }])).toBe(15);
  });

  it("returns 0 for an empty cart", () => {
    expect(calculateTotal([])).toBe(0);
  });

  it("throws on negative prices", () => {
    expect(() => calculateTotal([{ price: -1 }])).toThrow();
  });
});
\`\`\`

Matcher vocabulary you'll use daily:

| Matcher | Checks |
| --- | --- |
| \`toBe\` | Identity (Object.is) — primitives |
| \`toEqual\` | Deep equality — objects, arrays |
| \`toStrictEqual\` | Deep equality + type/undefined strictness |
| \`toContain\` | Array/string contains |
| \`toThrow\` | Function throws |
| \`toBeNull\` / \`toBeUndefined\` | Specific nullish |
| \`toMatchObject\` | Partial deep match |
| \`toHaveLength\` | .length property |

Naming convention: \`it("does X when Y")\` — the failure output should read as a sentence.`,
        ),
        {
          id: "structure-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "toBe vs toEqual — the classic trap",
          source: `const a = { x: 1 };
const b = { x: 1 };

console.log(a === b);            // false — different objects
// toBe would fail here; toEqual passes:
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
console.log(eq(a, b));            // true — same contents`,
          output: ["false", "true"],
        },
        question(
          "q-toequal",
          "matchers",
          "expect({a:1}).toBe({a:1}) fails. Why?",
          {
            ref: "toBe compares identity — two object literals are different references",
            order: "Key order matters to toBe",
            strict: "toBe is for strings only",
          },
          "ref",
          "toBe is Object.is — same reference required. Deep-equal objects need toEqual.",
        ),
        question(
          "q-naming",
          "describe-it",
          "Best test name style?",
          {
            sent: "it('returns 404 when the user does not exist') — reads as a sentence",
            terse: "it('test1') — short and fast to type",
            fn: "it('calculateTotal') — name the function",
          },
          "sent",
          "Failure output prints the name — 'returns 404 when...' tells you exactly what broke.",
        ),
      ],
    },
    {
      id: "hooks",
      title: "Setup hooks: beforeEach vs beforeAll",
      simpler:
        "beforeAll is prepping the kitchen once for the whole dinner service; beforeEach is wiping the counter between every single dish.",
      blocks: [
        text(
          "hooks-1",
          `Four hooks, two scopes:

\`\`\`js
describe("orders API", () => {
  beforeAll(async () => {
    await db.connect();        // ONCE — expensive, immutable setup
    await seedBaseData();
  });

  beforeEach(async () => {
    await clearOrders();       // EVERY test — per-test state reset
  });

  afterEach(() => jest.clearAllMocks());
  afterAll(async () => db.disconnect());

  it("creates an order", async () => { /* ... */ });
  it("lists orders", async () => { /* ... */ });
});
\`\`\`

Rules:

- **beforeAll**: connections, schema setup, read-only fixtures — runs once per describe.
- **beforeEach**: resetting mutable state (DB collections, mock call counts) — runs per test so tests don't leak into each other.
- **afterEach/afterAll**: the mirrors — cleanup belongs with setup.
- Nested describes inherit outer hooks and can add their own.`,
        ),
        question(
          "q-scope",
          "hooks",
          "You need a fresh empty 'orders' collection for EVERY test. Which hook?",
          {
            each: "beforeEach — per-test reset",
            all: "beforeAll — once is enough",
            none: "No hook — tests are isolated anyway",
          },
          "each",
          "beforeAll runs once — later tests would see earlier tests' data. Per-test state needs beforeEach.",
          { difficulty: 2 },
        ),
        realCase(
          "hooks-case",
          "The 40-minute suite",
          "Every test called seedDatabase() inside its body — 200 tests × full seed = 38 minutes of CI time, and order-dependent flakes when seeds collided.",
          "CI took 40+ minutes; developers stopped running tests locally.",
          "Expensive immutable setup was repeated per test instead of hoisted to beforeAll.",
          "Moved seeding to beforeAll, kept only collection-clearing in beforeEach — suite dropped to ~4 minutes.",
        ),
      ],
    },
    {
      id: "async-iso",
      title: "Async tests and file isolation",
      simpler:
        "An async test is a promise you must hand to Jest — forget the return and Jest grades the wrapper, not the work. And each FILE is a clean room; tests inside it share the furniture.",
      blocks: [
        text(
          "async-iso-1",
          `**Async tests** — two correct shapes:

\`\`\`js
// return the promise
it("fetches the user", () => {
  return fetchUser(1).then((u) => expect(u.name).toBe("Ana"));
});

// or async/await — cleaner
it("fetches the user", async () => {
  const u = await fetchUser(1);
  expect(u.name).toBe("Ana");
});
\`\`\`

The broken version: \`it("...", () => { fetchUser(1).then(...) })\` — no return, no async. Jest sees a sync test, finishes instantly, and the assertions run (or don't) after grading.

**Isolation**: Jest gives each test FILE a fresh module registry — \`jest.mock\` in one file can't leak into another. But tests WITHIN a file share module state: a counter or array mutated by test 1 is still mutated in test 2. Reset in \`beforeEach\`.`,
        ),
        {
          id: "async-iso-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The vacuous pass — async without await",
          source: `let assertionsRan = 0;

// BROKEN: Jest grades before the promise resolves
function fakeAsyncTest() {
  return new Promise((resolve) => setTimeout(() => {
    assertionsRan++;
    resolve();
  }, 10));
}

// what Jest does with it:
const test = { passed: true }; // sync test "passes" immediately
fakeAsyncTest();               // floating — nobody awaits it
setTimeout(() => console.log("assertions ran:", assertionsRan), 50);`,
          output: ["assertions ran: 1"],
        },
        question(
          "q-return",
          "async",
          "it('works', () => { doAsync().then(check) }) with no return — what happens?",
          {
            vacuous: "Jest finishes the test immediately; assertions may run after grading — false passes",
            wait: "Jest waits for the promise automatically",
            fail: "The test always fails",
          },
          "vacuous",
          "Jest only waits for returned promises or async functions — a floating promise escapes grading.",
          { difficulty: 2 },
        ),
        question(
          "q-iso",
          "isolation",
          "jest.mock('./api') in users.test.js affects posts.test.js?",
          {
            no: "No — each test file gets a fresh module registry",
            yes: "Yes — mocks are global",
            setup: "Only if in a setup file",
          },
          "no",
          "File-level isolation is Jest's default — mocks in one file can't leak to another. Within a file, state persists between tests.",
        ),
        realCase(
          "iso-case",
          "The test that passed in isolation, failed in suite",
          "A cart test mutated a shared in-memory store and passed alone. In the full suite it failed — an earlier test file's leftover state (same module instance via a singleton) changed the starting conditions.",
          "CI failed intermittently depending on test order.",
          "The store was a module-level singleton shared across tests in the file; test order determined the outcome.",
          "Reset the store in beforeEach and removed the singleton leak — order independence restored.",
        ),
      ],
    },
    {
      id: "control",
      title: ".only, .skip, and focused runs",
      simpler:
        "It's the 'TODO: finish this later' note that ships — except it silently deletes 199 tests from CI while looking green.",
      blocks: [
        text(
          "control-1",
          `Jest lets you filter which tests run:

\`\`\`js
it.only("the one I'm debugging", () => { /* ... */ });  // runs ONLY this
it.skip("broken, fix later", () => { /* ... */ });      // never runs
xit("same as skip", () => {});
describe.only("this group", () => { /* ... */ });
\`\`\`

Also useful legitimately: \`test.each([1,2,3])("case %i", ...)\` for table-driven tests, and \`it.concurrent\` for parallel-safe async tests.

The discipline: \`.only\`/\`.skip\` are debugging tools — **never commit them**. Add \`jest/no-focused-tests\` to ESLint and a CI check that fails on \`\.only\` in the diff. A green suite that runs 3 of 200 tests is worse than no suite — it lies.`,
        ),
        question(
          "q-only",
          "focused",
          "A PR merges with it.only left in. What does CI report?",
          {
            green: "Green — but only the focused test ran; the rest were silently skipped",
            fail: "CI fails on .only automatically",
            warn: "CI warns but passes",
          },
          "green",
          "Jest exits 0 — focused tests are a feature. That's why lint rules and review must catch them.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "describe/it for grouping; sentence-style test names",
      "beforeAll for expensive setup, beforeEach for per-test resets",
      "Returning promises or async/await in every async test",
      "toEqual for objects, toBe for primitives",
    ],
    avoid: [
      "Floating promises in async tests — false passes",
      "Committing .only/.skip",
      "toBe on objects/arrays",
      "Re-seeding immutable data in beforeEach",
    ],
  },

  explain: {
    prompt: "How do you write basic Jest tests?",
    modelAnswer:
      "Organize tests as describe blocks containing it/test cases with sentence-style names ('returns 404 when...'). Assert with expect(actual).matcher — toBe for identity/primitives, toEqual for deep equality, toThrow for errors, toContain for arrays/strings. Setup hooks have two scopes: beforeAll/afterAll run once per describe for expensive immutable setup (connections, seeds), while beforeEach/afterEach run per test for mutable state resets and mock clearing — pick by whether state must be fresh per test. Async tests must return the promise or be async functions; a floating promise lets Jest grade before assertions run, producing false passes. Each test file gets a fresh module registry, but tests within a file share state — reset it in beforeEach. Never commit .only or .skip: they silently shrink the suite while CI stays green, so enforce with lint and review.",
  },

  reviewQuestions: [
    reviewQuestion("r-equal", "matchers", "Compare two objects for equality → ?", { eq: "toEqual", be: "toBe", strict: "toBeTruthy" }, "eq", "toBe is identity; toEqual is deep equality."),
    reviewQuestion("r-hook", "hooks", "Fresh DB state per test → ?", { each: "beforeEach", all: "beforeAll", body: "Inside each test" }, "each", "Per-test mutable state resets in beforeEach."),
    reviewQuestion("r-async", "async", "Async test must…", { ret: "Return the promise or be async", nothing: "Nothing special", sleep: "Use setTimeout" }, "ret", "Jest only waits for returned promises."),
    reviewQuestion("r-iso", "isolation", "Module mocks leak between test files?", { no: "No — fresh registry per file", yes: "Yes, globally", some: "Only in same folder" }, "no", "File-level isolation is default."),
    reviewQuestion("r-only", "focused", "Committing it.only causes…", { silent: "Silent test skipping with green CI", fail: "CI failure", warn: "A warning" }, "silent", "Focused tests are a Jest feature — guard with lint."),
  ],

  summary: [
    "describe groups, it tests, expect asserts — name tests as sentences",
    "toBe = identity, toEqual = deep equality",
    "beforeAll = once per suite, beforeEach = per-test reset",
    "Async tests must return promise or be async — else false passes",
    "Test files are isolated; state within a file persists — reset in beforeEach",
    "Never commit .only/.skip — they silently shrink CI",
  ],

  sources: [
    { label: "Jest — Getting Started", url: "https://jestjs.io/docs/getting-started" },
    { label: "Jest — Using Matchers", url: "https://jestjs.io/docs/using-matchers" },
    { label: "Jest — Setup and Teardown", url: "https://jestjs.io/docs/setup-teardown" },
  ],
};
