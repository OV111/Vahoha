// Lab for the mern-2 lesson "ES modules: import, export and the difference from CommonJS".
// The runner loads files with CommonJS require, so these tasks use what both
// systems share (own scope, runs once) and where CommonJS differs (exports are
// copied values, not live bindings).
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "modules-fix-exported-copy",
      type: "fix",
      title: "The counter is stuck at 0",
      prompt:
        "`counter.js` keeps a page-view count for the whole app. Other files call `counter.increment()` and read `counter.count`. `increment` runs, but `count` always reads **0**. Find out why the exported `count` never changes, then fix it so every reader sees the current count.",
      goals: ["`count` goes up after `increment()`", "Every file that requires the counter sees the same count", "Name the bug in one line"],
      file: "counter.js",
      starter: `let count = 0;

function increment() {
  count += 1;
}

module.exports = { count, increment };
`,
      tests: `const counter = require("./counter");

test("count goes up after increment", () => {
  const before = counter.count;
  counter.increment();
  expect(counter.count).toBe(before + 1);
});

test("every file shares the same counter", () => {
  const again = require("./counter");
  const before = counter.count;
  again.increment();
  expect(counter.count).toBe(before + 1);
});
`,
      solution: `let count = 0;

function increment() {
  count += 1;
}

module.exports = {
  // A getter reads the variable each time, so readers see the current count.
  get count() {
    return count;
  },
  increment,
};
`,
      cause:
        "`module.exports = { count }` copies the value of `count` (0) into a new property once, when the module runs. `increment` changes the variable, not that property. CommonJS exports values; ES modules would export a live binding. Export a getter (`get count() { return count; }`) so every read sees the variable.",
      hints: [
        "`{ count }` builds an object. Does its property stay linked to the variable, or does it hold the value it had at that moment?",
        "The property was set to 0 once. `increment` changes the `let count` variable, which nothing outside can see.",
        "Export a getter: `module.exports = { get count() { return count; }, increment };`",
      ],
    },
    {
      id: "modules-write-shared-ids",
      type: "write",
      title: "One id sequence for the whole app",
      prompt:
        "Write `ids.js`. It exports `nextId()`, which returns `\"id-1\"`, `\"id-2\"`, and so on, and `reset()`, which starts over. A module runs only once, so **every file that requires it shares one sequence**. Keep the current number private: export only the two functions.",
      goals: ["`nextId()` counts up", "Every file shares one sequence", "`reset()` starts over", "Only `nextId` and `reset` are exported"],
      file: "ids.js",
      starter: `// your code here

module.exports = {};
`,
      tests: `const ids = require("./ids");

test("ids count up", () => {
  ids.reset();
  expect([ids.nextId(), ids.nextId()]).toEqual(["id-1", "id-2"]);
});

test("every file shares one sequence", () => {
  ids.reset();
  const other = require("./ids");
  ids.nextId();
  expect(other.nextId()).toBe("id-2");
});

test("reset starts over", () => {
  ids.nextId();
  ids.reset();
  expect(ids.nextId()).toBe("id-1");
});

test("only nextId and reset are exported", () => {
  expect(Object.keys(ids).sort()).toEqual(["nextId", "reset"]);
});
`,
      solution: `let last = 0;

function nextId() {
  last += 1;
  return "id-" + last;
}

function reset() {
  last = 0;
}

module.exports = { nextId, reset };
`,
      hints: [
        "A variable at the top of a module is private to it, and the module runs once, however many files require it.",
        "Keep `let last = 0` at module level. `nextId` adds 1 and returns a string; `reset` sets it back to 0.",
        "Export the functions only: `module.exports = { nextId, reset };`",
      ],
    },
    {
      id: "modules-review-shared-request-state",
      type: "review",
      title: "The AI shares one user across all requests",
      request: "Write the handler for GET /orders. Keep the current user somewhere the whole file can reach it.",
      prompt:
        "An AI wrote `handleRequest(user, loadOrders)` and, as asked, kept the user in a module-level variable. Its own tests pass. The server handles **many requests at the same time**, and the module runs only once for all of them. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what happens when two requests overlap" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "handleRequest.js",
      starter: `let currentUser = null;

async function handleRequest(user, loadOrders) {
  currentUser = user;
  const orders = await loadOrders(currentUser.id);
  return { name: currentUser.name, orders };
}

module.exports = handleRequest;
`,
      happyTests: `const handleRequest = require("./handleRequest");

test("returns the user's name and orders", async () => {
  const loadOrders = jest.fn().mockResolvedValue(["book"]);
  expect(await handleRequest({ id: 1, name: "Ada" }, loadOrders)).toEqual({ name: "Ada", orders: ["book"] });
});

test("loads the orders of that user", async () => {
  const loadOrders = jest.fn().mockResolvedValue([]);
  await handleRequest({ id: 7, name: "Bob" }, loadOrders);
  expect(loadOrders).toHaveBeenCalledWith(7);
});
`,
      tests: `const handleRequest = require("./handleRequest");

const loadOrders = jest.fn((id) => new Promise((resolve) => setTimeout(() => resolve(["order of " + id]), 5)));

test("two requests at the same time each get their own user", async () => {
  const [ada, bob] = await Promise.all([
    handleRequest({ id: 1, name: "Ada" }, loadOrders),
    handleRequest({ id: 2, name: "Bob" }, loadOrders),
  ]);
  expect(ada).toEqual({ name: "Ada", orders: ["order of 1"] });
  expect(bob).toEqual({ name: "Bob", orders: ["order of 2"] });
});
`,
      solution: `async function handleRequest(user, loadOrders) {
  // Request data stays in the function: module-level variables are shared by
  // every request the server is handling.
  const orders = await loadOrders(user.id);
  return { name: user.name, orders };
}

module.exports = handleRequest;
`,
      testFile: "handleRequest.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const handleRequest = require("./handleRequest");

test("Ada never sees Bob's name", async () => {
  // your test here
});
`,
      proofTest: `const handleRequest = require("./handleRequest");

test("Ada never sees Bob's name", async () => {
  const loadOrders = () => new Promise((resolve) => setTimeout(() => resolve([]), 5));
  const [ada] = await Promise.all([
    handleRequest({ id: 1, name: "Ada" }, loadOrders),
    handleRequest({ id: 2, name: "Bob" }, loadOrders),
  ]);
  expect(ada.name).toBe("Ada");
});
`,
      risk: "concurrency",
      riskNote:
        "A module runs once, so `currentUser` is one variable shared by every request. While Ada's request waits for her orders, Bob's request overwrites it, and Ada gets Bob's name: one user's data leaks into another's response. Keep request data in local variables or pass it along.",
      hints: [
        "How many `currentUser` variables exist when the server handles 100 requests?",
        "Start two requests with `Promise.all` and a `loadOrders` that waits a few ms. While the first waits, the second overwrites `currentUser`. Check the first result's name.",
        "Remove the module variable and use `user` directly: `const orders = await loadOrders(user.id); return { name: user.name, orders };`",
      ],
    },
  ],
};
