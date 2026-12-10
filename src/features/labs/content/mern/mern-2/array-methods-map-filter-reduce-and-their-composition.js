// Lab for the mern-2 lesson "Array methods: map, filter, reduce and their composition".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "arrays-fix-sort-mutates",
      type: "fix",
      title: "The leaderboard scrambled the scores",
      prompt:
        "`topThree(scores)` returns the three highest scores for the leaderboard. It returns the right numbers, but afterwards the game's own `scores` array is in a different order, and the score history is wrong. Find out why, then fix it so the original array is left alone.",
      goals: ["Returns the three highest scores, highest first", "The original array keeps its order", "Name the bug in one line"],
      file: "leaderboard.js",
      starter: `function topThree(scores) {
  return scores.sort((a, b) => b - a).slice(0, 3);
}

module.exports = topThree;
`,
      tests: `const topThree = require("./leaderboard");

test("returns the three highest scores, highest first", () => {
  expect(topThree([40, 100, 5, 72])).toEqual([100, 72, 40]);
});

test("works with fewer than three scores", () => {
  expect(topThree([8])).toEqual([8]);
});

test("the original scores keep their order", () => {
  const scores = [40, 100, 5, 72];
  topThree(scores);
  expect(scores).toEqual([40, 100, 5, 72]);
});
`,
      solution: `function topThree(scores) {
  return [...scores].sort((a, b) => b - a).slice(0, 3);
}

module.exports = topThree;
`,
      cause:
        "`sort` sorts the array in place and returns the same array, so the caller's `scores` gets reordered. Unlike `map` and `filter`, it doesn't make a copy. Sort a copy instead: `[...scores].sort(...)`.",
      hints: [
        "`slice` makes a new array. Does `sort` make a new array too, or change the one it was called on?",
        "`sort` works in place: it reorders `scores` itself and returns that same array.",
        "Copy first, then sort the copy: `return [...scores].sort((a, b) => b - a).slice(0, 3);`",
      ],
    },
    {
      id: "arrays-write-revenue-by-customer",
      type: "write",
      title: "Total the paid orders per customer",
      prompt:
        "Write `revenueByCustomer(orders)`. Each order looks like `{ customer, status, total }`. Return an object that maps each customer to the sum of their **paid** orders. Refunded orders don't count, and a customer with no paid orders doesn't appear at all. Use `filter` and `reduce`.",
      goals: ["Only paid orders count", "Totals add up per customer", "An empty list gives `{}`"],
      file: "revenue.js",
      starter: `function revenueByCustomer(orders) {
  // your code here
}

module.exports = revenueByCustomer;
`,
      tests: `const revenueByCustomer = require("./revenue");

const orders = [
  { customer: "ada", status: "paid", total: 30 },
  { customer: "bob", status: "refunded", total: 50 },
  { customer: "ada", status: "paid", total: 12 },
  { customer: "cy", status: "paid", total: 8 },
];

test("an empty list gives an empty object", () => {
  expect(revenueByCustomer([])).toEqual({});
});

test("adds up the paid orders of each customer", () => {
  expect(revenueByCustomer(orders).ada).toBe(42);
});

test("a customer with only refunded orders is left out", () => {
  expect(revenueByCustomer(orders).bob).toBe(undefined);
});

test("returns every paying customer", () => {
  expect(revenueByCustomer(orders)).toEqual({ ada: 42, cy: 8 });
});
`,
      solution: `function revenueByCustomer(orders) {
  return orders
    .filter((order) => order.status === "paid")
    .reduce((totals, { customer, total }) => {
      totals[customer] = (totals[customer] ?? 0) + total;
      return totals;
    }, {});
}

module.exports = revenueByCustomer;
`,
      hints: [
        "Two steps: first keep only the orders that count, then fold them into one object.",
        "`filter` keeps the paid orders. `reduce` carries one object through them; give it `{}` as the start value so an empty list works.",
        "In the reducer: `totals[customer] = (totals[customer] ?? 0) + total; return totals;`",
      ],
    },
    {
      id: "arrays-review-empty-cart",
      type: "review",
      title: "The AI's cart total crashes on an empty cart",
      request: "Write a function that returns the total price of the items in the cart.",
      prompt:
        "An AI wrote `cartTotal(items)`. Its own tests pass and it reads nicely: `map`, then `reduce`. The checkout page calls it on every render, **including right after the user removes the last item**. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which cart the AI never tried" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "cartTotal.js",
      starter: `function cartTotal(items) {
  return items
    .map((item) => item.price * item.quantity)
    .reduce((sum, line) => sum + line);
}

module.exports = cartTotal;
`,
      happyTests: `const cartTotal = require("./cartTotal");

test("adds up price times quantity", () => {
  const items = [
    { price: 5, quantity: 2 },
    { price: 3, quantity: 1 },
  ];
  expect(cartTotal(items)).toBe(13);
});

test("works for a single item", () => {
  expect(cartTotal([{ price: 4, quantity: 3 }])).toBe(12);
});
`,
      tests: `const cartTotal = require("./cartTotal");

test("an empty cart costs 0", () => {
  expect(cartTotal([])).toBe(0);
});

test("still adds up a full cart", () => {
  expect(cartTotal([{ price: 2, quantity: 2 }, { price: 1, quantity: 0 }])).toBe(4);
});
`,
      solution: `function cartTotal(items) {
  return items
    .map((item) => item.price * item.quantity)
    .reduce((sum, line) => sum + line, 0);
}

module.exports = cartTotal;
`,
      testFile: "cartTotal.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const cartTotal = require("./cartTotal");

test("an empty cart costs 0", () => {
  // your test here
});
`,
      proofTest: `const cartTotal = require("./cartTotal");

test("an empty cart costs 0", () => {
  expect(cartTotal([])).toBe(0);
});
`,
      risk: "boundary",
      riskNote:
        "`reduce` without a start value uses the first item as the start. On an empty array there is no first item, so it throws a TypeError, and the checkout page crashes the moment the cart is empty. Always give `reduce` a start value: `reduce(fn, 0)`.",
      hints: [
        "The AI tried carts with one and two items. What is the smallest cart a user can have?",
        "Call `cartTotal([])`. With no start value, `reduce` has nothing to begin with.",
        "Give `reduce` a start value: `.reduce((sum, line) => sum + line, 0)`.",
      ],
    },
  ],
};
