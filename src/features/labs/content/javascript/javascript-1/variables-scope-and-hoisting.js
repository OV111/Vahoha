// Lab for the javascript-1 lesson "Variables, scope and hoisting".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "scope-fix-shadowed-total",
      type: "fix",
      title: "The cart total that crashes on one item",
      prompt:
        "`cartTotal` adds up the prices in a cart. An empty cart works, but as soon as the cart has **one** item it throws `Cannot access 'total' before initialization`. Find out which `total` the loop is reading, then fix it so it returns the sum.",
      goals: ["An empty cart totals 0", "A cart with items returns the sum of their prices", "Name the bug in one line"],
      file: "cart.js",
      starter: `function cartTotal(items) {
  let total = 0;
  for (const item of items) {
    let total = total + item.price;
  }
  return total;
}

module.exports = cartTotal;
`,
      tests: `const cartTotal = require("./cart");

test("an empty cart totals 0", () => {
  expect(cartTotal([])).toBe(0);
});

test("one item", () => {
  expect(cartTotal([{ price: 5 }])).toBe(5);
});

test("several items", () => {
  expect(cartTotal([{ price: 5 }, { price: 10 }, { price: 2.5 }])).toBe(17.5);
});
`,
      solution: `function cartTotal(items) {
  let total = 0;
  for (const item of items) {
    total = total + item.price;
  }
  return total;
}

module.exports = cartTotal;
`,
      cause:
        "`let total` inside the loop declares a NEW `total` scoped to the loop body. It shadows the outer one, and on the right-hand side it is still in its temporal dead zone, so reading it throws. Assign to the outer variable (`total = total + ...`) instead of declaring a new one.",
      hints: [
        "How many variables called `total` exist inside the loop body?",
        "`let total = ...` inside the block creates a second `total`. While its own initializer runs, it's in the temporal dead zone.",
        "Drop the `let` inside the loop: `total = total + item.price;` updates the outer variable.",
      ],
    },
    {
      id: "scope-write-with-defaults",
      type: "write",
      title: "Merge options without touching the caller's object",
      prompt:
        "Write `withDefaults(options)`. It returns the options merged over these defaults: `{ retries: 3, timeout: 1000 }`. The defaults are a `const`, but `const` only stops reassignment, not mutation, so make sure **neither** the defaults **nor** the caller's object ever change.",
      goals: [
        "Missing keys come from the defaults",
        "Keys the caller passes win",
        "The caller's object is never changed",
        "One call never leaks into the next",
      ],
      file: "options.js",
      starter: `const DEFAULTS = { retries: 3, timeout: 1000 };

function withDefaults(options) {
  // your code here
}

module.exports = withDefaults;
`,
      tests: `const withDefaults = require("./options");

test("fills in missing keys", () => {
  expect(withDefaults({})).toEqual({ retries: 3, timeout: 1000 });
});

test("the caller's keys win", () => {
  expect(withDefaults({ timeout: 50 })).toEqual({ retries: 3, timeout: 50 });
});

test("doesn't change the caller's object", () => {
  const options = { timeout: 50 };
  withDefaults(options);
  expect(options).toEqual({ timeout: 50 });
});

test("one call never leaks into the next", () => {
  withDefaults({ retries: 9 });
  expect(withDefaults({})).toEqual({ retries: 3, timeout: 1000 });
});
`,
      solution: `const DEFAULTS = { retries: 3, timeout: 1000 };

function withDefaults(options) {
  return { ...DEFAULTS, ...options };
}

module.exports = withDefaults;
`,
      hints: [
        "Which object should the result be: the defaults, the caller's, or a brand new one?",
        "`Object.assign(DEFAULTS, options)` mutates the `const` object. Build a new object instead.",
        "`return { ...DEFAULTS, ...options };` copies both into a fresh object, later keys winning.",
      ],
    },
    {
      id: "scope-review-shared-profile",
      type: "review",
      title: "The AI's profile builder hands out admin",
      request: "Write a helper for our Express API that turns a user record into the profile we send to the client.",
      prompt:
        "An AI wrote `buildProfile`. Its own tests pass. In production one server process handles requests from **many** users, one after another. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "where each call's data lives, and how long it lives" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "profile.js",
      starter: `// Reuse one object so we don't allocate on every request.
const profile = {};

function buildProfile(user) {
  profile.name = user.name;
  if (user.isAdmin) profile.isAdmin = true;
  return profile;
}

module.exports = buildProfile;
`,
      happyTests: `const buildProfile = require("./profile");

test("copies the name", () => {
  expect(buildProfile({ name: "Ana" }).name).toBe("Ana");
});

test("marks admins", () => {
  expect(buildProfile({ name: "Root", isAdmin: true }).isAdmin).toBe(true);
});
`,
      tests: `const buildProfile = require("./profile");

test("a normal user after an admin is not an admin", () => {
  buildProfile({ name: "Root", isAdmin: true });
  expect(buildProfile({ name: "Ana" }).isAdmin).toBe(undefined);
});

test("two profiles are separate objects", () => {
  const a = buildProfile({ name: "Ana" });
  const b = buildProfile({ name: "Ben" });
  expect([a.name, b.name]).toEqual(["Ana", "Ben"]);
});
`,
      solution: `function buildProfile(user) {
  const profile = { name: user.name };
  if (user.isAdmin) profile.isAdmin = true;
  return profile;
}

module.exports = buildProfile;
`,
      testFile: "profile.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const buildProfile = require("./profile");

test("one user's profile never carries another user's data", () => {
  // your test here
});
`,
      proofTest: `const buildProfile = require("./profile");

test("one user's profile never carries another user's data", () => {
  buildProfile({ name: "Root", isAdmin: true });
  expect(buildProfile({ name: "Ana" }).isAdmin).toBe(undefined);
});
`,
      risk: "security",
      riskNote:
        "`profile` lives in module scope, so every request shares ONE object. After any admin is served, `isAdmin` stays set and every later user is sent an admin profile. Declare the object inside the function so each call gets its own.",
      hints: [
        "Where is `profile` declared, and how many of it exist while the server runs?",
        "Build an admin profile, then a normal user's. What does the second one say about `isAdmin`?",
        "Move `const profile = { name: user.name };` inside `buildProfile`, so each call starts clean.",
      ],
    },
  ],
};
