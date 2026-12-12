// Lab for the javascript-3 lesson "Private fields and static members".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "private-fix-subclass-field",
      type: "fix",
      title: "The savings account that can't see its balance",
      prompt:
        "`SavingsAccount` adds interest to an `Account`'s balance. The file won't even load: `Private field '#balance' must be declared in an enclosing class`. Find out who can see a `#private` field, then fix it **without** making the balance writable from outside.",
      goals: ["The file loads", "Interest is added to the balance", "Nobody outside can set the balance directly", "Name the bug in one line"],
      file: "accounts.js",
      starter: `class Account {
  #balance = 0;

  deposit(amount) {
    this.#balance += amount;
  }

  get balance() {
    return this.#balance;
  }
}

class SavingsAccount extends Account {
  addInterest(rate) {
    this.#balance += this.#balance * rate;
  }
}

module.exports = { Account, SavingsAccount };
`,
      tests: `const { SavingsAccount } = require("./accounts");

test("deposits", () => {
  const account = new SavingsAccount();
  account.deposit(100);
  expect(account.balance).toBe(100);
});

test("adds interest", () => {
  const account = new SavingsAccount();
  account.deposit(100);
  account.addInterest(0.1);
  expect(account.balance).toBeCloseTo(110);
});

test("the balance can't be set from outside", () => {
  const account = new SavingsAccount();
  expect(() => {
    account.balance = 1000000;
  }).toThrow();
});
`,
      solution: `class Account {
  #balance = 0;

  deposit(amount) {
    this.#balance += amount;
  }

  get balance() {
    return this.#balance;
  }
}

class SavingsAccount extends Account {
  addInterest(rate) {
    this.deposit(this.balance * rate);
  }
}

module.exports = { Account, SavingsAccount };
`,
      cause:
        "A `#private` name only exists inside the class body that declares it, and subclasses are NOT inside it, so `SavingsAccount` can't mention `#balance` at all (it's a syntax error, so the file never loads). Go through the parent's public API instead: read `this.balance`, and add with `this.deposit(...)`.",
      hints: [
        "Which class body declares `#balance`, and is `SavingsAccount` inside it?",
        "Private fields aren't inherited by name. The subclass has to use what `Account` exposes.",
        "Write `addInterest` as `this.deposit(this.balance * rate);`.",
      ],
    },
    {
      id: "private-write-token",
      type: "write",
      title: "A token that can't be read or faked",
      prompt:
        "Write a `Token` class. The secret is stored in a private `#value` field. `masked()` returns `\"****\"` followed by the last 4 characters. A **static** `Token.isToken(x)` returns true only for real `Token` instances, using a brand check (`#value in x`), not by looking at public properties.",
      goals: ["The secret isn't a public property", "`masked()` shows only the last 4 characters", "`isToken` is true for real tokens", "`isToken` is false for look-alike objects"],
      file: "token.js",
      starter: `class Token {
  // your code here
}

module.exports = Token;
`,
      tests: `const Token = require("./token");

test("masks all but the last 4 characters", () => {
  expect(new Token("sk_live_12345678").masked()).toBe("****5678");
});

test("the secret isn't a public property", () => {
  const token = new Token("sk_live_12345678");
  expect([Object.keys(token).length, JSON.stringify(token)]).toEqual([0, "{}"]);
});

test("isToken is true for a real token", () => {
  expect(Token.isToken(new Token("abcd1234"))).toBe(true);
});

test("isToken is false for look-alikes", () => {
  expect([Token.isToken({ value: "abcd1234", masked: () => "****1234" }), Token.isToken(null)]).toEqual([false, false]);
});
`,
      solution: `class Token {
  #value;

  constructor(value) {
    this.#value = value;
  }

  masked() {
    return "****" + this.#value.slice(-4);
  }

  static isToken(x) {
    return typeof x === "object" && x !== null && #value in x;
  }
}

module.exports = Token;
`,
      hints: [
        "Declare `#value;` in the class body, then set it in the constructor.",
        "`this.#value.slice(-4)` gives the last 4 characters.",
        "In `static isToken(x)`, guard against non-objects first, then `return #value in x;`.",
      ],
    },
    {
      id: "private-review-forged-session",
      type: "review",
      title: "The AI's admin check trusts any object",
      request: "Write a Session class for our API with a static Session.isAdmin(session) check for admin-only routes.",
      prompt:
        "An AI wrote `Session`. It stores the role privately, but also copies it to a public `role` property, and `isAdmin` reads the public one. Its tests pass. Some routes build a session-like object from request data, and any code can change a public property. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what `isAdmin` actually trusts" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "session.js",
      starter: `class Session {
  #role;

  constructor(role) {
    this.#role = role;
    this.role = role;
  }

  static isAdmin(session) {
    return session.role === "admin";
  }
}

module.exports = Session;
`,
      happyTests: `const Session = require("./session");

test("an admin session is admin", () => {
  expect(Session.isAdmin(new Session("admin"))).toBe(true);
});

test("a user session isn't", () => {
  expect(Session.isAdmin(new Session("user"))).toBe(false);
});
`,
      tests: `const Session = require("./session");

test("a plain object can't pretend to be an admin session", () => {
  expect(Session.isAdmin({ role: "admin" })).toBe(false);
});

test("changing a public property doesn't promote a user", () => {
  const session = new Session("user");
  session.role = "admin";
  expect(Session.isAdmin(session)).toBe(false);
});

test("non-objects are not admins", () => {
  expect([Session.isAdmin(null), Session.isAdmin("admin")]).toEqual([false, false]);
});

test("real admins still pass", () => {
  expect(Session.isAdmin(new Session("admin"))).toBe(true);
});
`,
      solution: `class Session {
  #role;

  constructor(role) {
    this.#role = role;
  }

  static isAdmin(session) {
    // The brand check: only objects built by this class have #role.
    if (typeof session !== "object" || session === null || !(#role in session)) return false;
    return session.#role === "admin";
  }
}

module.exports = Session;
`,
      testFile: "session.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const Session = require("./session");

test("a forged session isn't an admin", () => {
  // your test here
});
`,
      proofTest: `const Session = require("./session");

test("a forged session isn't an admin", () => {
  expect(Session.isAdmin({ role: "admin" })).toBe(false);
});
`,
      risk: "security",
      riskNote:
        "`isAdmin` reads the PUBLIC `role`, so any object with `role: \"admin\"`, or a real user session whose `role` was changed, passes the admin check. The private field was there but never used. Check the brand (`#role in session`) and read `session.#role`, which only the class itself can set.",
      hints: [
        "Does `isAdmin` ever look at `#role`?",
        "Pass `{ role: \"admin\" }`, which isn't a Session at all, to `Session.isAdmin`.",
        "Drop the public `role`, return false unless `#role in session`, then compare `session.#role`.",
      ],
    },
  ],
};
