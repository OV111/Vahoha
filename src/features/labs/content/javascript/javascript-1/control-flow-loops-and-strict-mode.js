// Lab for the javascript-1 lesson "Control flow, loops and strict mode".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// No starter may loop forever: a synchronous infinite loop can't be timed out.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "control-fix-switch-fallthrough",
      type: "fix",
      title: "Local delivery costs as much as abroad",
      prompt:
        "`shippingCost` picks a price per zone. Customers in the `\"local\"` zone are being charged the **international** price, and `\"national\"` is wrong too. Find out why the switch doesn't stop at the matching case, then fix it.",
      goals: ["Local costs 2", "National costs 5", "International costs 20", "An unknown zone throws"],
      file: "shipping.js",
      starter: `function shippingCost(zone) {
  let cost;
  switch (zone) {
    case "local":
      cost = 2;
    case "national":
      cost = 5;
    case "international":
      cost = 20;
      break;
    default:
      throw new Error("Unknown zone: " + zone);
  }
  return cost;
}

module.exports = shippingCost;
`,
      tests: `const shippingCost = require("./shipping");

test("local", () => {
  expect(shippingCost("local")).toBe(2);
});

test("national", () => {
  expect(shippingCost("national")).toBe(5);
});

test("international", () => {
  expect(shippingCost("international")).toBe(20);
});

test("an unknown zone throws", () => {
  expect(() => shippingCost("moon")).toThrow();
});
`,
      solution: `function shippingCost(zone) {
  let cost;
  switch (zone) {
    case "local":
      cost = 2;
      break;
    case "national":
      cost = 5;
      break;
    case "international":
      cost = 20;
      break;
    default:
      throw new Error("Unknown zone: " + zone);
  }
  return cost;
}

module.exports = shippingCost;
`,
      cause:
        "A `case` is only an entry point. Without `break`, execution falls through into the next cases, so \"local\" runs `cost = 2`, then `cost = 5`, then `cost = 20`. End every case with `break` (or `return`).",
      hints: [
        "Step through the switch with `\"local\"`. Which lines run after `cost = 2`?",
        "A switch keeps going into the next case until it hits `break` or `return`.",
        "Add `break;` after `cost = 2;` and after `cost = 5;`.",
      ],
    },
    {
      id: "control-write-retry-until",
      type: "write",
      title: "Retry, but never forever",
      prompt:
        "Write `retryUntil(attempt, maxAttempts)`. It calls `attempt()` until it returns a truthy value or until it has been called `maxAttempts` times, whichever comes first. Return `{ ok, attempts }`: whether it succeeded, and how many calls it took. A loop without a hard limit is how a page freezes.",
      goals: ["Stops at the first success", "Never calls more than maxAttempts times", "Reports ok and attempts", "maxAttempts of 0 makes no calls"],
      file: "retry.js",
      starter: `function retryUntil(attempt, maxAttempts) {
  // your code here
}

module.exports = retryUntil;
`,
      tests: `const retryUntil = require("./retry");

test("stops at the first success", () => {
  let calls = 0;
  const result = retryUntil(() => ++calls === 3, 10);
  expect(result).toEqual({ ok: true, attempts: 3 });
});

test("gives up after maxAttempts", () => {
  const attempt = jest.fn(() => false);
  expect(retryUntil(attempt, 4)).toEqual({ ok: false, attempts: 4 });
  expect(attempt).toHaveBeenCalledTimes(4);
});

test("zero attempts makes no calls", () => {
  const attempt = jest.fn(() => true);
  expect(retryUntil(attempt, 0)).toEqual({ ok: false, attempts: 0 });
  expect(attempt).toHaveBeenCalledTimes(0);
});
`,
      solution: `function retryUntil(attempt, maxAttempts) {
  for (let attempts = 1; attempts <= maxAttempts; attempts++) {
    if (attempt()) return { ok: true, attempts };
  }
  return { ok: false, attempts: maxAttempts };
}

module.exports = retryUntil;
`,
      hints: [
        "A counting loop gives you the hard limit for free. When should it end early?",
        "Loop `attempts` from 1 to `maxAttempts`; return as soon as `attempt()` is truthy.",
        "After the loop, every attempt failed: `return { ok: false, attempts: maxAttempts };`.",
      ],
    },
    {
      id: "control-review-paginate",
      type: "review",
      title: "The AI's pages end with an empty page",
      request: "Split a list of search results into pages of a given size for our results screen.",
      prompt:
        "An AI wrote `paginate`. Its own tests pass for 5 results in pages of 2. The screen shows a \"Next\" button whenever there's another page. Is the loop right for every list length?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "the list lengths where the loop runs once too often" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "paginate.js",
      starter: `function paginate(items, pageSize) {
  const pages = [];
  for (let page = 0; page <= items.length / pageSize; page++) {
    pages.push(items.slice(page * pageSize, (page + 1) * pageSize));
  }
  return pages;
}

module.exports = paginate;
`,
      happyTests: `const paginate = require("./paginate");

test("splits 5 items into pages of 2", () => {
  expect(paginate([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
});

test("a short list is one page", () => {
  expect(paginate([1], 10)).toEqual([[1]]);
});
`,
      tests: `const paginate = require("./paginate");

test("an exact multiple has no empty last page", () => {
  expect(paginate([1, 2, 3, 4], 2)).toEqual([[1, 2], [3, 4]]);
});

test("no results means no pages", () => {
  expect(paginate([], 2)).toEqual([]);
});

test("uneven lists still work", () => {
  expect(paginate([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
});
`,
      solution: `function paginate(items, pageSize) {
  const pages = [];
  for (let start = 0; start < items.length; start += pageSize) {
    pages.push(items.slice(start, start + pageSize));
  }
  return pages;
}

module.exports = paginate;
`,
      testFile: "paginate.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const paginate = require("./paginate");

test("never returns an empty page", () => {
  // your test here
});
`,
      proofTest: `const paginate = require("./paginate");

test("never returns an empty page", () => {
  expect(paginate([1, 2, 3, 4], 2)).toEqual([[1, 2], [3, 4]]);
});
`,
      risk: "boundary",
      riskNote:
        "`page <= items.length / pageSize` runs one extra time whenever the length divides evenly (4 / 2 = 2 gives pages 0, 1 AND 2), and once for an empty list, so the screen shows a \"Next\" button that leads to an empty page. Loop over start positions with `start < items.length` instead.",
      hints: [
        "Try a list whose length is an exact multiple of the page size. How many pages come back?",
        "With 4 items and pages of 2, `page <= 2` runs for 0, 1 and 2. The last slice is empty.",
        "Loop `for (let start = 0; start < items.length; start += pageSize)` and slice `start` to `start + pageSize`.",
      ],
    },
  ],
};
