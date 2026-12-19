// Same shape as react-fetching.js (learn_topics). React Testing Library:
// query priority and async patterns for component tests.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-testing",
  title: "React Testing Library: queries and async",
  mystery: "A test passed for weeks while the button was literally invisible — it used getByTestId, which finds elements regardless of whether a user could ever see or click them.",
  minutes: 35,
  lang: "jsx",
  requires: ["jest-basics", "react-rendering"],

  shortAnswer:
    "React Testing Library tests what users see and do: render the component, query the DOM the way a user would (getByRole first, text, label — test IDs last), fire events with userEvent, and assert on visible output. Async UI needs findBy*/waitFor because queries resolve after render; getBy* throws if absent, queryBy* returns null, findBy* waits. Never assert on implementation details (state, props, component internals) — assert on what renders.",

  ideas: [
    { id: "user-centric", text: "Test like a user: query by role/text/label — what a sighted user perceives, not component internals" },
    { id: "query-priority", text: "getByRole > getByLabelText > getByText > getByTestId — test IDs are the last resort" },
    { id: "three-queries", text: "getBy* throws when absent, queryBy* returns null, findBy* waits — pick by whether absence is expected and whether it's async" },
    { id: "async-find", text: "Data that loads after render needs findBy* or waitFor — getBy* runs before the data arrives" },
    { id: "user-event", text: "userEvent simulates real interaction (click, type) better than fireEvent — it awaits and triggers all handlers" },
    { id: "no-internals", text: "Never assert on state/props/enzyme internals — assert on rendered output and behavior" },
  ],

  misconceptions: [
    {
      id: "testid-first",
      belief: "data-testid is the most reliable query — use it everywhere",
      correction: "Test IDs bypass accessibility entirely — a button can have a testid while being unlabeled and invisible to screen readers. getByRole catches real a11y bugs; testids only as last resort.",
    },
    {
      id: "getby-async",
      belief: "getByText works for data that loads asynchronously",
      correction: "getBy* runs synchronously at call time — before the fetch resolves the element doesn't exist and it throws. Use findBy* (waits) or waitFor.",
    },
    {
      id: "fireevent",
      belief: "fireEvent.click is equivalent to userEvent.click",
      correction: "fireEvent dispatches one raw DOM event; userEvent simulates the full interaction (pointer, focus, all handlers) and is awaitable. userEvent matches real user behavior.",
    },
    {
      id: "state-assert",
      belief: "Asserting on component state or props is a valid test",
      correction: "State/props are implementation details — refactor freely and tests break for no behavioral reason. Assert what renders and what happens on interaction.",
    },
  ],

  sections: [
    {
      id: "queries",
      title: "Query priority: role first, test ID last",
      simpler:
        "Query like a user, not a developer: 'find the button called Submit' works even if you rename the component — 'find element with data-testid=x' breaks on every refactor and proves nothing about usability.",
      blocks: [
        text(
          "queries-1",
          `RTL's query priority (from the docs):

| Priority | Query | Finds |
| --- | --- | --- |
| 1 | \`getByRole\` | Buttons, links, inputs by ARIA role + accessible name |
| 2 | \`getByLabelText\` | Form fields by their <label> |
| 3 | \`getByText\` | Visible text content |
| 4 | \`getByDisplayValue\` | Inputs by current value |
| 5 | \`getByAltText\` | Images by alt |
| 6 | \`getByTestId\` | data-testid — LAST RESORT |

\`\`\`jsx
// GOOD — queries what a user perceives
screen.getByRole("button", { name: /submit/i });
screen.getByLabelText("Email");
screen.getByText("Welcome back");

// BAD — implementation detail, breaks on refactor, proves nothing
screen.getByTestId("submit-btn-3");
\`\`\`

Why role-first matters: it forces your UI to be accessible — if \`getByRole('button', {name:'Submit'})\` can't find it, a screen reader can't either. That's a feature, not a limitation.`,
        ),
        {
          id: "queries-code",
          type: "code",
          lang: "jsx",
          runnable: false,
          caption: "Same element, three query styles",
          source: `// Component under test
<button data-testid="save">Save changes</button>

// Queries that work — user-centric
screen.getByRole("button", { name: "Save changes" });
screen.getByText("Save changes");

// Query that 'works' but tests nothing
screen.getByTestId("save"); // finds it even if unlabeled/invisible`,
        },
        question(
          "q-priority",
          "query-priority",
          "First choice for finding a submit button?",
          {
            role: "getByRole('button', { name: /submit/i })",
            testid: "getByTestId('submit-btn')",
            text: "getByText('Submit')",
          },
          "role",
          "Role + accessible name is the highest-fidelity user query — it also verifies a11y.",
        ),
        {
          id: "queries-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Query families on absence, simulated",
          source: `// What each family does when the element is missing
function getBy(el) { if (!el) throw new Error("Unable to find element"); return el; }
function queryBy(el) { return el || null; }
function findBy(el) { return el ? Promise.resolve(el) : Promise.reject(new Error("timeout")); }

const missing = null;
const present = { text: "Save" };

try { getBy(missing); } catch (e) { console.log("getBy:", e.message); }
console.log("queryBy:", queryBy(missing));
findBy(present).then((el) => console.log("findBy:", el.text));`,
          output: [
            'getBy: Unable to find element',
            "queryBy: null",
            "findBy: Save",
          ],
        },
        question(
          "q-testid",
          "query-priority",
          "When IS getByTestId acceptable?",
          {
            last: "Last resort — canvas elements, complex widgets with no semantic role, or third-party components you can't label",
            always: "Always — it's the most stable",
            never: "Never use it",
          },
          "last",
          "It's the escape hatch for elements with no accessible query — not the default.",
        ),
      ],
    },
    {
      id: "three",
      title: "getBy vs queryBy vs findBy",
      simpler:
        "getBy shouts if it's not there, queryBy whispers 'not found' quietly, findBy waits patiently for it to appear.",
      blocks: [
        text(
          "three-1",
          `Three query families, three behaviors on absence:

| Query | Found | Absent | Async |
| --- | --- | --- | --- |
| \`getBy*\` | Returns element | **Throws** | No — sync only |
| \`queryBy*\` | Returns element | Returns **null** | No — sync only |
| \`findBy*\` | Returns element | Throws after timeout | **Yes — waits** |

\`\`\`jsx
// Element SHOULD exist — getBy (throws = test fails, good)
expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();

// Element should NOT exist — queryBy (null check)
expect(screen.queryByText("Error")).not.toBeInTheDocument();

// Element appears after fetch — findBy (waits for it)
const row = await screen.findByText("Post title");
\`\`\`

The rule: \`getBy\` for 'must be there', \`queryBy\` for 'must NOT be there', \`findBy\` for 'will be there soon'. Mixing them up is the #1 source of confusing RTL failures.`,
        ),
        question(
          "q-absent",
          "three-queries",
          "You need to assert an error message does NOT appear. Which query?",
          {
            query: "queryByText — returns null, assert .not.toBeInTheDocument()",
            get: "getByText inside expect().not",
            find: "findByText and catch",
          },
          "query",
          "queryBy returns null on absence — perfect for negative assertions. getBy would throw instead of returning null.",
        ),
        question(
          "q-async",
          "async-find",
          "A component fetches posts on mount. To assert a post title appears, use…",
          {
            find: "await screen.findByText('Title') — waits for the async render",
            get: "screen.getByText('Title') — it's there already",
            wait: "setTimeout then getByText",
          },
          "find",
          "getBy runs synchronously before the fetch resolves — it throws. findBy waits for the element to appear.",
          { difficulty: 2 },
        ),
        {
          id: "async-run",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "waitFor polls until the condition holds",
          source: `// waitFor in miniature: retry the check until it passes
async function waitFor(fn, { timeout = 1000, interval = 50 } = {}) {
  const start = Date.now();
  for (;;) {
    try { return fn(); } catch (e) {
      if (Date.now() - start > timeout) throw e;
      await new Promise((r) => setTimeout(r, interval));
    }
  }
}

let loaded = false;
setTimeout(() => { loaded = true; }, 80); // "fetch" resolves at 80ms

const result = await waitFor(() => {
  if (!loaded) throw new Error("not yet");
  return "data arrived";
});
console.log(result);`,
          output: ["data arrived"],
        },
      ],
    },
    {
      id: "async",
      title: "Async UI: waitFor and findBy",
      simpler:
        "Async UI is a cake still baking — you can't frost it (assert) until it's done. findBy/waitFor are the timer that tells you when.",
      blocks: [
        text(
          "async-1",
          `When data loads after render, assertions must wait:

\`\`\`jsx
it("shows posts after loading", async () => {
  render(<PostList />);

  // findBy waits up to 1s (default) for the element
  expect(await screen.findByText("My Post")).toBeInTheDocument();

  // or waitFor for non-element conditions
  await waitFor(() => {
    expect(screen.getByText("3 posts")).toBeInTheDocument();
  });
});
\`\`\`

\`waitFor\` retries the callback until it passes or times out — use it for 'eventually this text/state appears'. \`findBy*\` is sugar for \`waitFor(() => getBy*)\`.

Anti-pattern: \`await new Promise(r => setTimeout(r, 500))\` — fixed sleeps are slow AND flaky (CI machines vary). waitFor polls intelligently and fails fast with a useful diff.

For loading-then-content transitions, assert the sequence: \`getByText('Loading...')\` exists first, then \`findByText('Done')\` replaces it.`,
        ),
        {
          id: "async-code",
          type: "code",
          lang: "jsx",
          runnable: false,
          caption: "The loading → loaded transition",
          source: `render(<PostList />);

// 1. loading state is there NOW
expect(screen.getByText(/loading/i)).toBeInTheDocument();

// 2. content arrives — wait for it
expect(await screen.findByText("My Post")).toBeInTheDocument();

// 3. loading is GONE
expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();`,
        },
        question(
          "q-waitfor",
          "async-find",
          "Why not use setTimeout(500) before asserting async UI?",
          {
            flaky: "Fixed sleeps are slow and flaky — CI timing varies; waitFor polls until the condition holds",
            style: "It's just style preference",
            fast: "setTimeout is faster",
          },
          "flaky",
          "waitFor retries intelligently with a real timeout; setTimeout guesses and either wastes time or races.",
        ),
        realCase(
          "async-case",
          "The test that only failed on CI",
          "A component test used getByText for API-loaded data. It passed locally (fast API mock) but failed in CI where the mock resolved slower — getBy ran before data arrived.",
          "Green locally, red in CI — the classic async race.",
          "Synchronous getBy* on asynchronous UI — timing-dependent test.",
          "Switched to findBy*/waitFor — the test now waits for the actual condition instead of racing it.",
        ),
      ],
    },
    {
      id: "events",
      title: "userEvent and behavioral assertions",
      simpler:
        "userEvent is a real finger on the screen — it hovers, focuses, clicks through the whole interaction. fireEvent is poking the DOM directly and hoping handlers notice.",
      blocks: [
        text(
          "events-1",
          `Simulate interaction the way users do:

\`\`\`jsx
import userEvent from "@testing-library/user-event";

it("submits the form", async () => {
  const user = userEvent.setup();
  render(<LoginForm />);

  await user.type(screen.getByLabelText("Email"), "ana@test.com");
  await user.type(screen.getByLabelText("Password"), "secret123");
  await user.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByText("Welcome")).toBeInTheDocument();
});
\`\`\`

userEvent vs fireEvent:

- \`user.type\` fires keydown/keypress/input/keyup per character — forms with onChange validation work correctly.
- \`user.click\` fires pointerdown/mousedown/focus/click — disabled states and focus management behave realistically.
- \`fireEvent.click\` dispatches ONE synthetic click — skips focus, skips per-key events.

Assert on OUTCOMES: text that appears, navigation that happens, API calls made — not on state variables or component internals.`,
        ),
        question(
          "q-userevent",
          "user-event",
          "user.type(input, 'abc') vs fireEvent.change(input, {target:{value:'abc'}}) — key difference?",
          {
            perkey: "user.type fires per-key events (keydown/input/keyup) like real typing; fireEvent.change fires one change",
            speed: "user.type is faster",
            await: "fireEvent can't be awaited",
          },
          "perkey",
          "Real typing generates a sequence of events — components relying on per-key behavior (masks, validation) need userEvent.",
          { difficulty: 2 },
        ),
        question(
          "q-assert",
          "no-internals",
          "Which assertion is correct for 'form submits successfully'?",
          {
            outcome: "expect(await screen.findByText('Success')).toBeInTheDocument()",
            state: "expect(component.state.isSubmitted).toBe(true)",
            prop: "expect(component.props.onSubmit).toHaveBeenCalled()",
          },
          "outcome",
          "Assert what the user sees — state/props are implementation details that break on refactor.",
        ),
      ],
    },
    {
      id: "setup",
      title: "Setup, cleanup, and common patterns",
      simpler:
        "Every test renders fresh (cleanup is automatic), mocks reset between tests, and your render helper wraps providers once — boilerplate dies in a setup file.",
      blocks: [
        text(
          "setup-1",
          `The plumbing that makes tests maintainable:

\`\`\`jsx
// src/test-utils.jsx — custom render with providers
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

export function renderWithProviders(ui, options = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }, // tests shouldn't retry
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
    options,
  );
}
\`\`\`

Automatic behaviors you get free:

- **cleanup** — RTL unmounts after every test (if your test framework supports afterEach globals)
- **jest-dom matchers** — \`toBeInTheDocument()\`, \`toBeDisabled()\`, \`toHaveValue()\` via \`@testing-library/jest-dom\`
- **jsdom** — the DOM environment Jest provides for React tests

Mock API modules at the top of test files; reset in \`beforeEach\` via \`jest.clearAllMocks()\`.`,
        ),
        question(
          "q-cleanup",
          "three-queries",
          "Does RTL auto-cleanup between tests?",
          {
            auto: "Yes — it unmounts components after each test automatically",
            manual: "You must call cleanup() manually",
            never: "No cleanup ever",
          },
          "auto",
          "RTL registers an afterEach cleanup when globals are available — no manual teardown needed.",
        ),
        realCase(
          "setup-case",
          "The provider wrapper copied 40 times",
          "Every component test wrapped its render in QueryClientProvider + MemoryRouter + ThemeProvider — 40 copies of the same 6-line boilerplate that drifted out of sync.",
          "Tests broke when providers changed; updates meant editing 40 files.",
          "No shared render utility — each test file reinvented the wrapper.",
          "Created renderWithProviders in test-utils — one place to update providers, tests import it like RTL's render.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "getByRole/getByLabelText/getByText before test IDs",
      "queryBy for negative assertions, findBy/waitFor for async UI",
      "userEvent.setup() + user.type/click for realistic interaction",
      "Custom render helpers wrapping providers once",
    ],
    avoid: [
      "getByTestId as the default query",
      "getBy* on asynchronously-loaded content",
      "setTimeout sleeps instead of waitFor",
      "Asserting on state/props/enzyme internals",
      "fireEvent when userEvent is available",
    ],
  },

  explain: {
    prompt: "How do you query elements and test async UI with React Testing Library?",
    modelAnswer:
      "Query by what users perceive, in priority order: getByRole (with accessible name) first, then getByLabelText, getByText, getByDisplayValue, getByAltText — getByTestId only as last resort, since it bypasses accessibility and proves nothing about usability. The three families differ on absence: getBy* throws (use for 'must exist'), queryBy* returns null (use for 'must not exist'), findBy* waits (use for async content). For data that loads after render, use findBy* or waitFor — never synchronous getBy* on async UI, and never setTimeout sleeps which are slow and flaky. Interact with userEvent.setup() (user.type, user.click) rather than fireEvent — it fires the full event sequence real users generate. Assert on rendered outcomes, not state/props internals. Wrap tests in a shared renderWithProviders helper for QueryClient/Router context, rely on automatic cleanup, and use jest-dom matchers like toBeInTheDocument.",
  },

  reviewQuestions: [
    reviewQuestion("r-priority", "query-priority", "Best first query for a button?", { role: "getByRole with accessible name", testid: "getByTestId", text: "getByText" }, "role", "Role queries verify what users/screen readers perceive."),
    reviewQuestion("r-three", "three-queries", "Assert an element does NOT exist → ?", { query: "queryBy* returns null", get: "getBy* throws", find: "findBy* waits" }, "query", "queryBy returns null on absence — designed for negative assertions."),
    reviewQuestion("r-async", "async-find", "Async-loaded content needs…", { find: "findBy*/waitFor", get: "getBy* sync", sleep: "setTimeout" }, "find", "getBy runs before data arrives; findBy waits."),
    reviewQuestion("r-user", "user-event", "userEvent vs fireEvent?", { full: "userEvent fires the full realistic event sequence", same: "Identical", fast: "fireEvent is better" }, "full", "user.type/click simulate real interaction incl. focus."),
    reviewQuestion("r-assert", "no-internals", "Correct assertion target?", { out: "Rendered output/behavior", state: "Component state", props: "Props passed" }, "out", "Assert what users see, not implementation."),
  ],

  summary: [
    "Query priority: role > label > text > testid (last resort)",
    "getBy throws on absence, queryBy returns null, findBy waits",
    "Async UI needs findBy*/waitFor — never sync getBy or setTimeout",
    "userEvent simulates real interaction; fireEvent is a raw DOM poke",
    "Assert rendered outcomes, not state/props internals",
    "Share render helpers for providers; cleanup is automatic",
  ],

  sources: [
    { label: "Testing Library — Queries", url: "https://testing-library.com/docs/queries/about" },
    { label: "Testing Library — Async", url: "https://testing-library.com/docs/dom-testing-library/api-async" },
    { label: "Testing Library — User Event", url: "https://testing-library.com/docs/user-event/intro" },
  ],
};
