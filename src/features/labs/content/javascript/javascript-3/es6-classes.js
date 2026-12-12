// Lab for the javascript-3 lesson "ES6 class syntax".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "classes-fix-this-before-super",
      type: "fix",
      title: "The admin that can't be created",
      prompt:
        "`new Admin(\"Ana\")` throws `Must call super constructor in derived class before accessing 'this'`. Find out what a subclass constructor has to do first, then fix `Admin`.",
      goals: ["An admin has a name and the admin role", "It still inherits `describe` from `User`", "Name the bug in one line"],
      file: "users.js",
      starter: `class User {
  constructor(name) {
    this.name = name;
    this.role = "user";
  }

  describe() {
    return this.name + " (" + this.role + ")";
  }
}

class Admin extends User {
  constructor(name) {
    this.permissions = ["read", "write", "delete"];
    super(name);
    this.role = "admin";
  }
}

module.exports = { User, Admin };
`,
      tests: `const { User, Admin } = require("./users");

test("an admin has the admin role", () => {
  expect(new Admin("Ana").describe()).toBe("Ana (admin)");
});

test("an admin has permissions", () => {
  expect(new Admin("Ana").permissions).toEqual(["read", "write", "delete"]);
});

test("an admin is a User", () => {
  expect(new Admin("Ana") instanceof User).toBe(true);
});
`,
      solution: `class User {
  constructor(name) {
    this.name = name;
    this.role = "user";
  }

  describe() {
    return this.name + " (" + this.role + ")";
  }
}

class Admin extends User {
  constructor(name) {
    super(name);
    this.permissions = ["read", "write", "delete"];
    this.role = "admin";
  }
}

module.exports = { User, Admin };
`,
      cause:
        "In a derived class, the object is created by the PARENT constructor. Until `super()` runs, there is no `this` yet, so touching it throws. Call `super(name)` first, then set the subclass's own fields.",
      hints: [
        "In a class that `extends` another, who actually creates the object?",
        "`this` doesn't exist in a subclass constructor until `super(...)` has returned.",
        "Move `super(name);` to the first line of `Admin`'s constructor.",
      ],
    },
    {
      id: "classes-write-stack",
      type: "write",
      title: "Build a Stack class",
      prompt:
        "Write a `Stack` class with `push(item)`, `pop()`, `peek()` and a `size` **getter**. `pop()` and `peek()` on an empty stack throw an `Error` with the message `\"Stack is empty\"`. Every stack has its own items.",
      goals: ["push and pop are last-in, first-out", "peek doesn't remove", "`size` is a getter", "Empty pop/peek throw \"Stack is empty\""],
      file: "stack.js",
      starter: `class Stack {
  // your code here
}

module.exports = Stack;
`,
      tests: `const Stack = require("./stack");

test("last in, first out", () => {
  const s = new Stack();
  s.push(1);
  s.push(2);
  expect([s.pop(), s.pop()]).toEqual([2, 1]);
});

test("peek doesn't remove", () => {
  const s = new Stack();
  s.push("a");
  expect([s.peek(), s.size]).toEqual(["a", 1]);
});

test("empty stack throws", () => {
  const s = new Stack();
  expect(() => s.pop()).toThrow("Stack is empty");
  expect(() => s.peek()).toThrow("Stack is empty");
});

test("each stack has its own items", () => {
  const a = new Stack();
  const b = new Stack();
  a.push(1);
  expect([a.size, b.size]).toEqual([1, 0]);
});

test("size is a getter", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Stack.prototype, "size");
  expect(typeof descriptor.get).toBe("function");
});
`,
      solution: `class Stack {
  items = [];

  push(item) {
    this.items.push(item);
  }

  pop() {
    if (this.items.length === 0) throw new Error("Stack is empty");
    return this.items.pop();
  }

  peek() {
    if (this.items.length === 0) throw new Error("Stack is empty");
    return this.items[this.items.length - 1];
  }

  get size() {
    return this.items.length;
  }
}

module.exports = Stack;
`,
      hints: [
        "Each instance needs its own array: an instance field or the constructor.",
        "A class field `items = [];` runs once per `new Stack()`.",
        "Check `this.items.length === 0` and `throw new Error(\"Stack is empty\")` before popping or peeking; `get size()` returns the length.",
      ],
    },
    {
      id: "classes-review-shared-field",
      type: "review",
      title: "The AI's carts share their items",
      request: "Write a Cart class for our checkout service: add(item), items, and total().",
      prompt:
        "An AI wrote `Cart`. To \"avoid allocating\", every cart starts from one shared empty array, and its tests pass. The checkout service is one Node process serving many customers at once. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "how many arrays exist when there are two carts" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "cart.js",
      starter: `const EMPTY = [];

class Cart {
  items = EMPTY;

  add(item) {
    this.items.push(item);
  }

  total() {
    return this.items.reduce((sum, item) => sum + item.price, 0);
  }
}

module.exports = Cart;
`,
      happyTests: `const Cart = require("./cart");

test("adds items", () => {
  const cart = new Cart();
  cart.add({ name: "tea", price: 3 });
  expect(cart.items.map((i) => i.name)).toContain("tea");
});

test("totals the prices", () => {
  const cart = new Cart();
  const before = cart.total();
  cart.add({ name: "cake", price: 5 });
  expect(cart.total() - before).toBe(5);
});
`,
      tests: `const Cart = require("./cart");

test("a new cart is empty", () => {
  new Cart().add({ name: "tea", price: 3 });
  expect(new Cart().items).toEqual([]);
});

test("two customers' carts are separate", () => {
  const ana = new Cart();
  const ben = new Cart();
  ana.add({ name: "tea", price: 3 });
  expect([ana.total(), ben.total()]).toEqual([3, 0]);
});
`,
      solution: `class Cart {
  items = [];

  add(item) {
    this.items.push(item);
  }

  total() {
    return this.items.reduce((sum, item) => sum + item.price, 0);
  }
}

module.exports = Cart;
`,
      testFile: "cart.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const Cart = require("./cart");

test("one customer's items never show up in another's cart", () => {
  // your test here
});
`,
      proofTest: `const Cart = require("./cart");

test("one customer's items never show up in another's cart", () => {
  const ana = new Cart();
  const ben = new Cart();
  ana.add({ name: "tea", price: 3 });
  expect(ben.items).toEqual([]);
});
`,
      risk: "security",
      riskNote:
        "The field initializer runs per instance, but it assigns the SAME array (`EMPTY`) to every cart, and `push` mutates it. Every customer sees and pays for everyone else's items, which leaks what other people buy. Write `items = [];` so each cart gets its own array.",
      hints: [
        "How many arrays are there after `new Cart()` twice?",
        "Make two carts, add to one, and look at the other's items.",
        "Use `items = [];` in the class: the initializer runs for each new cart and creates a fresh array.",
      ],
    },
  ],
};
