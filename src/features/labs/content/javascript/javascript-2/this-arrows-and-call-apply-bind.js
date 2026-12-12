// Lab for the javascript-2 lesson "this, arrow functions and binding".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// The runner is in strict mode, so a lost `this` is undefined and throws.
// javascript-3/this-binding-rules shares this lab: same topic.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "this-fix-callback-lost-this",
      type: "fix",
      title: "The cart that can't add a list",
      prompt:
        "`cart.add(item)` works. `cart.addAll(list)` throws `Cannot read properties of undefined (reading 'add')`. Find out what `this` is inside the `forEach` callback, then fix `addAll`.",
      goals: ["`add` still works", "`addAll` adds every item", "Name the bug in one line"],
      file: "cart.js",
      starter: `function makeCart() {
  return {
    items: [],
    add(item) {
      this.items.push(item);
    },
    addAll(list) {
      list.forEach(function (item) {
        this.add(item);
      });
    },
  };
}

module.exports = makeCart;
`,
      tests: `const makeCart = require("./cart");

test("add", () => {
  const cart = makeCart();
  cart.add("tea");
  expect(cart.items).toEqual(["tea"]);
});

test("addAll", () => {
  const cart = makeCart();
  cart.addAll(["tea", "cake"]);
  expect(cart.items).toEqual(["tea", "cake"]);
});
`,
      solution: `function makeCart() {
  return {
    items: [],
    add(item) {
      this.items.push(item);
    },
    addAll(list) {
      list.forEach((item) => {
        this.add(item);
      });
    },
  };
}

module.exports = makeCart;
`,
      cause:
        "`this` is decided by how a function is CALLED. `forEach` calls the `function` callback as a plain function, so in strict mode its `this` is `undefined`. An arrow function has no `this` of its own and uses the one from `addAll`, which is the cart.",
      hints: [
        "Who calls the callback inside `forEach`, and how?",
        "A plain `function` callback gets its own `this`, here `undefined`. You want `addAll`'s `this`.",
        "Make the callback an arrow function: `list.forEach((item) => { this.add(item); });`.",
      ],
    },
    {
      id: "this-write-bind-all",
      type: "write",
      title: "Methods you can pass around",
      prompt:
        "Passing `user.greet` as a callback loses `this`. Write `bindAll(obj, ...names)`: for each method name, replace `obj[name]` with a version bound to `obj`, then return `obj`. A method you pulled off the object must still work.",
      goals: ["Detached methods keep their object", "Only the named methods change", "Returns the same object"],
      file: "bindAll.js",
      starter: `function bindAll(obj, ...names) {
  // your code here
}

module.exports = bindAll;
`,
      tests: `const bindAll = require("./bindAll");

const makeUser = () => ({
  name: "Ana",
  greet() {
    return "Hi, " + this.name;
  },
  shout() {
    return this.name.toUpperCase();
  },
});

test("a detached method keeps its object", () => {
  const user = bindAll(makeUser(), "greet");
  const greet = user.greet;
  expect(greet()).toBe("Hi, Ana");
});

test("several names", () => {
  const user = bindAll(makeUser(), "greet", "shout");
  const { shout } = user;
  expect(shout()).toBe("ANA");
});

test("returns the same object", () => {
  const user = makeUser();
  expect(bindAll(user, "greet") === user).toBe(true);
});

test("methods that weren't named are left alone", () => {
  const user = makeUser();
  const before = user.shout;
  bindAll(user, "greet");
  expect(user.shout === before).toBe(true);
});
`,
      solution: `function bindAll(obj, ...names) {
  for (const name of names) {
    obj[name] = obj[name].bind(obj);
  }
  return obj;
}

module.exports = bindAll;
`,
      hints: [
        "Which built-in method returns a copy of a function with `this` fixed?",
        "`fn.bind(obj)` returns a new function whose `this` is always `obj`.",
        "Loop the names: `obj[name] = obj[name].bind(obj);`, then `return obj;`.",
      ],
    },
    {
      id: "this-review-bound-listener",
      type: "review",
      title: "The AI's off() never removes anything",
      request: "Write a tiny event emitter for our dashboard widgets: on(fn, context), off(fn), emit(value).",
      prompt:
        "An AI wrote `createEmitter`. `on` binds each listener to its context so `this` works, and its tests pass. Widgets call `on` when they mount and `off` when they unmount, hundreds of times a session. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what `off` searches for, and what was stored" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "emitter.js",
      starter: `function createEmitter() {
  const listeners = [];
  return {
    on(fn, context) {
      listeners.push(fn.bind(context));
    },
    off(fn) {
      const index = listeners.indexOf(fn);
      if (index !== -1) listeners.splice(index, 1);
    },
    emit(value) {
      listeners.forEach((listener) => listener(value));
    },
    count() {
      return listeners.length;
    },
  };
}

module.exports = createEmitter;
`,
      happyTests: `const createEmitter = require("./emitter");

test("calls listeners with the value", () => {
  const emitter = createEmitter();
  const fn = jest.fn();
  emitter.on(fn);
  emitter.emit(5);
  expect(fn).toHaveBeenCalledWith(5);
});

test("listeners get their context as this", () => {
  const emitter = createEmitter();
  const widget = { seen: null };
  emitter.on(function (value) {
    this.seen = value;
  }, widget);
  emitter.emit("hi");
  expect(widget.seen).toBe("hi");
});
`,
      tests: `const createEmitter = require("./emitter");

test("off removes the listener", () => {
  const emitter = createEmitter();
  const fn = jest.fn();
  emitter.on(fn, {});
  emitter.off(fn);
  emitter.emit(1);
  expect(fn).toHaveBeenCalledTimes(0);
});

test("mounting and unmounting doesn't pile up listeners", () => {
  const emitter = createEmitter();
  const fn = () => {};
  for (let i = 0; i < 100; i++) {
    emitter.on(fn, {});
    emitter.off(fn);
  }
  expect(emitter.count()).toBe(0);
});
`,
      solution: `function createEmitter() {
  // Keep the original next to the bound copy: off() is given the original.
  const listeners = [];
  return {
    on(fn, context) {
      listeners.push({ fn, bound: fn.bind(context) });
    },
    off(fn) {
      const index = listeners.findIndex((l) => l.fn === fn);
      if (index !== -1) listeners.splice(index, 1);
    },
    emit(value) {
      listeners.forEach((l) => l.bound(value));
    },
    count() {
      return listeners.length;
    },
  };
}

module.exports = createEmitter;
`,
      testFile: "emitter.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const createEmitter = require("./emitter");

test("off stops a listener from being called", () => {
  // your test here
});
`,
      proofTest: `const createEmitter = require("./emitter");

test("off stops a listener from being called", () => {
  const emitter = createEmitter();
  const fn = jest.fn();
  emitter.on(fn, {});
  emitter.off(fn);
  emitter.emit(1);
  expect(fn).toHaveBeenCalledTimes(0);
});
`,
      risk: "performance",
      riskNote:
        "`bind` returns a NEW function, so the list holds a copy that is never `===` to the `fn` passed to `off`. `off` silently removes nothing: every unmounted widget keeps listening, keeps its memory alive, and runs on every emit, so the dashboard gets slower all session. Store the original alongside the bound copy and match on the original.",
      hints: [
        "Is `fn.bind(context) === fn`?",
        "`on` stores the bound copy, `off` searches for the original. Add a listener, remove it, emit, and check it wasn't called.",
        "Store `{ fn, bound }` pairs: emit calls `bound`, and `off` finds the pair whose `fn` matches.",
      ],
    },
  ],
};
