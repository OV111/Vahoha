// Lab for the mern-1 lesson "JavaScript variables, types and functions".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "basics-fix-string-plus",
      type: "fix",
      title: "5 and 5 make 55",
      prompt:
        "The shop's quantity field calls `addQuantity(current, inputValue)` when the user types a number and presses **Add**. A cart with 5 items plus 5 more shows **55**. Find out why, then fix it so the quantities are added as numbers.",
      goals: ["5 plus \"5\" gives 10", "Works for any typed quantity", "Name the bug in one line"],
      file: "quantity.js",
      starter: `function addQuantity(current, inputValue) {
  return current + inputValue;
}

module.exports = addQuantity;
`,
      tests: `const addQuantity = require("./quantity");

// An input's value is always text, even in a number field.
test("5 plus 5 is 10", () => {
  expect(addQuantity(5, "5")).toBe(10);
});

test("adding to an empty cart", () => {
  expect(addQuantity(0, "2")).toBe(2);
});

test("adding 0 changes nothing", () => {
  expect(addQuantity(3, "0")).toBe(3);
});
`,
      solution: `function addQuantity(current, inputValue) {
  return current + Number(inputValue);
}

module.exports = addQuantity;
`,
      cause:
        "An input's value is always a string. When one side of `+` is a string, JavaScript joins instead of adding, so `5 + \"5\"` is `\"55\"`. Turn the text into a number first: `Number(inputValue)`.",
      hints: [
        "What type is `inputValue`? Try `typeof` on the value of an input field.",
        "With a string on either side, `+` joins text: `5 + \"5\"` is `\"55\"`.",
        "Convert before adding: `return current + Number(inputValue);`",
      ],
    },
    {
      id: "basics-write-same-items",
      type: "write",
      title: "Compare two carts",
      prompt:
        "Write `sameItems(a, b)`. `a` and `b` are arrays of product ids. Return `true` when they hold the same ids in the same order, `false` otherwise. Two different arrays with the same content count as the same. Use strict equality for the ids: `\"1\"` and `1` are different ids.",
      goals: ["Same content in two arrays gives true", "Different content or length gives false", "Ids are compared with ==="],
      file: "sameItems.js",
      starter: `function sameItems(a, b) {
  // your code here
}

module.exports = sameItems;
`,
      tests: `const sameItems = require("./sameItems");

test("two arrays with the same ids are the same", () => {
  expect(sameItems([1, 2, 3], [1, 2, 3])).toBe(true);
});

test("a different id is not the same", () => {
  expect(sameItems([1, 2, 3], [1, 2, 4])).toBe(false);
});

test("a different length is not the same", () => {
  expect(sameItems([1, 2], [1, 2, 3])).toBe(false);
});

test("order matters", () => {
  expect(sameItems([1, 2], [2, 1])).toBe(false);
});

test("text and number ids are different", () => {
  expect(sameItems(["1"], [1])).toBe(false);
});
`,
      solution: `function sameItems(a, b) {
  if (a.length !== b.length) return false;
  return a.every((id, i) => id === b[i]);
}

module.exports = sameItems;
`,
      hints: [
        "`a === b` compares whether they are the same array object, not what is inside. You have to look at the items.",
        "First compare the lengths. Then check each position with `===`.",
        "`if (a.length !== b.length) return false; return a.every((id, i) => id === b[i]);`",
      ],
    },
    {
      id: "basics-review-loose-equality",
      type: "review",
      title: "The AI lets a guest edit posts",
      request: "Write a check so only the author of a post can edit it.",
      prompt:
        "An AI wrote `canEdit(user, post)`. Its own tests pass. Two facts about our data: a guest who isn't logged in is `{ id: undefined }`, and posts imported from the old blog have `authorId: null`. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what `==` does with undefined and null" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "canEdit.js",
      starter: `function canEdit(user, post) {
  return user.id == post.authorId;
}

module.exports = canEdit;
`,
      happyTests: `const canEdit = require("./canEdit");

test("the author can edit", () => {
  expect(canEdit({ id: 7 }, { authorId: 7 })).toBe(true);
});

test("another user can't edit", () => {
  expect(canEdit({ id: 8 }, { authorId: 7 })).toBe(false);
});
`,
      tests: `const canEdit = require("./canEdit");

test("a guest can't edit an imported post", () => {
  expect(canEdit({ id: undefined }, { authorId: null })).toBe(false);
});

test("the author can still edit", () => {
  expect(canEdit({ id: 3 }, { authorId: 3 })).toBe(true);
});
`,
      solution: `function canEdit(user, post) {
  return user.id === post.authorId;
}

module.exports = canEdit;
`,
      testFile: "canEdit.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const canEdit = require("./canEdit");

test("a guest can't edit an imported post", () => {
  // your test here
});
`,
      proofTest: `const canEdit = require("./canEdit");

test("a guest can't edit an imported post", () => {
  expect(canEdit({ id: undefined }, { authorId: null })).toBe(false);
});
`,
      risk: "security",
      riskNote:
        "`==` converts before it compares, and `undefined == null` is `true`. So any guest who isn't logged in passes the check for every imported post and can edit it. Use `===`, which compares value and type without converting.",
      hints: [
        "What is `undefined == null`? Try it in the console.",
        "A guest has `id: undefined` and an imported post has `authorId: null`. Call `canEdit` with exactly those and expect `false`.",
        "Use strict equality: `return user.id === post.authorId;`",
      ],
    },
  ],
};
