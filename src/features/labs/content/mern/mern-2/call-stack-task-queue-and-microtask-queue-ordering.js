// Lab for the mern-2 lesson "Call stack, task queue and microtask queue ordering".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "event-loop-fix-foreach-await",
      type: "fix",
      title: "It says done before anything is saved",
      prompt:
        "`saveAll(items, save, log)` saves each item, writes `saved <item>` to the log, and writes `done` at the end. The log shows `done` **first**, and the caller moves on before anything is saved. Find out why `await` doesn't hold the function back, then fix it so every item is saved, in order, before `done`.",
      goals: ["Every item is saved before `saveAll` finishes", "Items are saved in order", "Name the bug in one line"],
      file: "saveAll.js",
      starter: `async function saveAll(items, save, log) {
  items.forEach(async (item) => {
    await save(item);
    log.push("saved " + item);
  });
  log.push("done");
}

module.exports = saveAll;
`,
      tests: `const saveAll = require("./saveAll");

const makeSave = () => jest.fn(() => new Promise((resolve) => setTimeout(resolve, 5)));

test("every item is saved before saveAll finishes", async () => {
  const log = [];
  await saveAll(["a", "b"], makeSave(), log);
  expect(log).toEqual(["saved a", "saved b", "done"]);
});

test("each item is passed to save", async () => {
  const save = makeSave();
  await saveAll(["a", "b"], save, []);
  expect(save.mock.calls).toEqual([["a"], ["b"]]);
});
`,
      solution: `async function saveAll(items, save, log) {
  for (const item of items) {
    await save(item);
    log.push("saved " + item);
  }
  log.push("done");
}

module.exports = saveAll;
`,
      cause:
        "`await` pauses only the function it is in, and here that's the arrow function passed to `forEach`. `forEach` ignores the promises those callbacks return, so `saveAll` writes `done` and finishes at once. A `for...of` loop keeps the `await` inside `saveAll` itself.",
      hints: [
        "Which function does the `await` pause: `saveAll`, or the callback inside `forEach`?",
        "`forEach` calls the async callback, gets a promise back and ignores it. Nothing waits for it.",
        "Use `for (const item of items) { await save(item); log.push(\"saved \" + item); }` so the waiting happens inside `saveAll`.",
      ],
    },
    {
      id: "event-loop-write-microtask-batcher",
      type: "write",
      title: "Batch updates into one flush",
      prompt:
        "Write `createBatcher(flush)`. It returns `add(item)`. All items added during the **same run of code** must reach `flush` together, in **one** call, as an array. Flush in a **microtask**, so it happens after the current code finishes but before any timer. Items added later start a new batch. This is how React batches state updates.",
      goals: [
        "`flush` is not called while the current code still runs",
        "Items from one run are flushed once, together",
        "The flush runs before any timer",
        "A later run starts a new batch",
      ],
      file: "batcher.js",
      starter: `function createBatcher(flush) {
  // your code here
}

module.exports = createBatcher;
`,
      tests: `const createBatcher = require("./batcher");

const tick = () => Promise.resolve();

test("nothing is flushed while the current code still runs", () => {
  const flush = jest.fn();
  const add = createBatcher(flush);
  add("a");
  add("b");
  expect(flush).toHaveBeenCalledTimes(0);
});

test("items added in one run are flushed once, together", async () => {
  const flush = jest.fn();
  const add = createBatcher(flush);
  add("a");
  add("b");
  add("c");
  await tick();
  expect(flush.mock.calls).toEqual([[["a", "b", "c"]]]);
});

test("the flush runs before any timer", async () => {
  const order = [];
  const add = createBatcher(() => order.push("flush"));
  setTimeout(() => order.push("timer"), 0);
  add("a");
  await new Promise((resolve) => setTimeout(resolve, 5));
  expect(order).toEqual(["flush", "timer"]);
});

test("a later run starts a new batch", async () => {
  const flush = jest.fn();
  const add = createBatcher(flush);
  add("a");
  await tick();
  add("b");
  await tick();
  expect(flush.mock.calls).toEqual([[["a"]], [["b"]]]);
});
`,
      solution: `function createBatcher(flush) {
  let pending = [];
  return function add(item) {
    pending.push(item);
    // Only the first item of a run schedules the flush.
    if (pending.length === 1) {
      queueMicrotask(() => {
        const batch = pending;
        pending = [];
        flush(batch);
      });
    }
  };
}

module.exports = createBatcher;
`,
      hints: [
        "You need a list that collects items, and one scheduled flush per run, not one per item.",
        "Schedule the flush when the first item of a run arrives. `queueMicrotask(fn)` (or `Promise.resolve().then(fn)`) runs `fn` after the current code, before timers. `setTimeout` would run too late.",
        "Keep `let pending = []`. In `add`: push the item; if `pending.length === 1`, `queueMicrotask(() => { const batch = pending; pending = []; flush(batch); })`.",
      ],
    },
    {
      id: "event-loop-review-microtask-starvation",
      type: "review",
      title: "The AI's 'non-blocking' loop still blocks",
      request: "Process 10,000 rows on the page without freezing the UI.",
      prompt:
        "An AI wrote `processRows(rows, handle)`. It `await`s between rows, so it looks non-blocking, and its own tests pass. Your team's rule: **timers, clicks and drawing must get a turn at least every 100 rows.** Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which queue the `await` actually uses" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "processRows.js",
      starter: `async function processRows(rows, handle) {
  for (const row of rows) {
    handle(row);
    // Give the browser a chance to breathe between rows.
    await Promise.resolve();
  }
}

module.exports = processRows;
`,
      happyTests: `const processRows = require("./processRows");

test("handles every row in order", async () => {
  const handled = [];
  await processRows([1, 2, 3], (row) => handled.push(row));
  expect(handled).toEqual([1, 2, 3]);
});

test("returns a promise", () => {
  expect(typeof processRows([], () => {}).then).toBe("function");
});
`,
      tests: `const processRows = require("./processRows");

const rows = Array.from({ length: 1000 }, (_, i) => i);

test("a timer gets a turn within the first 100 rows", async () => {
  const handled = [];
  let handledWhenTimerRan = null;
  setTimeout(() => {
    handledWhenTimerRan = handled.length;
  }, 0);
  await processRows(rows, (row) => handled.push(row));
  expect(handledWhenTimerRan).toBeLessThan(101);
});

test("still handles all 1000 rows in order", async () => {
  const handled = [];
  await processRows(rows, (row) => handled.push(row));
  expect(handled).toEqual(rows);
});
`,
      solution: `const CHUNK = 100;

async function processRows(rows, handle) {
  for (let i = 0; i < rows.length; i++) {
    handle(rows[i]);
    // Yield to the task queue, not the microtask queue: every microtask runs
    // before the next timer, click or paint, so a microtask yield blocks too.
    if ((i + 1) % CHUNK === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

module.exports = processRows;
`,
      testFile: "processRows.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const processRows = require("./processRows");

test("a timer gets a turn while the rows are processed", async () => {
  // your test here
});
`,
      proofTest: `const processRows = require("./processRows");

test("a timer gets a turn while the rows are processed", async () => {
  const rows = Array.from({ length: 1000 }, (_, i) => i);
  const handled = [];
  let handledWhenTimerRan = null;
  setTimeout(() => {
    handledWhenTimerRan = handled.length;
  }, 0);
  await processRows(rows, (row) => handled.push(row));
  expect(handledWhenTimerRan).toBeLessThan(1000);
});
`,
      risk: "performance",
      riskNote:
        "`await Promise.resolve()` continues in a microtask, and the event loop runs every microtask before the next task. Timers, clicks and drawing never get a turn until all rows are done, so the page still freezes. Yield with `setTimeout` every N rows to give the task queue a turn.",
      hints: [
        "Schedule a `setTimeout(..., 0)` before calling `processRows`. When does it run: during the rows, or after?",
        "Record `handled.length` inside the timer and check it was below 1000. With `await Promise.resolve()` the timer waits until the very end, because microtasks always run first.",
        "Every 100 rows, `await new Promise((resolve) => setTimeout(resolve, 0))`. That yields to the task queue, so timers and clicks get a turn.",
      ],
    },
  ],
};
