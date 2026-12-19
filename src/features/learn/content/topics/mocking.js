// Same shape as jest-basics.js (learn_topics). What to mock and what to
// leave real in unit tests.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "mocking",
  title: "What to mock — and what not to",
  mystery: "A 'unit test' took 8 seconds because it spun up an in-memory MongoDB, hit a real payment sandbox, and waited on a 3-second sleep — testing everything except the function it claimed to test.",
  minutes: 30,
  lang: "js",
  requires: ["jest-basics"],

  shortAnswer:
    "Mock at system boundaries: the network (HTTP APIs), the database, the clock, and third-party services. Don't mock your own logic — pure functions, your services' internal collaborators you control, or the code under test itself. The rule: mock what you don't own or can't control (I/O, time, randomness); test what you do own. Over-mocking tests the mock; under-mocking tests the world and gets flaky.",

  ideas: [
    { id: "boundary", text: "Mock at boundaries: network, database, clock, randomness, third-party APIs" },
    { id: "own-logic", text: "Don't mock your own pure functions or the module under test — test them for real" },
    { id: "jest-mock", text: "jest.mock replaces a module; jest.fn() replaces a function; jest.spyOn wraps a real method you still want to observe" },
    { id: "spy-vs-mock", text: "spyOn calls through by default (observe); mockImplementation replaces behavior — pick observe vs replace deliberately" },
    { id: "flaky", text: "Tests hitting real I/O are slow and flaky — the definition of a bad unit test" },
    { id: "assert-mock", text: "Assert on mock calls (toHaveBeenCalledWith) to verify interactions, not just return values" },
  ],

  misconceptions: [
    {
      id: "mock-everything",
      belief: "Mock everything external-looking to be safe",
      correction: "Mocking your own collaborators tests the wiring, not the behavior — you end up asserting mocks were called rather than that the output is right. Mock boundaries, test logic.",
    },
    {
      id: "spy-replaces",
      belief: "jest.spyOn replaces the function like jest.fn()",
      correction: "spyOn calls THROUGH to the real implementation by default — it's for observing. Add mockImplementation only when you want to replace behavior.",
    },
    {
      id: "mock-internal",
      belief: "If a function calls another function in the same file, mock the inner one",
      correction: "Same-module functions can't be mocked cleanly (they're bound at definition). Test the outer function's real behavior, or extract the collaborator to its own module first.",
    },
    {
      id: "assert-calls-only",
      belief: "Verifying 'mock was called with X' is enough — skip checking the result",
      correction: "Call assertions verify interactions; return-value assertions verify behavior. You usually need both — a function can call the right mock and still return garbage.",
    },
  ],

  sections: [
    {
      id: "boundaries",
      title: "The boundary rule",
      simpler:
        "You mock the vending machine's coin slot and the delivery truck — things outside your control. You don't mock your own recipe; you taste the soup.",
      blocks: [
        text(
          "boundaries-1",
          `Ask of every dependency: **do I own it, and can I control it?**

| Dependency | Mock? | Why |
| --- | --- | --- |
| HTTP API / fetch | Yes | Network is slow, flaky, external |
| Database | Yes (unit) / real (integration) | Unit tests shouldn't need a DB |
| Date.now / Math.random | Yes | Non-deterministic — tests must be reproducible |
| Third-party SDK (Stripe, SendGrid) | Yes | External service, costs money |
| Your pure functions | No | They're the thing you're testing |
| Your service's logic | No | Mocking it tests nothing |

\`\`\`js
// MOCK the boundary — the API call
jest.mock("./api", () => ({ fetchUser: jest.fn() }));

// TEST the logic — your function
import { getUserDisplayName } from "./user";

it("formats the display name", async () => {
  fetchUser.mockResolvedValue({ first: "Ana", last: "Silva" });
  expect(await getUserDisplayName(1)).toBe("Ana Silva");
});
\`\`\``,
        ),
        question(
          "q-boundary",
          "boundary",
          "Which should be mocked in a unit test of processOrder()?",
          {
            api: "The payment API call",
            calc: "Your own calculateTax() pure function",
            both: "Both — mock everything",
            none: "Nothing — call the real API",
          },
          "api",
          "Payment API is an external boundary — mock it. calculateTax is your logic — test it for real.",
        ),
        question(
          "q-db",
          "boundary",
          "Unit-testing a service that queries MongoDB — the right approach?",
          {
            mock: "Mock the db/collection layer — unit tests shouldn't touch a real DB",
            real: "Use a real MongoDB for speed",
            skip: "Skip DB-touching tests entirely",
          },
          "mock",
          "Unit tests mock the DB boundary; integration tests (separate suite) use mongodb-memory-server or a real test DB.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "tools",
      title: "jest.mock, jest.fn, jest.spyOn",
      simpler:
        "jest.mock swaps the whole module for a fake; jest.fn is a blank function that records calls; jest.spyOn is a microphone on the real function — it still works, you just hear what it did.",
      blocks: [
        text(
          "tools-1",
          `Three tools, three jobs:

\`\`\`js
// jest.mock — replace an entire MODULE (hoisted to top of file!)
jest.mock("./emailService"); // auto-mock: all exports become jest.fn()

// jest.fn — a standalone spy you control
const sendEmail = jest.fn().mockResolvedValue({ ok: true });

// jest.spyOn — wrap an EXISTING method, call through by default
const spy = jest.spyOn(console, "log").mockImplementation(() => {});
// spy still 'works' — mockImplementation replaces; without it, calls through
\`\`\`

Key behaviors:

- \`jest.mock\` calls are **hoisted** above imports — the module is fake before your code loads it.
- \`spyOn\` without \`mockImplementation\` **calls the real method** — use it to observe, not replace.
- \`mockResolvedValue\` / \`mockReturnValue\` / \`mockRejectedValue\` set return behavior.
- \`mockClear()\` resets call history; \`mockReset()\` also removes implementations; \`restoreAllMocks()\` un-spies.`,
        ),
        {
          id: "tools-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "spyOn observes; mockImplementation replaces",
          source: `const obj = { greet: (name) => "hi " + name };

// spy WITHOUT mockImplementation calls through
const calls = [];
const orig = obj.greet;
obj.greet = (...args) => { calls.push(args); return orig(...args); };
console.log(obj.greet("Ana"), "| calls:", calls.length);

// now REPLACE behavior
obj.greet = () => "mocked!";
console.log(obj.greet("Ana"), "| calls still:", calls.length);`,
          output: ['"hi Ana" | calls: 1', '"mocked!" | calls still: 1'],
        },
        question(
          "q-spy",
          "spy-vs-mock",
          "jest.spyOn(obj, 'method') with no mockImplementation does what?",
          {
            through: "Calls the real method while recording calls — observe, don't replace",
            replace: "Replaces the method with a no-op",
            fail: "Throws an error",
          },
          "through",
          "spyOn wraps and calls through by default. mockImplementation is what replaces behavior.",
          { difficulty: 2 },
        ),
        question(
          "q-hoist",
          "jest-mock",
          "Why does jest.mock('./api') work even though it's written after imports?",
          {
            hoist: "Jest hoists jest.mock calls above imports at transform time",
            order: "Imports don't matter for mocks",
            lazy: "jest.mock is lazy-evaluated",
          },
          "hoist",
          "babel-plugin-jest-hoist moves jest.mock to the top — the module is mocked before any import resolves it.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "assert",
      title: "Asserting on mocks and interactions",
      simpler:
        "Asserting on a mock is checking the security footage — did the right person show up at the right time? Return values tell you WHAT happened; call assertions tell you HOW.",
      blocks: [
        text(
          "assert-1",
          `Two assertion styles for mocked code:

\`\`\`js
it("emails the receipt after payment", async () => {
  await processPayment(order);

  // interaction assertion — did it call the boundary correctly?
  expect(sendEmail).toHaveBeenCalledWith(
    order.email,
    expect.stringContaining("receipt"),
  );
  expect(sendEmail).toHaveBeenCalledTimes(1);

  // behavior assertion — is the result right?
  expect(order.status).toBe("paid");
});
\`\`\`

Matchers for mocks: \`toHaveBeenCalled\`, \`toHaveBeenCalledTimes(n)\`, \`toHaveBeenCalledWith(...args)\`, \`toHaveBeenLastCalledWith\`, \`toHaveBeenNthCalledWith\`, \`toHaveReturnedWith\`.

Use interaction assertions when the SIDE EFFECT is the point (email sent, API called, DB written) — a function can return the right value while never doing its job.`,
        ),
        question(
          "q-interaction",
          "assert-mock",
          "A function should send a confirmation email. What's the meaningful assertion?",
          {
            called: "expect(sendEmail).toHaveBeenCalledWith(user.email, ...)",
            return: "expect(result).toBeDefined()",
            mock: "expect(sendEmail).toBeDefined()",
          },
          "called",
          "The side effect IS the behavior — assert the mock was called with the right args, not just that something returned.",
        ),
        realCase(
          "assert-case",
          "The test that verified nothing",
          "A 'checkout' test asserted only expect(result).toBeTruthy() while every dependency was mocked. It passed for months — including after someone deleted the payment call entirely.",
          "A refactor removed the Stripe charge; tests stayed green; the bug reached staging.",
          "Assertions checked the return value but never that charge() was invoked — the test verified the mock setup, not the behavior.",
          "Added toHaveBeenCalledWith assertions on the payment mock; the same refactor now fails loudly.",
        ),
      ],
    },
    {
      id: "anti",
      title: "Mock anti-patterns",
      simpler:
        "The three smells: mocking so much you're testing the mock, asserting implementation details that break on refactors, and mocks so clever they hide the bug they were meant to catch.",
      blocks: [
        text(
          "anti-1",
          `Red flags in a mocked test:

1. **Mock the world** — every dependency mocked, test asserts mocks were called. You're testing Jest, not your code.
2. **Assert internals** — \`expect(service._cache.size).toBe(3)\` breaks on any refactor that renames internals. Assert outputs and interactions.
3. **Mock returns unrealistic data** — mock returns \`{ user: { posts: 'not-an-array' } }\`; the real bug only appears with real shapes. Mirror real response shapes.
4. **No reset between tests** — \`mock.calls\` accumulates; test 3 sees test 1's calls. \`jest.clearAllMocks()\` in \`beforeEach\`.
5. **Mocking to avoid thinking** — if mocking feels hard, the function's boundaries are wrong; extract the I/O, keep the logic pure.`,
        ),
        question(
          "q-reset",
          "flaky",
          "mock.calls from test 1 appear in test 2's assertions. Fix?",
          {
            clear: "jest.clearAllMocks() in beforeEach",
            new: "Create new mocks per test",
            ignore: "It doesn't matter",
          },
          "clear",
          "Mock call history persists across tests in a file — clear it per test or assertions leak.",
        ),
        question(
          "q-internals",
          "own-logic",
          "expect(service._privateCache).toHaveLength(3) is a bad assertion because…",
          {
            refactor: "It couples the test to internals — any refactor breaks it without changing behavior",
            slow: "It's slow",
            private: "Private fields can't be tested",
          },
          "refactor",
          "Tests should assert observable behavior (outputs, interactions) — internals are free to change.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Mocking network calls, database access, clocks, randomness, third-party SDKs",
      "jest.spyOn to observe real calls; mockImplementation to replace",
      "Interaction assertions (toHaveBeenCalledWith) for side-effect verification",
      "jest.clearAllMocks() in beforeEach",
    ],
    avoid: [
      "Mocking your own pure functions or the module under test",
      "Asserting private internals instead of behavior",
      "Mocking so heavily the test only verifies the mocks",
      "Letting mock call history leak between tests",
    ],
  },

  explain: {
    prompt: "What should you mock in unit tests, and what should you leave real?",
    modelAnswer:
      "Mock at system boundaries — things you don't own or can't control: HTTP APIs, the database, the clock, randomness, and third-party SDKs. Leave your own logic real: pure functions, service internals, and the code under test itself — mocking those tests the wiring, not the behavior. Tool choice matters: jest.mock replaces a whole module (hoisted above imports), jest.fn creates a controllable spy, and jest.spyOn wraps a real method that calls through by default — use mockImplementation only when you want to replace, not observe. Assert both return values AND interactions: toHaveBeenCalledWith verifies the side effect happened correctly, which catches deletions that return-value checks miss. Anti-patterns: mocking the world so you test Jest, asserting private internals that break on refactor, unrealistic mock shapes, and unreset mock call history — clear mocks in beforeEach.",
  },

  reviewQuestions: [
    reviewQuestion("r-boundary", "boundary", "What do you mock?", { ext: "External boundaries: network, DB, clock, third parties", all: "Everything", none: "Nothing" }, "ext", "Mock what you don't own/control; test your own logic."),
    reviewQuestion("r-spy", "spy-vs-mock", "jest.spyOn default behavior?", { through: "Calls through while recording", replace: "Replaces with no-op", fail: "Throws" }, "through", "spyOn observes; mockImplementation replaces."),
    reviewQuestion("r-interact", "assert-mock", "Verifying an email was sent needs…", { called: "toHaveBeenCalledWith on the email mock", return: "Check return value only", none: "Nothing" }, "called", "Side effects need interaction assertions."),
    reviewQuestion("r-reset", "flaky", "Mock calls leak between tests — fix?", { clear: "clearAllMocks in beforeEach", new: "New file per test", ignore: "Ignore it" }, "clear", "Call history persists; reset per test."),
    reviewQuestion("r-internal", "own-logic", "Bad assertion example?", { priv: "Checking service._cache internals", out: "Checking the return value", call: "Checking mock calls" }, "priv", "Assert observable behavior, not internals."),
  ],

  summary: [
    "Mock boundaries (network, DB, clock, third parties); test your own logic for real",
    "jest.mock = whole module, jest.fn = spy, spyOn = observe-and-call-through",
    "spyOn calls through by default; mockImplementation replaces",
    "Assert interactions (toHaveBeenCalledWith) for side effects, not just returns",
    "Clear mocks in beforeEach; never assert private internals",
  ],

  sources: [
    { label: "Jest — Mock Functions", url: "https://jestjs.io/docs/mock-functions" },
    { label: "Jest — Manual Mocks", url: "https://jestjs.io/docs/manual-mocks" },
    { label: "Testing Library — Guiding Principles", url: "https://testing-library.com/docs/guiding-principles/" },
  ],
};
