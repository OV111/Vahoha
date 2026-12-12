// Lab for the javascript-1 lesson "Primitive types and typeof".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "types-fix-shared-items",
      type: "fix",
      title: "The reorder that changed the old order",
      prompt:
        "\"Order again\" copies a past order so the customer can edit it. But adding an item to the **copy** also adds it to the original order in their history. Find out what the copy shares with the original, then fix `copyOrder` so the two are independent.",
      goals: ["The copy has the same id and items", "Changing the copy's items leaves the original alone", "Name the bug in one line"],
      file: "order.js",
      starter: `function copyOrder(order) {
  return { ...order };
}

module.exports = copyOrder;
`,
      tests: `const copyOrder = require("./order");

const original = () => ({ id: 7, items: ["tea", "cake"] });

test("the copy has the same fields", () => {
  expect(copyOrder(original())).toEqual({ id: 7, items: ["tea", "cake"] });
});

test("adding to the copy leaves the original alone", () => {
  const order = original();
  const copy = copyOrder(order);
  copy.items.push("juice");
  expect(order.items).toEqual(["tea", "cake"]);
});

test("the copy is a new object", () => {
  const order = original();
  expect(copyOrder(order) === order).toBe(false);
});
`,
      solution: `function copyOrder(order) {
  return { ...order, items: [...order.items] };
}

module.exports = copyOrder;
`,
      cause:
        "Spread copies one level. `id` is a primitive, so it's copied by value, but `items` is an array, an object, so the copy gets a reference to the SAME array. Copy the array too: `items: [...order.items]`.",
      hints: [
        "Which fields of the order are primitives, and which are objects?",
        "`{ ...order }` copies the `items` reference, not the array. Both orders point at one array.",
        "Return `{ ...order, items: [...order.items] }` so the copy gets its own array.",
      ],
    },
    {
      id: "types-write-type-name",
      type: "write",
      title: "A typeof that tells the truth",
      prompt:
        "`typeof` has quirks: `typeof null` is `\"object\"`, arrays are `\"object\"`, and `NaN` is a `\"number\"`. Write `typeName(value)` that returns an honest name: `\"null\"`, `\"array\"` and `\"nan\"` for those three, and what `typeof` says for everything else.",
      goals: ["`null` gives `\"null\"`", "Arrays give `\"array\"`", "`NaN` gives `\"nan\"`", "Everything else matches `typeof`"],
      file: "typeName.js",
      starter: `function typeName(value) {
  // your code here
}

module.exports = typeName;
`,
      tests: `const typeName = require("./typeName");

test("null", () => {
  expect(typeName(null)).toBe("null");
});

test("arrays", () => {
  expect(typeName([1, 2])).toBe("array");
});

test("NaN", () => {
  expect(typeName(NaN)).toBe("nan");
});

test("the rest match typeof", () => {
  expect([typeName(1), typeName("a"), typeName(true), typeName(undefined), typeName(10n), typeName({}), typeName(() => 1)]).toEqual([
    "number",
    "string",
    "boolean",
    "undefined",
    "bigint",
    "object",
    "function",
  ]);
});
`,
      solution: `function typeName(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (Number.isNaN(value)) return "nan";
  return typeof value;
}

module.exports = typeName;
`,
      hints: [
        "Handle the three quirks first, then fall back to `typeof`.",
        "`value === null`, `Array.isArray(value)` and `Number.isNaN(value)` each catch one quirk.",
        "Three early returns for the quirks, then `return typeof value;`.",
      ],
    },
    {
      id: "types-review-amount-check",
      type: "review",
      title: "The AI's amount check lets NaN through",
      request: "Write a check for our checkout API: the payment amount must be a positive number.",
      prompt:
        "An AI wrote `isValidAmount`. It rejects strings and negatives, and its tests pass. The amount comes from a parsed request body, so it can be any number JavaScript can produce, including the strange ones. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which values `typeof` calls a number" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "amount.js",
      starter: `function isValidAmount(amount) {
  return typeof amount === "number" && !(amount <= 0);
}

module.exports = isValidAmount;
`,
      happyTests: `const isValidAmount = require("./amount");

test("accepts a positive number", () => {
  expect(isValidAmount(10)).toBe(true);
});

test("rejects strings and negatives", () => {
  expect([isValidAmount("10"), isValidAmount(-5), isValidAmount(0)]).toEqual([false, false, false]);
});
`,
      tests: `const isValidAmount = require("./amount");

test("rejects NaN", () => {
  expect(isValidAmount(NaN)).toBe(false);
});

test("rejects Infinity", () => {
  expect(isValidAmount(Infinity)).toBe(false);
});

test("still accepts cents", () => {
  expect(isValidAmount(0.5)).toBe(true);
});
`,
      solution: `function isValidAmount(amount) {
  return Number.isFinite(amount) && amount > 0;
}

module.exports = isValidAmount;
`,
      testFile: "amount.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const isValidAmount = require("./amount");

test("rejects numbers that aren't real amounts", () => {
  // your test here
});
`,
      proofTest: `const isValidAmount = require("./amount");

test("rejects numbers that aren't real amounts", () => {
  expect(isValidAmount(NaN)).toBe(false);
});
`,
      risk: "boundary",
      riskNote:
        "`typeof NaN` and `typeof Infinity` are both `\"number\"`, and every comparison with NaN is false, so `!(NaN <= 0)` is true. A NaN or Infinity amount passes the check and reaches the payment code. `Number.isFinite(amount) && amount > 0` rejects both.",
      hints: [
        "`typeof` says \"number\" for two values that aren't amounts at all. Which ones?",
        "What does `NaN <= 0` return? And `!(NaN <= 0)`?",
        "Use `Number.isFinite(amount) && amount > 0`: it's false for NaN, Infinity and non-numbers.",
      ],
    },
  ],
};
