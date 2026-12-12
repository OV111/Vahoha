// Lab for the javascript-1 lesson "How the JS engine runs your code".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// javascript-2/execution-context-and-call-stack shares this lab: same topic.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "engine-fix-missing-base-case",
      type: "fix",
      title: "The stack overflows on a negative number",
      prompt:
        "`sumEvensTo(n)` adds up the even numbers from `n` down to 0. It works for `10` and `9`, but when a bad form value sends `-4`, it throws `Maximum call stack size exceeded`. Find out why the recursion never stops, then fix it so anything at or below 0 sums to 0.",
      goals: ["`sumEvensTo(10)` is 30", "Odd numbers start from the even number below", "Negative numbers give 0", "Name the bug in one line"],
      file: "sum.js",
      starter: `function sumEvensTo(n) {
  if (n === 0) return 0;
  if (n % 2 !== 0) return sumEvensTo(n - 1);
  return n + sumEvensTo(n - 2);
}

module.exports = sumEvensTo;
`,
      tests: `const sumEvensTo = require("./sum");

test("10 + 8 + 6 + 4 + 2", () => {
  expect(sumEvensTo(10)).toBe(30);
});

test("an odd number starts from the even below it", () => {
  expect(sumEvensTo(9)).toBe(20);
});

test("a negative number is 0", () => {
  expect(sumEvensTo(-4)).toBe(0);
});
`,
      solution: `function sumEvensTo(n) {
  if (n <= 0) return 0;
  if (n % 2 !== 0) return sumEvensTo(n - 1);
  return n + sumEvensTo(n - 2);
}

module.exports = sumEvensTo;
`,
      cause:
        "The base case only stops at exactly 0. A negative number starts below 0 and only moves further away (-4, -6, -8...), so it never hits 0. Every call adds a frame to the call stack until it overflows. `n <= 0` stops it whichever way it arrives.",
      hints: [
        "Trace `sumEvensTo(-4)` by hand. Which numbers does it visit?",
        "It goes -4, -6, -8... The only base case is `n === 0`, and a negative number moves away from it.",
        "Make the base case catch everything at or below zero: `if (n <= 0) return 0;`.",
      ],
    },
    {
      id: "engine-write-same-shape",
      type: "write",
      title: "Give every point the same shape",
      prompt:
        "Engines like V8 make property access fast when objects have the same **shape**: the same properties, added in the same order. Points arrive from an API with keys in any order, and `y` is sometimes missing. Write `makePoint(raw)` that always returns `{ x, y }` with `x` first, `y` second, and `0` for a missing coordinate.",
      goals: ["Always has exactly x and y", "x comes first, then y", "Missing coordinates are 0", "Extra fields are dropped"],
      file: "point.js",
      starter: `function makePoint(raw) {
  // your code here
}

module.exports = makePoint;
`,
      tests: `const makePoint = require("./point");

test("keeps the coordinates", () => {
  expect(makePoint({ x: 1, y: 2 })).toEqual({ x: 1, y: 2 });
});

test("x always comes first", () => {
  expect(Object.keys(makePoint({ y: 2, x: 1 }))).toEqual(["x", "y"]);
});

test("a missing coordinate is 0", () => {
  expect(makePoint({ x: 5 })).toEqual({ x: 5, y: 0 });
});

test("extra fields are dropped", () => {
  expect(Object.keys(makePoint({ label: "a", x: 1, y: 1 }))).toEqual(["x", "y"]);
});
`,
      solution: `function makePoint(raw) {
  return { x: raw.x ?? 0, y: raw.y ?? 0 };
}

module.exports = makePoint;
`,
      hints: [
        "Don't copy the raw object: build a new one where you control the order.",
        "An object literal adds its properties in the order you write them.",
        "`return { x: raw.x ?? 0, y: raw.y ?? 0 };`",
      ],
    },
    {
      id: "engine-review-recursive-flatten",
      type: "review",
      title: "The AI's flatten blows the call stack",
      request: "Write a function that flattens the nested comment threads from our API into one list, in order.",
      prompt:
        "An AI wrote a recursive `flatten`. Its tests pass on small threads. Comment threads can be **very** deep: one reply chain on a popular post is tens of thousands of levels long. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what each level of nesting costs the call stack" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "flatten.js",
      starter: `function flatten(list) {
  const out = [];
  for (const item of list) {
    if (Array.isArray(item)) out.push(...flatten(item));
    else out.push(item);
  }
  return out;
}

module.exports = flatten;
`,
      happyTests: `const flatten = require("./flatten");

test("flattens nested lists in order", () => {
  expect(flatten([1, [2, [3, 4]], 5])).toEqual([1, 2, 3, 4, 5]);
});

test("an empty list stays empty", () => {
  expect(flatten([])).toEqual([]);
});
`,
      tests: `const flatten = require("./flatten");

const deep = (levels) => {
  let list = ["leaf"];
  for (let i = 0; i < levels; i++) list = [list];
  return list;
};

test("handles a thread 50,000 levels deep", () => {
  expect(flatten(deep(50000))).toEqual(["leaf"]);
});

test("keeps the order", () => {
  expect(flatten([[1, [2]], 3, [[4], 5]])).toEqual([1, 2, 3, 4, 5]);
});
`,
      solution: `function flatten(list) {
  const out = [];
  // An explicit stack of [list, nextIndex] replaces the call stack.
  const stack = [[list, 0]];
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const [current, index] = top;
    if (index >= current.length) {
      stack.pop();
      continue;
    }
    top[1] = index + 1;
    const item = current[index];
    if (Array.isArray(item)) stack.push([item, 0]);
    else out.push(item);
  }
  return out;
}

module.exports = flatten;
`,
      testFile: "flatten.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const flatten = require("./flatten");

test("handles a very deep thread", () => {
  // your test here
});
`,
      proofTest: `const flatten = require("./flatten");

test("handles a very deep thread", () => {
  let list = ["leaf"];
  for (let i = 0; i < 50000; i++) list = [list];
  expect(flatten(list)).toEqual(["leaf"]);
});
`,
      risk: "boundary",
      riskNote:
        "Every level of nesting is another call, and every call is another frame on the call stack. The stack holds roughly ten thousand frames, so a deep enough thread throws `Maximum call stack size exceeded` and the request fails. Keep your own stack in an array and loop: an array can grow as long as memory allows.",
      hints: [
        "How many frames are on the call stack when `flatten` reaches the deepest item?",
        "Build a list nested 50,000 levels deep in a loop (`list = [list]`) and flatten it.",
        "Replace recursion with a loop over an explicit stack of `[list, index]` pairs: push when you meet a list, pop when one is done.",
      ],
    },
  ],
};
