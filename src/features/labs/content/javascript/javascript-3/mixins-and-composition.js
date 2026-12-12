// Lab for the javascript-3 lesson "Mixins and composition".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "mixins-fix-shared-array",
      type: "fix",
      title: "Every store hears every other store",
      prompt:
        "Stores get `subscribe` and `notify` from the `Observable` mixin. Subscribing to the **cart** store now also fires when the **user** store notifies. Find out what `Object.assign` copied for `listeners`, then fix `createStore`.",
      goals: ["A store notifies its own subscribers", "Stores never share subscribers", "Name the bug in one line"],
      file: "store.js",
      starter: `const Observable = {
  listeners: [],
  subscribe(fn) {
    this.listeners.push(fn);
  },
  notify(value) {
    this.listeners.forEach((fn) => fn(value));
  },
};

function createStore(name) {
  return Object.assign({ name }, Observable);
}

module.exports = createStore;
`,
      tests: `const createStore = require("./store");

test("notifies its own subscribers", () => {
  const cart = createStore("cart");
  const fn = jest.fn();
  cart.subscribe(fn);
  cart.notify(1);
  expect(fn).toHaveBeenCalledWith(1);
});

test("stores don't share subscribers", () => {
  const cart = createStore("cart");
  const user = createStore("user");
  const onCart = jest.fn();
  cart.subscribe(onCart);
  user.notify("logged in");
  expect(onCart).toHaveBeenCalledTimes(0);
});
`,
      solution: `const Observable = {
  subscribe(fn) {
    this.listeners.push(fn);
  },
  notify(value) {
    this.listeners.forEach((fn) => fn(value));
  },
};

function createStore(name) {
  // State belongs to each store; the mixin only brings behavior.
  return Object.assign({ name, listeners: [] }, Observable);
}

module.exports = createStore;
`,
      cause:
        "`Object.assign` copies property VALUES, and the value of `listeners` is a reference to one array. Every store gets that same array, so every subscriber is in one shared list. A mixin should carry behavior only; give each store its own `listeners: []`.",
      hints: [
        "After two `createStore` calls, how many `listeners` arrays exist?",
        "`Object.assign` copies the reference to the mixin's array, not a new array.",
        "Remove `listeners` from the mixin and create it per store: `Object.assign({ name, listeners: [] }, Observable)`.",
      ],
    },
    {
      id: "mixins-write-class-mixin",
      type: "write",
      title: "A class mixin for timestamps",
      prompt:
        "Write `withTimestamps(Base)`, a **class mixin**: it returns a new class that extends `Base` and adds `touch(now)`, which sets `this.updatedAt = now`, and an `updatedAt` that starts as `null`. Instances must still be instances of `Base` and keep all of `Base`'s methods.",
      goals: ["The result extends Base", "Base's methods and constructor still work", "`updatedAt` starts as null", "`touch(now)` sets it"],
      file: "timestamps.js",
      starter: `function withTimestamps(Base) {
  // your code here
}

module.exports = withTimestamps;
`,
      tests: `const withTimestamps = require("./timestamps");

class Note {
  constructor(text) {
    this.text = text;
  }
  preview() {
    return this.text.slice(0, 3);
  }
}

test("keeps Base's constructor and methods", () => {
  const TimedNote = withTimestamps(Note);
  expect(new TimedNote("hello").preview()).toBe("hel");
});

test("is still an instance of Base", () => {
  const TimedNote = withTimestamps(Note);
  expect(new TimedNote("x") instanceof Note).toBe(true);
});

test("updatedAt starts as null", () => {
  const TimedNote = withTimestamps(Note);
  expect(new TimedNote("x").updatedAt).toBe(null);
});

test("touch sets updatedAt", () => {
  const TimedNote = withTimestamps(Note);
  const note = new TimedNote("x");
  note.touch(1700000000);
  expect(note.updatedAt).toBe(1700000000);
});
`,
      solution: `function withTimestamps(Base) {
  return class extends Base {
    updatedAt = null;

    touch(now) {
      this.updatedAt = now;
    }
  };
}

module.exports = withTimestamps;
`,
      hints: [
        "A class mixin is a function that takes a class and returns a class.",
        "`return class extends Base { ... }`: with no constructor, it passes arguments to `Base` for you.",
        "Inside it, a field `updatedAt = null;` and a method `touch(now) { this.updatedAt = now; }`.",
      ],
    },
    {
      id: "mixins-review-overwritten-tojson",
      type: "review",
      title: "The AI's mixin leaks password hashes",
      request: "Add a serialize() method to our User class. Reuse the Serializable mixin we already have.",
      prompt:
        "An AI mixed `Serializable` into `User.prototype` with `Object.assign`, and `serialize()` works: its tests pass. `User` already had a `toJSON` that hides the password hash, and the API sends serialized users to the browser. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which of User's methods the mixin replaced" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "user.js",
      starter: `const Serializable = {
  toJSON() {
    return { ...this };
  },
  serialize() {
    return JSON.stringify(this);
  },
};

class User {
  constructor(email, passwordHash) {
    this.email = email;
    this.passwordHash = passwordHash;
  }

  toJSON() {
    return { email: this.email };
  }
}

Object.assign(User.prototype, Serializable);

module.exports = { User, Serializable };
`,
      happyTests: `const { User } = require("./user");

test("serialize returns a string", () => {
  expect(typeof new User("ana@example.com", "hash").serialize()).toBe("string");
});

test("serialize includes the email", () => {
  expect(new User("ana@example.com", "hash").serialize()).toContain("ana@example.com");
});
`,
      tests: `const { User } = require("./user");

test("serialize never includes the password hash", () => {
  expect(new User("ana@example.com", "secret-hash").serialize()).toBe('{"email":"ana@example.com"}');
});

test("JSON.stringify still hides the hash", () => {
  expect(JSON.stringify(new User("ana@example.com", "secret-hash"))).toBe('{"email":"ana@example.com"}');
});
`,
      solution: `const Serializable = {
  toJSON() {
    return { ...this };
  },
  serialize() {
    return JSON.stringify(this);
  },
};

class User {
  constructor(email, passwordHash) {
    this.email = email;
    this.passwordHash = passwordHash;
  }

  toJSON() {
    return { email: this.email };
  }
}

// Only add what User doesn't already define: a mixin must not replace a
// class's own methods.
for (const [name, method] of Object.entries(Serializable)) {
  if (!Object.hasOwn(User.prototype, name)) User.prototype[name] = method;
}

module.exports = { User, Serializable };
`,
      testFile: "user.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const { User } = require("./user");

test("a serialized user doesn't contain the password hash", () => {
  // your test here
});
`,
      proofTest: `const { User } = require("./user");

test("a serialized user doesn't contain the password hash", () => {
  expect(new User("ana@example.com", "secret-hash").serialize()).toBe('{"email":"ana@example.com"}');
});
`,
      risk: "security",
      riskNote:
        "`Object.assign(User.prototype, Serializable)` copies EVERY mixin method, so the mixin's `toJSON` silently overwrote `User`'s own `toJSON`, the one that hid the password hash. Now every serialized user, and every `JSON.stringify(user)`, sends the hash to the browser. Only copy the methods the class doesn't already define.",
      hints: [
        "Which method names do `Serializable` and `User` both define?",
        "`JSON.stringify` calls `toJSON`. Serialize a user and look for the hash in the string.",
        "Copy only missing methods: loop `Object.entries(Serializable)` and skip names `User.prototype` already has.",
      ],
    },
  ],
};
