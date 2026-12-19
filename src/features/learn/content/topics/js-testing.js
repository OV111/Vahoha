import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, runnable, source, outputOrCaption, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable,
  ...(Array.isArray(outputOrCaption) ? { output: outputOrCaption } : { caption: outputOrCaption }),
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "js-testing",
  title: "Testing JavaScript: pyramid, doubles, runners, debugging",
  mystery:
    "Your suite is green, the deploy is live, and users report the checkout button does nothing. Every test passed — so what did they actually prove?",
  minutes: 30,
  lang: "js",
  requires: ["js-promises"],

  shortAnswer:
    "Tests come in layers — fast unit tests for logic, integration tests for wiring, a few E2E tests for real flows — and each layer trades speed for realism. Test doubles (stubs, mocks, spies, fakes) isolate the unit under test. Vitest, Jest and node:test share the same describe/it/expect shape; Chrome DevTools and VS Code are where you debug what the tests can't see.",

  ideas: [
    { id: "pyramid", text: "Many cheap unit tests, fewer integration tests, few slow E2E tests" },
    { id: "doubles", text: "Stubs, mocks, spies and fakes replace collaborators so tests stay isolated and fast" },
    { id: "runner-shape", text: "describe/it/expect is the shared anatomy of Vitest, Jest and node:test" },
    { id: "vitest-vs-jest", text: "Vitest runs on native ESM with Vite's transforms; Jest predates ESM and uses its own pipeline" },
    { id: "node-test", text: "node:test runs tests with zero dependencies — the built-in runner for plain Node code" },
    { id: "debugging", text: "Breakpoints, conditional breakpoints and launch configs beat console.log for real bugs" },
  ],

  misconceptions: [
    {
      id: "e2e-everything",
      belief: "If we test everything end-to-end, we don't need unit tests",
      correction: "E2E tests are slow, flaky and expensive to write. The pyramid exists because each layer catches different bugs at different cost.",
    },
    {
      id: "mock-everything",
      belief: "Mock everything external and the tests are reliable",
      correction: "Over-mocking tests your mocks, not your code — a wrong mock signature passes while production breaks. Mock at boundaries, not everywhere.",
    },
    {
      id: "green-means-correct",
      belief: "A green suite proves the feature works",
      correction: "Tests prove what they assert. Green means 'the asserted behaviors held under the conditions the tests created' — gaps in coverage stay invisible.",
    },
    {
      id: "console-debug",
      belief: "console.log debugging is just as good as a debugger",
      correction: "Logs show values, not state-over-time. Breakpoints let you inspect the live scope, step, and rewind — different tool for a different job.",
    },
  ],

  sections: [
    {
      id: "pyramid",
      title: "The test pyramid: where each layer earns its keep",
      simpler:
        "Like a kitchen: you taste the sauce a hundred times (unit), check the plated dish a dozen times (integration), and only occasionally serve a full dinner to a critic (E2E).",
      blocks: [
        text(
          "pyramid-1",
          `**Unit tests** call one function with controlled inputs and assert the output — milliseconds each, thousands of them. They catch logic bugs precisely.

**Integration tests** wire real pieces together — a route plus its service plus a test database — and assert behavior across the seam. They catch 'works alone, breaks together' bugs.

**E2E tests** drive a real browser through real flows (Playwright, Cypress). They catch what only exists in the assembled product — layout, auth redirects, third-party scripts — but they're slow and flaky, so you keep them few and focused on critical paths.`,
        ),
        compare(
          "pyramid-compare",
          `// 400 E2E tests, each ~5s = ~30 min per run
// flaky: animation timing, network hiccups
// failures hard to reproduce`,
          `// 4000 unit tests (~30s total) + 200 integration
// + 30 E2E on critical paths only`,
          "Speed and signal compound: cheap tests run on every commit; expensive tests run on releases.",
        ),
        question(
          "pyramid-q",
          "pyramid",
          "A bug where the cart total is wrong only when a coupon AND a gift card combine — which layer catches it fastest?",
          {
            unit: "A unit test on the pricing function with both inputs",
            e2e: "An E2E checkout test",
            manual: "Manual QA",
          },
          "unit",
          "The pricing function is pure logic — a unit test reproduces the exact input combination in milliseconds. E2E would take seconds and might not hit the combo.",
        ),
      ],
    },
    {
      id: "doubles",
      title: "Test doubles: stubs, mocks, spies, fakes",
      simpler:
        "A test double is a stunt double for your dependencies — it does the scene's job without the real actor's salary, schedule, or unpredictability.",
      blocks: [
        text(
          "doubles-1",
          `- **Stub** — returns canned data. 'fetchUser returns { name: "A" }'. Controls input.
- **Spy** — wraps the real function and records calls. 'was sendEmail called with this address?'
- **Mock** — a spy with programmed behavior. 'expect(mock).toHaveBeenCalledTimes(2)'.
- **Fake** — a working but simplified implementation. An in-memory DB instead of Postgres.

The rule: **double at the boundary** (network, clock, filesystem, payment API), not between your own functions — internal mocking tests the mock's wiring, not your logic.`,
        ),
        code(
          "doubles-code",
          "js",
          true,
          `// A spy by hand: wrap and record
function spy(fn) {
  const calls = [];
  const wrapped = (...args) => {
    calls.push(args);
    return fn(...args);
  };
  wrapped.calls = calls;
  return wrapped;
}

const send = spy((to) => "sent to " + to);
send("a@x.com");
send("b@x.com");
console.log("calls recorded:", send.calls.length);
console.log("first recipient:", send.calls[0][0]);`,
          ["calls recorded: 2", "first recipient: a@x.com"],
          "Runners give you vi.fn()/jest.fn() — same idea, built in",
        ),
        question(
          "doubles-q",
          "doubles",
          "You need to assert that checkout calls the payment API exactly once with the right payload. Which double?",
          {
            spy: "A spy/mock on the payment client recording its arguments",
            stub: "A stub returning a fixed response",
            fake: "A fake payment service running locally",
          },
          "spy",
          "You need call verification — that's what spies/mocks record. A stub only controls return values; a fake replaces the whole service.",
        ),
        realCase(
          "mock-mismatch",
          "Tests green, payments failing",
          "The payments team mocked the charge() signature from an old API version. The real API now takes an options object; tests still passed because the mock accepted anything.",
          "Production charges failed with 400s while CI stayed green for weeks.",
          "The mock drifted from the real contract — over-mocking verified the test's own assumptions, not the integration.",
          "Add a thin contract/integration test against a sandbox or recorded fixtures so mock and real signatures can't silently diverge.",
        ),
      ],
    },
    {
      id: "runners",
      title: "Vitest, Jest, and node:test: one anatomy, three engines",
      simpler:
        "All three runners speak the same language — describe groups tests, it runs one, expect asserts. They differ in plumbing: who transforms your code and how fast it starts.",
      blocks: [
        text(
          "runners-1",
          `The shared shape:

\`\`\`
describe("cart", () => {
  it("adds items", () => {
    expect(cart.total()).toBe(42);
  });
});
\`\`\`

- **Vitest** — Vite-powered, native ESM/TS out of the box, fast cold starts, Jest-compatible API (vi.* instead of jest.*). The modern default for Vite projects.
- **Jest** — the incumbent: huge ecosystem, jsdom environment, snapshot testing. Its own transform pipeline predates native ESM, so ESM config is clunkier.
- **node:test** — built into Node, zero deps: \`node --test\`. Perfect for backend scripts and packages that must stay dependency-light. \`node:test\` + \`node:assert\`.`,
        ),
        code(
          "runners-code",
          "js",
          true,
          `// The same test in each runner's dialect
// Vitest:        import { describe, it, expect, vi } from "vitest"
// Jest:          globals on by default; expect(...).toBe(...)
// node:test:     import { test } from "node:test"
//                import assert from "node:assert/strict"
//                test("adds", () => assert.equal(add(1, 2), 3));

const add = (a, b) => a + b;
const results = [];
const check = (name, pass) =>
  results.push(name + ": " + (pass ? "pass" : "FAIL"));

check("vitest-style", add(1, 2) === 3);
check("jest-style", add(2, 2) === 4);
check("node-style", add(0, 0) === 0);
console.log(results.join(" | "));`,
          ["vitest-style: pass | jest-style: pass | node-style: pass"],
          "Different syntax, same assertions — pick the runner your stack already uses",
        ),
        question(
          "runners-q",
          "runner-shape",
          "A zero-dependency Node CLI tool needs tests in CI with no npm install step. Best fit?",
          {
            nodetest: "node:test — built into Node, no packages needed",
            jest: "Jest — biggest ecosystem",
            vitest: "Vitest — fastest",
          },
          "nodetest",
          "node --test runs node:test files with zero dependencies — ideal for dependency-light tooling and backend code.",
        ),
        realCase(
          "jest-esm-pain",
          "The ESM config that ate a sprint",
          "A library moved to pure ESM. Jest needed babel transforms, vm modules flags, and a custom resolver before it could import the source.",
          "Test setup consumed days; every new contributor hit the same wall.",
          "Jest's pipeline predates native ESM and fights it. Vitest — built on Vite's ESM-native transforms — ran the same tests with near-zero config.",
          "Migrate the suite to Vitest (its Jest-compatible API keeps most tests unchanged) and delete the transform plumbing.",
        ),
      ],
    },
    {
      id: "debugging",
      title: "Debugging: DevTools and your editor beat console.log",
      simpler:
        "console.log is asking a witness what they remember. A debugger is freezing the scene and inspecting every object in it — you see state as it was, not as it's described.",
      blocks: [
        text(
          "debug-1",
          `**Chrome DevTools**: Sources panel → open your file → click a line number for a breakpoint. Execution pauses there; inspect locals, step over/into/out, and evaluate expressions in the console against live state. **Conditional breakpoints** (right-click the line number) fire only when an expression is true — 'pause only when userId === 42'. **Logpoints** print without pausing.

**VS Code**: the same engine, integrated. F5 with a launch.json — \`"type": "chrome"\` for frontend, \`"type": "node"\` for backend. \`debugger;\` statements work too. For Node, \`node --inspect\` opens the inspector DevTools can attach to.

**Async**: modern debuggers show async call stacks — await chains appear as if synchronous.`,
        ),
        code(
          "debug-code",
          "js",
          true,
          `// What a conditional breakpoint replaces
function processOrder(order) {
  // 10,000 orders flow through here per hour
  const total = order.items.reduce((s, i) => s + i.price, 0);
  if (total < 0) {
    // BUG: only fires on bad data — rare!
    console.log("negative total:", order.id);
  }
  return total;
}

// With a debugger: breakpoint on the if, condition 'total < 0'
// With logs: you still can't see order.items at that moment
console.log("orders processed OK");`,
          ["orders processed OK"],
          "The breakpoint fires only on the rare bad order — and shows live state",
        ),
        question(
          "debug-q",
          "debugging",
          "A value is wrong only for one user in production. What's the most effective first debugging move?",
          {
            cond: "A conditional breakpoint or logpoint filtered to that user's id",
            log: "Add console.log of every variable on every request",
            guess: "Read the code again carefully",
          },
          "cond",
          "Filtering by the failing condition captures the rare state with full context — blanket logging drowns the signal.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Deciding what to test at which layer",
      "Choosing or migrating a test runner",
      "Replacing console.log archaeology with real breakpoints",
    ],
    avoid: [
      "Test design for specific frameworks (React Testing Library has its own patterns)",
      "Coverage-percentage targets as a goal — coverage is a map, not a destination",
    ],
  },

  explain: {
    prompt: "Explain the test pyramid and why 'just write E2E tests' fails at scale.",
    modelAnswer:
      "E2E tests exercise the whole stack in a real browser — slow, flaky, and expensive to write and maintain. The pyramid puts many fast, precise unit tests at the base, fewer integration tests for seams, and a small set of E2E tests on critical user paths. You get fast feedback on logic and confidence on flows without paying E2E costs everywhere.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-pyramid",
      "pyramid",
      "Why keep E2E tests few?",
      {
        cost: "They're slow, flaky and expensive — reserve them for critical paths",
        useless: "They can't catch real bugs",
        dup: "They duplicate unit tests exactly",
      },
      "cost",
      "E2E is the most realistic and most expensive layer; the pyramid concentrates it where realism matters most.",
    ),
    reviewQuestion(
      "rq-double",
      "doubles",
      "What's the difference between a stub and a spy?",
      {
        control: "A stub controls return values; a spy records how the function was called",
        same: "They're the same thing",
        fake: "A spy is a full fake implementation",
      },
      "control",
      "Stubs answer 'what does it return'; spies answer 'was it called, with what'. Mocks combine both.",
    ),
    reviewQuestion(
      "rq-boundary",
      "doubles",
      "Where should you place test doubles?",
      {
        boundary: "At external boundaries — network, clock, filesystem, third-party APIs",
        internal: "Between your own functions",
        none: "Nowhere — never mock",
      },
      "boundary",
      "Double at I/O boundaries for isolation and speed; mocking internal functions just tests the mock's wiring.",
    ),
    reviewQuestion(
      "rq-vitest",
      "vitest-vs-jest",
      "What is Vitest's main architectural advantage over Jest?",
      {
        esm: "Native ESM and Vite's transform pipeline — fast starts, TS/JSX out of the box",
        speed: "It is written in a faster language",
        api: "It has a completely different API",
      },
      "esm",
      "Vitest reuses Vite's ESM-native transforms, avoiding Jest's separate pipeline that predates ESM.",
    ),
    reviewQuestion(
      "rq-node-test",
      "node-test",
      "When is node:test the right choice?",
      {
        zero: "Dependency-light Node code where zero install overhead matters",
        react: "React component testing",
        browser: "Browser E2E tests",
      },
      "zero",
      "node --test needs no packages — ideal for CLIs, backend modules, and minimal setups.",
    ),
    reviewQuestion(
      "rq-debug",
      "debugging",
      "A bug happens for one user in production. Best first move?",
      {
        cond: "Conditional breakpoint/logpoint filtered to that user's condition",
        log: "console.log everything everywhere",
        prod: "Edit production code directly",
      },
      "cond",
      "Filtering captures the rare failing state with live context — targeted, not noisy.",
    ),
  ],

  summary: [
    "Pyramid: many unit, fewer integration, few E2E — speed compounds with signal.",
    "Doubles (stub/spy/mock/fake) isolate tests; double at boundaries, not between your own functions.",
    "describe/it/expect is shared anatomy; Vitest = Vite-native ESM, Jest = incumbent ecosystem, node:test = zero-dep built-in.",
    "Green tests prove asserted behavior under test conditions — not that the feature works.",
    "Conditional breakpoints and VS Code launch configs beat console.log for state-over-time bugs.",
    "Over-mocking tests your mocks; keep one thin contract test against reality.",
  ],

  sources: [
    { label: "Vitest — Guide", url: "https://vitest.dev/guide/" },
    { label: "Jest — Getting Started", url: "https://jestjs.io/docs/getting-started" },
    { label: "Node.js — Test runner", url: "https://nodejs.org/api/test.html" },
    { label: "MDN — Test doubles concepts", url: "https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing/Types_of_testing" },
    { label: "Chrome DevTools — Debug JavaScript", url: "https://developer.chrome.com/docs/devtools/javascript/" },
    { label: "VS Code — Node.js debugging", url: "https://code.visualstudio.com/docs/nodejs/nodejs-debugging" },
    { label: "web.dev — Testing best practices", url: "https://web.dev/articles/testing-best-practices" },
  ],
};
