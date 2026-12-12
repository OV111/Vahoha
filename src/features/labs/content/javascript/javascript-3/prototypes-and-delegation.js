// Lab for the javascript-3 lesson "The prototype chain and delegation".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// The review's tests pollute Object.prototype on purpose, then clean up, so
// a failing run can't leak into other tests.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "prototypes-fix-word-count",
      type: "fix",
      title: "The word counter that breaks on \"constructor\"",
      prompt:
        "`countWords` counts how often each word appears. It works on most text, but on a JavaScript tutorial, the count for `constructor` comes out as a long string of code instead of a number. Find out where that value comes from, then fix it.",
      goals: ["Counts ordinary words", "Counts words like `constructor` and `toString` correctly", "Name the bug in one line"],
      file: "words.js",
      starter: `function countWords(text) {
  const counts = {};
  for (const word of text.split(" ")) {
    counts[word] = (counts[word] || 0) + 1;
  }
  return counts;
}

module.exports = countWords;
`,
      tests: `const countWords = require("./words");

test("ordinary words", () => {
  const counts = countWords("the cat and the hat");
  expect([counts.the, counts.cat]).toEqual([2, 1]);
});

test("constructor is just a word", () => {
  expect(countWords("constructor constructor").constructor).toBe(2);
});

test("toString is just a word", () => {
  expect(countWords("toString").toString).toBe(1);
});
`,
      solution: `function countWords(text) {
  // No prototype, so no inherited keys like "constructor" to collide with.
  const counts = Object.create(null);
  for (const word of text.split(" ")) {
    counts[word] = (counts[word] || 0) + 1;
  }
  return counts;
}

module.exports = countWords;
`,
      cause:
        "`{}` delegates to `Object.prototype`, so `counts.constructor` is found up the chain: it's the `Object` function, which is truthy, and `function + 1` concatenates into a string. `Object.create(null)` makes an object with no prototype, so only the words you add are there. A `Map` works too.",
      hints: [
        "Before counting anything, what is `({}).constructor`?",
        "A plain `{}` inherits from `Object.prototype`. `counts[\"constructor\"]` finds the inherited function.",
        "Start from `Object.create(null)`: an object with no prototype has no inherited keys.",
      ],
    },
    {
      id: "prototypes-write-delegation",
      type: "write",
      title: "Share methods through a prototype",
      prompt:
        "Write `createAnimal(name, sound)`. Each animal stores only its **own data** (`name` and `sound`). The `speak()` method lives once in a shared prototype object, `animalMethods`, and every animal delegates to it with `Object.create`. `speak()` returns `\"<name> says <sound>\"`.",
      goals: ["`speak()` works", "Each animal owns only name and sound", "All animals share one `speak`", "Changing the prototype reaches every animal"],
      file: "animal.js",
      starter: `const animalMethods = {
  speak() {
    // your code here
  },
};

function createAnimal(name, sound) {
  // your code here
}

module.exports = { createAnimal, animalMethods };
`,
      tests: `const { createAnimal, animalMethods } = require("./animal");

test("speak", () => {
  expect(createAnimal("Rex", "woof").speak()).toBe("Rex says woof");
});

test("owns only its data", () => {
  expect(Object.keys(createAnimal("Rex", "woof"))).toEqual(["name", "sound"]);
});

test("delegates to animalMethods", () => {
  expect(Object.getPrototypeOf(createAnimal("Rex", "woof")) === animalMethods).toBe(true);
});

test("two animals share one speak", () => {
  const a = createAnimal("Rex", "woof");
  const b = createAnimal("Tom", "meow");
  expect(a.speak === b.speak).toBe(true);
});
`,
      solution: `const animalMethods = {
  speak() {
    return this.name + " says " + this.sound;
  },
};

function createAnimal(name, sound) {
  const animal = Object.create(animalMethods);
  animal.name = name;
  animal.sound = sound;
  return animal;
}

module.exports = { createAnimal, animalMethods };
`,
      hints: [
        "`Object.create(proto)` makes a new object whose prototype is `proto`.",
        "Create the animal from `animalMethods`, then add `name` and `sound` as its own properties.",
        "`speak` uses `this`: `return this.name + \" says \" + this.sound;`.",
      ],
    },
    {
      id: "prototypes-review-merge-pollution",
      type: "review",
      title: "The AI's merge makes everyone an admin",
      request: "Write `deepMerge(target, source)` so we can merge the user's saved preferences (parsed from JSON) into the defaults.",
      prompt:
        "An AI wrote a recursive `deepMerge`. Its tests pass. The `source` comes from `JSON.parse` on a request body, so an attacker controls every key, including `\"__proto__\"`. Elsewhere, the app checks `if (user.isAdmin)`. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what `target[\"__proto__\"]` points at" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "merge.js",
      starter: `function deepMerge(target, source) {
  for (const key in source) {
    const value = source[key];
    if (value && typeof value === "object") {
      if (!target[key]) target[key] = {};
      deepMerge(target[key], value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

module.exports = deepMerge;
`,
      happyTests: `const deepMerge = require("./merge");

test("merges nested preferences", () => {
  const defaults = { theme: { color: "dark", size: 14 }, lang: "en" };
  expect(deepMerge(defaults, { theme: { size: 16 } })).toEqual({ theme: { color: "dark", size: 16 }, lang: "en" });
});

test("adds new keys", () => {
  expect(deepMerge({}, { lang: "fr" })).toEqual({ lang: "fr" });
});
`,
      tests: `const deepMerge = require("./merge");

test("a __proto__ key can't reach Object.prototype", () => {
  try {
    deepMerge({}, JSON.parse('{"__proto__": {"labPolluted": true}}'));
    expect(({}).labPolluted).toBe(undefined);
  } finally {
    delete Object.prototype.labPolluted;
  }
});

test("a constructor.prototype path can't reach it either", () => {
  try {
    deepMerge({}, JSON.parse('{"constructor": {"prototype": {"labPolluted": true}}}'));
    expect(({}).labPolluted).toBe(undefined);
  } finally {
    delete Object.prototype.labPolluted;
  }
});

test("normal merging still works", () => {
  expect(deepMerge({ a: { b: 1 } }, { a: { c: 2 } })).toEqual({ a: { b: 1, c: 2 } });
});
`,
      solution: `const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function deepMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (UNSAFE_KEYS.has(key)) continue;
    const value = source[key];
    if (value && typeof value === "object") {
      if (!Object.hasOwn(target, key)) target[key] = {};
      deepMerge(target[key], value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

module.exports = deepMerge;
`,
      testFile: "merge.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
// If you add something to Object.prototype, delete it in a finally block.
const deepMerge = require("./merge");

test("untrusted JSON can't change every object", () => {
  // your test here
});
`,
      proofTest: `const deepMerge = require("./merge");

test("untrusted JSON can't change every object", () => {
  try {
    deepMerge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
    expect(({}).isAdmin).toBe(undefined);
  } finally {
    delete Object.prototype.isAdmin;
  }
});
`,
      risk: "security",
      riskNote:
        "`JSON.parse` creates a real own key called `__proto__`. When the merge reads `target[\"__proto__\"]`, it gets `Object.prototype` itself and writes the attacker's fields into it: prototype pollution. From then on EVERY object in the process inherits `isAdmin: true`. Skip `__proto__`, `constructor` and `prototype`, and only follow the target's own keys.",
      hints: [
        "For a plain object, what is `target[\"__proto__\"]`?",
        "Merge `JSON.parse('{\"__proto__\": {\"isAdmin\": true}}')` into `{}`, then check `({}).isAdmin`. Clean up in a `finally`.",
        "Skip the keys `__proto__`, `constructor` and `prototype`, and only recurse into the target's OWN properties (`Object.hasOwn`).",
      ],
    },
  ],
};
