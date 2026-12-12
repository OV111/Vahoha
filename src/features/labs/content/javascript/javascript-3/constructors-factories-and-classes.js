// Lab for the javascript-3 lesson "Object.create and constructor functions".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// The runner is in strict mode, so a constructor called without `new` throws.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "constructors-fix-missing-new",
      type: "fix",
      title: "The timers that were never created",
      prompt:
        "`startTimers` creates one `Timer` per label. It throws `Cannot set properties of undefined (setting 'label')`. Find out what `this` is when `Timer` runs here, then fix it so every label gets a real `Timer`.",
      goals: ["Every label gets a timer", "Each timer is a `Timer` instance", "Timers share `elapsed` from the prototype", "Name the bug in one line"],
      file: "timers.js",
      starter: `function Timer(label) {
  this.label = label;
  this.startedAt = 0;
}

Timer.prototype.elapsed = function (now) {
  return now - this.startedAt;
};

function startTimers(labels) {
  return labels.map((label) => Timer(label));
}

module.exports = { Timer, startTimers };
`,
      tests: `const { Timer, startTimers } = require("./timers");

test("one timer per label", () => {
  expect(startTimers(["build", "test"]).map((t) => t.label)).toEqual(["build", "test"]);
});

test("they are Timer instances", () => {
  expect(startTimers(["build"])[0] instanceof Timer).toBe(true);
});

test("they share elapsed", () => {
  expect(startTimers(["build"])[0].elapsed(500)).toBe(500);
});
`,
      solution: `function Timer(label) {
  this.label = label;
  this.startedAt = 0;
}

Timer.prototype.elapsed = function (now) {
  return now - this.startedAt;
};

function startTimers(labels) {
  return labels.map((label) => new Timer(label));
}

module.exports = { Timer, startTimers };
`,
      cause:
        "Without `new`, `Timer(label)` is a plain function call: in strict mode `this` is `undefined`, so `this.label = ...` throws, and nothing links an object to `Timer.prototype`. `new` creates the object, links its prototype, binds `this` to it and returns it.",
      hints: [
        "What are the four things `new` does that a plain call doesn't?",
        "Called without `new`, `this` inside `Timer` is `undefined` in strict mode.",
        "Call it as a constructor: `labels.map((label) => new Timer(label))`.",
      ],
    },
    {
      id: "constructors-write-construct",
      type: "write",
      title: "Write new yourself",
      prompt:
        "Write `construct(Ctor, ...args)`: it does what `new Ctor(...args)` does, without using `new`. Create an object linked to `Ctor.prototype`, run `Ctor` with `this` set to it, and return it, unless `Ctor` returned an object of its own, in which case return that.",
      goals: ["The result is linked to `Ctor.prototype`", "The constructor runs with `this` set to it", "An object returned by `Ctor` wins", "A primitive return value is ignored"],
      file: "construct.js",
      starter: `function construct(Ctor, ...args) {
  // your code here (without using \`new\`)
}

module.exports = construct;
`,
      tests: `const construct = require("./construct");

function Point(x, y) {
  this.x = x;
  this.y = y;
}
Point.prototype.sum = function () {
  return this.x + this.y;
};

test("runs the constructor", () => {
  expect(construct(Point, 1, 2)).toEqual({ x: 1, y: 2 });
});

test("links the prototype", () => {
  const p = construct(Point, 1, 2);
  expect([p instanceof Point, p.sum()]).toEqual([true, 3]);
});

test("an object returned by the constructor wins", () => {
  function Weird() {
    this.a = 1;
    return { b: 2 };
  }
  expect(construct(Weird)).toEqual({ b: 2 });
});

test("a primitive return value is ignored", () => {
  function Counter() {
    this.n = 0;
    return 42;
  }
  expect(construct(Counter)).toEqual({ n: 0 });
});
`,
      solution: `function construct(Ctor, ...args) {
  const obj = Object.create(Ctor.prototype);
  const result = Ctor.apply(obj, args);
  const isObject = result !== null && (typeof result === "object" || typeof result === "function");
  return isObject ? result : obj;
}

module.exports = construct;
`,
      hints: [
        "Step one is `Object.create(Ctor.prototype)`. What sets `this` for step two?",
        "`Ctor.apply(obj, args)` runs the constructor with `this === obj` and gives you its return value.",
        "Return that value only if it's an object (and not null); otherwise return `obj`.",
      ],
    },
    {
      id: "constructors-review-methods-per-instance",
      type: "review",
      title: "The AI's points each carry their own methods",
      request: "Write a Point type for our map: x, y, and a distanceTo(other) method. The map shows about 100,000 markers.",
      prompt:
        "An AI wrote a `Point` constructor. It works and its tests pass. With 100,000 points on the map, memory matters. Look at **where** the method lives. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "how many copies of `distanceTo` exist" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "point.js",
      starter: `function Point(x, y) {
  this.x = x;
  this.y = y;
  this.distanceTo = function (other) {
    return Math.hypot(other.x - this.x, other.y - this.y);
  };
}

module.exports = Point;
`,
      happyTests: `const Point = require("./point");

test("stores the coordinates", () => {
  const p = new Point(3, 4);
  expect([p.x, p.y]).toEqual([3, 4]);
});

test("measures distance", () => {
  expect(new Point(0, 0).distanceTo(new Point(3, 4))).toBe(5);
});
`,
      tests: `const Point = require("./point");

test("all points share one distanceTo", () => {
  expect(new Point(0, 0).distanceTo === new Point(1, 1).distanceTo).toBe(true);
});

test("a point owns only its data", () => {
  expect(Object.keys(new Point(1, 2))).toEqual(["x", "y"]);
});

test("still measures distance", () => {
  expect(new Point(1, 1).distanceTo(new Point(4, 5))).toBe(5);
});
`,
      solution: `function Point(x, y) {
  this.x = x;
  this.y = y;
}

Point.prototype.distanceTo = function (other) {
  return Math.hypot(other.x - this.x, other.y - this.y);
};

module.exports = Point;
`,
      testFile: "point.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const Point = require("./point");

test("points don't each carry a copy of the method", () => {
  // your test here
});
`,
      proofTest: `const Point = require("./point");

test("points don't each carry a copy of the method", () => {
  expect(new Point(0, 0).distanceTo === new Point(1, 1).distanceTo).toBe(true);
});
`,
      risk: "performance",
      riskNote:
        "Assigning `this.distanceTo = function ...` inside the constructor creates a NEW function object for every point: 100,000 markers means 100,000 identical copies in memory, plus more garbage to collect. Put the method on `Point.prototype` once and every point finds it by delegation.",
      hints: [
        "Make two points. Is `a.distanceTo === b.distanceTo`?",
        "Every `new Point` runs the constructor, and the constructor creates a new function each time.",
        "Move the method to `Point.prototype.distanceTo = function (other) { ... };` outside the constructor.",
      ],
    },
  ],
};
