// Lab for the javascript-3 lesson "Object literals and property descriptors".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// The runner is in strict mode, so writing to a frozen property throws.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "descriptors-fix-shallow-freeze",
      type: "fix",
      title: "The frozen settings that still changed",
      prompt:
        "`lockSettings` freezes the app's settings so no plugin can change them. A plugin just changed `theme.color` anyway, and nothing complained. Find out what `Object.freeze` actually freezes, then fix `lockSettings` so nested objects are locked too.",
      goals: ["Top-level settings can't change", "Nested settings can't change either", "Returns the same object", "Name the bug in one line"],
      file: "settings.js",
      starter: `function lockSettings(settings) {
  return Object.freeze(settings);
}

module.exports = lockSettings;
`,
      tests: `const lockSettings = require("./settings");

const make = () => ({ lang: "en", theme: { color: "dark", font: { size: 14 } } });

test("top level is locked", () => {
  const settings = lockSettings(make());
  expect(() => {
    settings.lang = "fr";
  }).toThrow();
});

test("nested objects are locked", () => {
  const settings = lockSettings(make());
  expect(() => {
    settings.theme.color = "light";
  }).toThrow();
});

test("deeply nested objects are locked", () => {
  const settings = lockSettings(make());
  expect(() => {
    settings.theme.font.size = 99;
  }).toThrow();
});

test("returns the same object", () => {
  const settings = make();
  expect(lockSettings(settings) === settings).toBe(true);
});
`,
      solution: `function lockSettings(settings) {
  for (const value of Object.values(settings)) {
    if (value && typeof value === "object") lockSettings(value);
  }
  return Object.freeze(settings);
}

module.exports = lockSettings;
`,
      cause:
        "`Object.freeze` is shallow: it makes the object's OWN properties read-only, but a property that holds an object only stops being reassigned; the inner object stays writable. Freeze every nested object too (a deep freeze).",
      hints: [
        "After freezing, can you replace `settings.theme`? Can you change something INSIDE it?",
        "`Object.freeze` only locks one level. `settings.theme` points at an object that was never frozen.",
        "Walk `Object.values(settings)`, call `lockSettings` on every object value, then freeze `settings` itself.",
      ],
    },
    {
      id: "descriptors-write-temperature",
      type: "write",
      title: "A temperature with a Fahrenheit view",
      prompt:
        "Write `makeTemperature(celsius)`. It returns an object with a `celsius` property and a `fahrenheit` **accessor**: reading it converts (`c * 9 / 5 + 32`), and setting it updates `celsius`. There's only one stored value, so the two can never disagree.",
      goals: ["`celsius` holds the value", "Reading `fahrenheit` converts", "Setting `fahrenheit` updates `celsius`", "Only `celsius` is stored"],
      file: "temperature.js",
      starter: `function makeTemperature(celsius) {
  // your code here
}

module.exports = makeTemperature;
`,
      tests: `const makeTemperature = require("./temperature");

test("reads Celsius", () => {
  expect(makeTemperature(20).celsius).toBe(20);
});

test("reads Fahrenheit", () => {
  expect(makeTemperature(100).fahrenheit).toBe(212);
});

test("setting Fahrenheit updates Celsius", () => {
  const t = makeTemperature(0);
  t.fahrenheit = 212;
  expect(t.celsius).toBe(100);
});

test("Fahrenheit is an accessor, not a stored value", () => {
  const t = makeTemperature(0);
  const descriptor = Object.getOwnPropertyDescriptor(t, "fahrenheit");
  expect([typeof descriptor.get, typeof descriptor.set, "value" in descriptor]).toEqual(["function", "function", false]);
});
`,
      solution: `function makeTemperature(celsius) {
  return {
    celsius,
    get fahrenheit() {
      return (this.celsius * 9) / 5 + 32;
    },
    set fahrenheit(f) {
      this.celsius = ((f - 32) * 5) / 9;
    },
  };
}

module.exports = makeTemperature;
`,
      hints: [
        "Store Celsius only. Fahrenheit is computed every time it's read.",
        "An object literal can define `get fahrenheit() { ... }` and `set fahrenheit(f) { ... }`.",
        "The getter returns `this.celsius * 9 / 5 + 32`; the setter sets `this.celsius = (f - 32) * 5 / 9`.",
      ],
    },
    {
      id: "descriptors-review-hidden-password",
      type: "review",
      title: "The AI hides the password instead of removing it",
      request: "Write `toPublicUser(user)` for our API: it returns the user without the password hash, so we never leak it.",
      prompt:
        "An AI wrote `toPublicUser`. It makes `passwordHash` non-enumerable, so it disappears from `JSON.stringify` and `Object.keys`, and its tests pass. The returned object is also passed to templates, loggers and other serializers. Is the hash actually gone?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what `enumerable: false` hides, and what it doesn't" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "publicUser.js",
      starter: `function toPublicUser(user) {
  const copy = { ...user };
  Object.defineProperty(copy, "passwordHash", { enumerable: false });
  return copy;
}

module.exports = toPublicUser;
`,
      happyTests: `const toPublicUser = require("./publicUser");

const user = { id: 1, email: "ana@example.com", passwordHash: "$2b$10$abc" };

test("JSON doesn't include the hash", () => {
  expect(JSON.stringify(toPublicUser(user))).toBe('{"id":1,"email":"ana@example.com"}');
});

test("keys don't include the hash", () => {
  expect(Object.keys(toPublicUser(user))).toEqual(["id", "email"]);
});
`,
      tests: `const toPublicUser = require("./publicUser");

const user = { id: 1, email: "ana@example.com", passwordHash: "$2b$10$abc" };

test("the hash can't be read at all", () => {
  expect(toPublicUser(user).passwordHash).toBe(undefined);
});

test("the hash isn't a property, hidden or not", () => {
  expect(Object.getOwnPropertyNames(toPublicUser(user))).toEqual(["id", "email"]);
});

test("the original user is unchanged", () => {
  const original = { ...user };
  toPublicUser(original);
  expect(original.passwordHash).toBe("$2b$10$abc");
});
`,
      solution: `function toPublicUser(user) {
  const { passwordHash, ...publicUser } = user;
  return publicUser;
}

module.exports = toPublicUser;
`,
      testFile: "publicUser.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const toPublicUser = require("./publicUser");

test("the password hash is really gone", () => {
  // your test here
});
`,
      proofTest: `const toPublicUser = require("./publicUser");

test("the password hash is really gone", () => {
  const user = { id: 1, email: "ana@example.com", passwordHash: "$2b$10$abc" };
  expect(toPublicUser(user).passwordHash).toBe(undefined);
});
`,
      risk: "security",
      riskNote:
        "`enumerable: false` only hides a property from enumeration (`Object.keys`, `for...in`, `JSON.stringify`). It's still on the object: `user.passwordHash`, `Object.getOwnPropertyNames` and any template or serializer that reads it get the hash. Don't hide secrets, leave them out: build a new object without the field.",
      hints: [
        "After `toPublicUser`, what does `result.passwordHash` return?",
        "Non-enumerable properties still exist. Read the field directly and check it's `undefined`.",
        "Destructure it away: `const { passwordHash, ...publicUser } = user; return publicUser;`.",
      ],
    },
  ],
};
