// Same shape as jest-basics.js (learn_topics). The testing pyramid for MERN
// apps — where to invest effort.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "test-pyramid",
  title: "The testing pyramid: where to invest",
  mystery: "A team wrote only E2E tests — 40 of them, each 30 seconds. CI took 20 minutes, tests were flaky, and a unit-level pricing bug still shipped because no cheap test covered the calculation.",
  minutes: 30,
  lang: "js",
  requires: ["jest-basics"],

  shortAnswer:
    "The testing pyramid says invest most effort in fast, cheap unit tests (pure logic — bottom), fewer integration tests (API + DB together — middle), and a small set of E2E tests (full browser + server — top). Unit tests run in milliseconds and pinpoint failures precisely; E2E tests are slow, flaky, and expensive to maintain. Invert the pyramid (mostly E2E) and CI becomes slow and unreliable; skip the middle and integration bugs slip through.",

  ideas: [
    { id: "three-layers", text: "Unit (pure logic, fast) / Integration (API+DB, medium) / E2E (browser+server, slow) — the pyramid's three tiers" },
    { id: "cheap-fast", text: "Lower tiers are faster, cheaper, more precise — failures point at the exact function" },
    { id: "e2e-expensive", text: "E2E tests are slow, flaky, and brittle — reserve them for critical user journeys only" },
    { id: "ratio", text: "Roughly 70% unit / 20% integration / 10% E2E — heavy at the bottom, light at the top" },
    { id: "inversion", text: "An inverted pyramid (mostly E2E) = slow CI, flaky tests, poor failure diagnostics" },
    { id: "what-goes-where", text: "Pure functions → unit; endpoint+DB → integration; 'user can sign up and buy' → E2E" },
  ],

  misconceptions: [
    {
      id: "e2e-everything",
      belief: "E2E tests are the most valuable — test everything through the UI",
      correction: "E2E is the most expensive and flakiest tier. Testing a price calculation through the browser is 1000x slower than a unit test and fails for UI reasons unrelated to the math.",
    },
    {
      id: "unit-only",
      belief: "Unit tests alone are enough — skip integration and E2E",
      correction: "Unit tests can't catch wiring bugs — wrong route mounting, broken middleware order, serialization errors. You need all three tiers for different failure classes.",
    },
    {
      id: "pyramid-law",
      belief: "The pyramid ratio is a strict rule you must hit",
      correction: "It's a heuristic, not law. A CRUD API might be 80/15/5; a UI-heavy app different. The principle is 'more cheap tests than expensive ones', not exact percentages.",
    },
    {
      id: "coverage-equals-tests",
      belief: "High coverage at any tier means good testing",
      correction: "Coverage measures execution, not tier appropriateness. 100% unit coverage with zero E2E misses 'does the whole flow work' entirely.",
    },
  ],

  sections: [
    {
      id: "tiers",
      title: "The three tiers",
      simpler:
        "Unit tests check one brick; integration tests check the wall; E2E tests check the whole building stands. You need all three — but you inspect thousands of bricks, some walls, and only a few buildings.",
      blocks: [
        text(
          "tiers-1",
          `The pyramid's three levels for a MERN app:

**Unit (bottom, ~70%)** — pure logic, no I/O:
- Utility functions, calculations, validators, reducers
- Jest, mocked dependencies — runs in milliseconds
- Failure points at the EXACT function and line

**Integration (middle, ~20%)** — components working together:
- Express endpoint + real DB (Supertest + mongodb-memory-server)
- React component + mocked API
- Catches wiring bugs unit tests can't see

**E2E (top, ~10%)** — the whole system:
- Playwright/Cypress driving a real browser against a running app
- Critical journeys only: signup, checkout, password reset
- Slow (seconds per test), flaky (timing, animations), expensive to maintain

\`\`\`js
// UNIT — pure logic, no I/O, milliseconds
expect(calculateTax(100, "CA")).toBe(87.5);

// INTEGRATION — endpoint + real DB via Supertest
const res = await request(app).post("/api/orders").send(order).expect(201);

// E2E — real browser, real server, real user flow
await page.goto("/checkout");
await page.click("Place order");
await expect(page).toHaveURL("**/success");
\`\`\``,
        ),
        question(
          "q-tier",
          "three-layers",
          "Testing calculateDiscount() with various inputs is which tier?",
          {
            unit: "Unit — pure function, no I/O",
            integration: "Integration — needs API+DB",
            e2e: "E2E — through the browser",
          },
          "unit",
          "Pure logic with no external dependencies is the definition of a unit test — fastest, cheapest, most precise.",
        ),
        question(
          "q-e2e",
          "e2e-expensive",
          "Why shouldn't you E2E-test every form field validation?",
          {
            slow: "E2E is slow/flaky/expensive — validation logic belongs in unit tests; E2E checks the journey works",
            impossible: "It's technically impossible",
            duplicate: "It duplicates unit tests exactly",
          },
          "slow",
          "E2E costs 1000x a unit test per assertion — reserve it for critical paths, test details at lower tiers.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "ratio",
      title: "The ratio and why it matters",
      simpler:
        "It's a budget allocation: spend most of your testing money on the cheapest, fastest checks; spend little on the expensive end-to-end ones. Invert it and CI bankrupts you in time and flakiness.",
      blocks: [
        text(
          "ratio-1",
          `The classic distribution:

\`\`\`
        /\\
       /  \\      E2E (~10%) — few, critical journeys
      /____\\
     /      \\    Integration (~20%) — API+DB, key flows
    /________\\
   /          \\  Unit (~70%) — all the logic
  /____________\\
\`\`\`

Why the shape matters:

- **Speed**: 1000 unit tests ≈ seconds; 10 E2E tests ≈ minutes. Developers run unit tests constantly; nobody runs a 20-minute suite locally.
- **Precision**: a unit failure says 'calculateTax line 42'; an E2E failure says 'something on the checkout page broke' — debugging time differs by 10x.
- **Flakiness**: E2E depends on timing, animations, network — inherently flaky. Unit tests are deterministic.
- **Maintenance**: E2E selectors break on every UI refactor; unit tests survive redesigns.

The goal isn't hitting exact percentages — it's 'more cheap tests than expensive ones' so the suite stays fast enough to run on every commit.`,
        ),
        {
          id: "ratio-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Cost per test tier, rough numbers",
          source: `const tiers = {
  unit:        { count: 800, msEach: 2,   flaky: "~0%" },
  integration: { count: 150, msEach: 200, flaky: "~2%" },
  e2e:         { count: 25,  msEach: 30000, flaky: "~10%" },
};

for (const [name, t] of Object.entries(tiers)) {
  const totalSec = (t.count * t.msEach) / 1000;
  console.log(name.padEnd(12), t.count, "tests ≈", Math.round(totalSec) + "s", "| flaky:", t.flaky);
}`,
          output: [
            "unit         800 tests ≈ 2s | flaky: ~0%",
            "integration  150 tests ≈ 30s | flaky: ~2%",
            "e2e          25 tests ≈ 750s | flaky: ~10%",
          ],
        },
        question(
          "q-ratio",
          "ratio",
          "Why does the pyramid put MORE tests at the bottom?",
          {
            cheap: "Lower tiers are faster, cheaper, more precise, and less flaky — you can afford more of them",
            easy: "Unit tests are easier to write",
            required: "It's a strict industry rule",
          },
          "cheap",
          "Cost and flakiness increase up the pyramid — the shape reflects economics, not arbitrary preference.",
          { difficulty: 2 },
        ),
        realCase(
          "ratio-case",
          "The inverted pyramid that broke CI",
          "A team wrote 40 E2E tests and ~10 unit tests. Every UI tweak broke 15 E2E tests; CI took 20 minutes; developers stopped pushing because 'tests take forever'.",
          "Slow, flaky CI; bugs in pure logic shipped because nothing cheap covered them.",
          "Inverted pyramid — expensive tests dominated, cheap coverage was absent.",
          "Rebalanced: kept ~15 critical E2E journeys, added unit tests for all business logic, integration tests for API endpoints — CI back to ~3 minutes.",
        ),
      ],
    },
    {
      id: "mapping",
      title: "What goes at each level",
      simpler:
        "Route each test to the cheapest tier that can catch the bug: pure math → unit; API+DB wiring → integration; 'can a user actually complete the flow' → E2E.",
      blocks: [
        text(
          "mapping-1",
          `Decision guide for a MERN app:

| Test target | Tier | Tool | Example |
| --- | --- | --- | --- |
| Pure functions, utils, validators | Unit | Jest | \`validateEmail()\`, \`calculateTotal()\` |
| Reducers, state logic | Unit | Jest | Cart reducer add/remove |
| React component render + interaction | Unit-ish | Jest + RTL | Button click → callback fired |
| Express endpoint + DB | Integration | Supertest + memory-server | POST /api/posts → 201 + doc in DB |
| Auth middleware + route | Integration | Supertest | 401 without token, 200 with |
| Full user journey | E2E | Playwright | Sign up → create post → publish |
| Critical payment/checkout | E2E | Playwright | Complete purchase flow |

The rule: **test at the lowest tier that can catch the bug class.** A pricing calculation bug is caught by a unit test in 2ms — no need for E2E. A 'route not mounted' bug needs integration. A 'button doesn't work in real browser' bug needs E2E.`,
        ),
        question(
          "q-map",
          "what-goes-where",
          "A bug where POST /api/posts returns 500 due to a DB schema mismatch — which tier catches it?",
          {
            int: "Integration — endpoint + real DB together (unit mocks wouldn't see the schema)",
            unit: "Unit — mock the DB",
            e2e: "E2E — through the browser",
          },
          "int",
          "Schema/DB wiring bugs need the real DB — unit tests with mocks can't see them; integration (Supertest + memory-server) catches them cheaply.",
          { difficulty: 2 },
        ),
        question(
          "q-journey",
          "what-goes-where",
          "Which deserves an E2E test?",
          {
            journey: "'User signs up, verifies email, creates first post' — a critical multi-step journey",
            calc: "calculateTax edge cases",
            render: "Button renders with correct label",
          },
          "journey",
          "E2E is for critical user journeys — multi-step flows where integration of everything matters. Details belong at lower tiers.",
        ),
      ],
    },
    {
      id: "anti",
      title: "Anti-patterns",
      simpler:
        "The pyramid collapses when you test the wrong things at the wrong level: E2E for details, unit tests for integration, or 'coverage' without critical-path thinking.",
      blocks: [
        text(
          "anti-1",
          `Pyramid violations to avoid:

1. **Ice cream cone** — mostly E2E/manual, few unit tests. Slow, flaky, expensive. (The team's 40-E2E disaster.)
2. **Hourglass** — lots of unit + E2E, no integration. Unit tests pass, E2E fails mysteriously because the middle (API wiring) is untested.
3. **Testing implementation via E2E** — asserting CSS classes or DOM structure in E2E tests breaks on every redesign. E2E asserts outcomes (URL changed, success message), not internals.
4. **No E2E at all** — unit+integration green but 'the whole thing doesn't work' bugs reach users. Keep a thin E2E layer for critical journeys.
5. **Mock-heavy 'unit' tests that are really integration** — if your unit test needs a DB and HTTP, it's not a unit test; move it down or up the pyramid appropriately.

The pyramid isn't about test COUNT — it's about putting each test at the cheapest tier that catches its bug class.`,
        ),
        question(
          "q-hourglass",
          "inversion",
          "Unit tests pass, E2E fails mysteriously, no integration tests exist. What's missing?",
          {
            middle: "Integration tests — the API+DB wiring layer between unit and E2E",
            moreunit: "More unit tests",
            moree2e: "More E2E tests",
          },
          "middle",
          "The hourglass shape — strong bottom and top, hollow middle — misses wiring bugs that only integration tests catch cheaply.",
          { difficulty: 3 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Unit tests for all pure logic — calculations, validators, reducers, utilities",
      "Integration tests (Supertest + memory DB) for every endpoint's wiring",
      "E2E only for critical multi-step user journeys",
      "Test at the lowest tier that catches the bug class",
    ],
    avoid: [
      "E2E-testing every detail — slow, flaky, expensive",
      "Skipping integration tests — wiring bugs slip through",
      "Zero E2E — 'the whole thing doesn't work' bugs reach users",
      "Asserting implementation details (CSS, DOM structure) in E2E",
    ],
  },

  explain: {
    prompt: "What is the testing pyramid and how should you distribute tests across its tiers?",
    modelAnswer:
      "The testing pyramid has three tiers for a MERN app: unit tests (pure logic — functions, validators, reducers — fast, cheap, precise failures), integration tests (endpoint + real DB via Supertest + mongodb-memory-server, or component + mocked API — catches wiring bugs), and E2E tests (Playwright/Cypress driving a real browser through critical user journeys — slow, flaky, expensive). The distribution skews heavily toward the bottom (~70% unit, ~20% integration, ~10% E2E) because lower tiers are faster, cheaper, more precise, and less flaky — you can afford thousands of unit tests but only a handful of E2E ones. Route each test to the lowest tier that catches its bug class: pricing math → unit, route mounting/schema → integration, 'user can complete signup→post' → E2E. Anti-patterns: the inverted pyramid (mostly E2E = slow flaky CI), the hourglass (no integration = mysterious E2E failures), and asserting implementation details in E2E instead of outcomes.",
  },

  reviewQuestions: [
    reviewQuestion("r-tiers", "three-layers", "The three pyramid tiers are…", { tiers: "Unit / Integration / E2E", two: "Frontend / Backend", four: "Unit / Component / API / E2E" }, "tiers", "Bottom=unit (pure logic), middle=integration (API+DB), top=E2E (browser)."),
    reviewQuestion("r-ratio", "ratio", "Why more tests at the bottom?", { cheap: "Lower tiers are faster/cheaper/precise/less flaky", easy: "They're easier", rule: "Strict rule" }, "cheap", "Cost and flakiness increase up the pyramid."),
    reviewQuestion("r-map", "what-goes-where", "POST /api/posts → 500 from DB schema — which tier?", { int: "Integration (real DB needed)", unit: "Unit (mock DB)", e2e: "E2E" }, "int", "Schema wiring needs real DB — integration catches it cheaply."),
    reviewQuestion("r-e2e", "e2e-expensive", "E2E tests are reserved for…", { journey: "Critical multi-step user journeys", all: "Every detail", none: "Nothing" }, "journey", "E2E is expensive — critical paths only."),
    reviewQuestion("r-invert", "inversion", "Mostly-E2E suite causes…", { slow: "Slow flaky CI + poor failure diagnostics", fast: "Fast reliable tests", none: "Nothing" }, "slow", "Inverted pyramid = expensive tests dominate."),
  ],

  summary: [
    "Three tiers: unit (pure logic) / integration (API+DB) / E2E (browser journey)",
    "Skew heavy at the bottom — cheaper, faster, more precise, less flaky",
    "Route each test to the lowest tier that catches its bug class",
    "Unit for logic, integration for wiring, E2E for critical journeys only",
    "Anti-patterns: inverted pyramid, hourglass (no integration), E2E for details",
  ],

  sources: [
    { label: "Martin Fowler — Test Pyramid", url: "https://martinfowler.com/articles/practical-test-pyramid.html" },
    { label: "Google Testing Blog — Just Say No to More End-to-End Tests", url: "https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html" },
    { label: "Playwright — Docs", url: "https://playwright.dev/docs/intro" },
  ],
};
