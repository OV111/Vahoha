// Lab for the javascript-2 lesson "Function declarations, expressions and IIFEs".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "functions-fix-expression-hoisting",
      type: "fix",
      title: "The helper that isn't a function yet",
      prompt:
        "This module formats invoice rows when it loads. Loading it throws `formatRow is not a function`, even though `formatRow` is right there in the file. Find out what hoisting does and doesn't move for a function **expression**, then fix it.",
      goals: ["The module loads", "Every row is formatted", "`formatRow` is still exported", "Name the bug in one line"],
      file: "invoice.js",
      starter: `var rows = [10, 25, 7].map(formatRow);

var formatRow = function (amount) {
  return "$" + amount.toFixed(2);
};

module.exports = { rows, formatRow };
`,
      tests: `const invoice = require("./invoice");

test("formats every row", () => {
  expect(invoice.rows).toEqual(["$10.00", "$25.00", "$7.00"]);
});

test("exports the helper", () => {
  expect(invoice.formatRow(1)).toBe("$1.00");
});
`,
      solution: `function formatRow(amount) {
  return "$" + amount.toFixed(2);
}

var rows = [10, 25, 7].map(formatRow);

module.exports = { rows, formatRow };
`,
      cause:
        "`var formatRow = function ...` is a function EXPRESSION assigned to a variable. Hoisting moves the `var` declaration up, set to `undefined`, but not the assignment, so the `map` on line 1 gets `undefined`. A function DECLARATION is hoisted whole, or you can define the helper before using it.",
      hints: [
        "At line 1, what value does `formatRow` hold?",
        "Only the `var formatRow` declaration is hoisted, as `undefined`. The function is assigned later.",
        "Turn it into a declaration, `function formatRow(amount) { ... }`, or move it above the `map`.",
      ],
    },
    {
      id: "functions-write-pipe",
      type: "write",
      title: "Chain functions with pipe",
      prompt:
        "Functions are values: you can pass them around and return them. Write `pipe(...fns)`. It returns a new function that passes its argument through each function from left to right. With no functions, it returns the value unchanged.",
      goals: ["Runs functions left to right", "Each output feeds the next", "pipe() with nothing returns the input", "Doesn't run anything until called"],
      file: "pipe.js",
      starter: `function pipe(...fns) {
  // your code here
}

module.exports = pipe;
`,
      tests: `const pipe = require("./pipe");

const add1 = (x) => x + 1;
const double = (x) => x * 2;

test("left to right", () => {
  expect(pipe(add1, double)(3)).toBe(8);
});

test("order matters", () => {
  expect(pipe(double, add1)(3)).toBe(7);
});

test("no functions returns the input", () => {
  expect(pipe()(5)).toBe(5);
});

test("nothing runs until the result is called", () => {
  const spy = jest.fn((x) => x);
  const run = pipe(spy);
  expect(spy).toHaveBeenCalledTimes(0);
  run(1);
  expect(spy).toHaveBeenCalledTimes(1);
});
`,
      solution: `function pipe(...fns) {
  return (input) => fns.reduce((value, fn) => fn(value), input);
}

module.exports = pipe;
`,
      hints: [
        "`pipe` doesn't compute anything itself: it returns a function that will.",
        "Inside the returned function, feed the input to the first fn, its result to the second, and so on.",
        "`return (input) => fns.reduce((value, fn) => fn(value), input);`",
      ],
    },
    {
      id: "functions-review-async-once",
      type: "review",
      title: "The AI's once charges twice",
      request: "Wrap our `chargeCard` call so a checkout can only charge the card once, even if the Pay button is clicked again.",
      prompt:
        "An AI wrote `once(fn)` for async functions. Its tests pass: call it, wait, call it again, and the card is charged once. Real users double-click: the second click arrives **before** the first charge has finished. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "when `done` becomes true, and what can happen before that" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "once.js",
      starter: `function once(fn) {
  let done = false;
  let result;
  return async function (...args) {
    if (done) return result;
    result = await fn(...args);
    done = true;
    return result;
  };
}

module.exports = once;
`,
      happyTests: `const once = require("./once");

test("returns the first result", async () => {
  const pay = once(async (amount) => "charged " + amount);
  expect(await pay(10)).toBe("charged 10");
});

test("a second call after the first finished doesn't charge again", async () => {
  const charge = jest.fn(async () => "ok");
  const pay = once(charge);
  await pay();
  await pay();
  expect(charge).toHaveBeenCalledTimes(1);
});
`,
      tests: `const once = require("./once");

test("a double click charges once", async () => {
  const charge = jest.fn(async () => "ok");
  const pay = once(charge);
  await Promise.all([pay(), pay()]);
  expect(charge).toHaveBeenCalledTimes(1);
});

test("both clicks get the same result", async () => {
  let n = 0;
  const pay = once(async () => "receipt " + ++n);
  const [a, b] = await Promise.all([pay(), pay()]);
  expect([a, b]).toEqual(["receipt 1", "receipt 1"]);
});
`,
      solution: `function once(fn) {
  let pending = null;
  return function (...args) {
    // Keep the promise itself: a second call during the first gets the same one.
    if (!pending) pending = Promise.resolve().then(() => fn(...args));
    return pending;
  };
}

module.exports = once;
`,
      testFile: "once.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const once = require("./once");

test("two clicks at the same time charge once", async () => {
  // your test here
});
`,
      proofTest: `const once = require("./once");

test("two clicks at the same time charge once", async () => {
  const charge = jest.fn(async () => "ok");
  const pay = once(charge);
  await Promise.all([pay(), pay()]);
  expect(charge).toHaveBeenCalledTimes(1);
});
`,
      risk: "concurrency",
      riskNote:
        "`done` only becomes true AFTER the charge finishes. A second call that arrives while the first is still awaiting sees `done === false` and charges again. Remember the promise from the first call and hand that same promise to every later call.",
      hints: [
        "Between the first call and `done = true`, there's an `await`. What can happen during it?",
        "Call it twice without awaiting in between: `await Promise.all([pay(), pay()])`, then count the charges.",
        "Store the promise from the first call in a variable and return it on every call.",
      ],
    },
  ],
};
