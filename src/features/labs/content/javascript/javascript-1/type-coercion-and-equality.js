// Lab for the javascript-1 lesson "Type coercion and equality".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "coercion-fix-zero-volume",
      type: "fix",
      title: "Muted players come back at full volume",
      prompt:
        "A video player loads saved settings. If a setting is missing it falls back to a default. But a user who **muted** the player (volume `0`) gets volume `50` every time they reload. Find out why `0` is treated as missing, then fix `loadSettings`.",
      goals: ["A saved volume of 0 stays 0", "A missing volume still defaults to 50", "Name the bug in one line"],
      file: "settings.js",
      starter: `function loadSettings(saved) {
  return {
    volume: saved.volume || 50,
    speed: saved.speed || 1,
  };
}

module.exports = loadSettings;
`,
      tests: `const loadSettings = require("./settings");

test("missing settings use the defaults", () => {
  expect(loadSettings({})).toEqual({ volume: 50, speed: 1 });
});

test("a muted player stays muted", () => {
  expect(loadSettings({ volume: 0 }).volume).toBe(0);
});

test("saved values are kept", () => {
  expect(loadSettings({ volume: 20, speed: 2 })).toEqual({ volume: 20, speed: 2 });
});
`,
      solution: `function loadSettings(saved) {
  return {
    volume: saved.volume ?? 50,
    speed: saved.speed ?? 1,
  };
}

module.exports = loadSettings;
`,
      cause:
        "`||` falls back on any FALSY value, and `0` is falsy, so a muted volume is replaced by 50. `??` only falls back on `null` or `undefined`, which is what \"missing\" actually means.",
      hints: [
        "Which values make `x || 50` return 50?",
        "`0` is falsy, so `0 || 50` is 50. You want a fallback only when the value is missing.",
        "Use `saved.volume ?? 50`: the nullish operator only replaces `null` and `undefined`.",
      ],
    },
    {
      id: "coercion-write-parse-quantity",
      type: "write",
      title: "Read a quantity from a form field",
      prompt:
        "Form fields are always strings. Write `parseQuantity(text)`: it returns a whole number for input like `\"3\"` or `\" 4 \"`, and `null` for anything that isn't a whole number: `\"\"`, `\"   \"`, `\"abc\"`, `\"2.5\"`. Careful: `Number(\"\")` is `0`, not an error.",
      goals: ["`\"3\"` gives 3", "Spaces around the number are fine", "Empty or blank input gives null", "Text and decimals give null"],
      file: "quantity.js",
      starter: `function parseQuantity(text) {
  // your code here
}

module.exports = parseQuantity;
`,
      tests: `const parseQuantity = require("./quantity");

test("a plain number", () => {
  expect(parseQuantity("3")).toBe(3);
});

test("spaces around it", () => {
  expect(parseQuantity(" 4 ")).toBe(4);
});

test("empty and blank are null, not 0", () => {
  expect([parseQuantity(""), parseQuantity("   ")]).toEqual([null, null]);
});

test("text and decimals are null", () => {
  expect([parseQuantity("abc"), parseQuantity("2.5"), parseQuantity("3 apples")]).toEqual([null, null, null]);
});
`,
      solution: `function parseQuantity(text) {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  return Number.isInteger(n) ? n : null;
}

module.exports = parseQuantity;
`,
      hints: [
        "Convert explicitly, and check the empty case before converting.",
        "Trim first. If the result is `\"\"`, return null. Otherwise `Number(trimmed)` gives NaN for text.",
        "`Number.isInteger(n) ? n : null` rejects NaN and decimals in one check.",
      ],
    },
    {
      id: "coercion-review-loose-find",
      type: "review",
      title: "The AI's lookup finds the system account",
      request: "Write a function that finds a user by the id from the URL (`/users/:id`).",
      prompt:
        "An AI wrote `findUser`. URL params are strings and user ids are numbers, so it used `==` to compare them, and its tests pass. User `0` is the internal **system** account with full access. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which strings `==` treats as equal to 0" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "users.js",
      starter: `const USERS = [
  { id: 0, name: "system" },
  { id: 1, name: "Ana" },
  { id: 2, name: "Ben" },
];

function findUser(id) {
  return USERS.find((user) => user.id == id);
}

module.exports = findUser;
`,
      happyTests: `const findUser = require("./users");

test("finds a user by the id string from the URL", () => {
  expect(findUser("2").name).toBe("Ben");
});

test("an unknown id finds nobody", () => {
  expect(findUser("99")).toBe(undefined);
});
`,
      tests: `const findUser = require("./users");

test("an empty id finds nobody", () => {
  expect(findUser("")).toBe(undefined);
});

test("a blank id finds nobody", () => {
  expect(findUser("  ")).toBe(undefined);
});

test("real ids still work", () => {
  expect([findUser("0").name, findUser("1").name]).toEqual(["system", "Ana"]);
});
`,
      solution: `const USERS = [
  { id: 0, name: "system" },
  { id: 1, name: "Ana" },
  { id: 2, name: "Ben" },
];

function findUser(id) {
  if (!/^\\d+$/.test(id)) return undefined;
  const wanted = Number(id);
  return USERS.find((user) => user.id === wanted);
}

module.exports = findUser;
`,
      testFile: "users.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const findUser = require("./users");

test("a missing id never matches a user", () => {
  // your test here
});
`,
      proofTest: `const findUser = require("./users");

test("a missing id never matches a user", () => {
  expect(findUser("")).toBe(undefined);
});
`,
      risk: "security",
      riskNote:
        "`==` converts the string to a number, and `Number(\"\")` and `Number(\"  \")` are both 0, so an empty or blank id matches the system account (`0 == \"\"` is true). Check that the id is digits, convert it once, and compare with `===`.",
      hints: [
        "What number does `\"\"` become when `==` compares it with a number?",
        "`0 == \"\"` is true. Call `findUser(\"\")` and look at who comes back.",
        "Reject ids that aren't digits (`/^\\d+$/`), then `Number(id)` and compare with `===`.",
      ],
    },
  ],
};
