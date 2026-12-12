// Lab for the db-engineer-1 lesson "ACID Properties Explained" (topic db-transactions).
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// The runner has no database, so each test file builds a small in-memory one
// with the same promises a real one makes (rollback, an atomic update).

const ACCOUNTS_DB = `// A tiny in-memory database: get/set accounts, and transaction(fn), which
// rolls back every write made inside fn if fn throws.
function makeDb(rows) {
  const data = new Map(Object.entries(rows));
  const api = (store) => ({
    get(id) {
      if (!store.has(id)) throw new Error("No account " + id);
      return { id, balance: store.get(id) };
    },
    set(id, balance) {
      if (!store.has(id)) throw new Error("No account " + id);
      store.set(id, balance);
    },
  });
  return {
    ...api(data),
    transaction(fn) {
      const draft = new Map(data);
      const result = fn(api(draft));
      for (const [id, balance] of draft) data.set(id, balance);
      return result;
    },
  };
}
`;

const SEATS_DB = `// A tiny in-memory database for one event's seats. Every call waits a tick,
// like a real network round trip, so two requests can interleave.
function makeDb(seats) {
  let left = seats;
  const tick = () => Promise.resolve();
  return {
    async getSeats() {
      await tick();
      return left;
    },
    async setSeats(eventId, value) {
      await tick();
      left = value;
    },
    // One atomic statement: UPDATE events SET seats = seats - 1 WHERE id = ? AND seats > 0
    async takeSeatIfAvailable() {
      await tick();
      if (left <= 0) return false;
      left -= 1;
      return true;
    },
    seatsLeft: () => left,
  };
}
`;

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "acid-fix-half-transfer",
      type: "fix",
      title: "The transfer that lost the money",
      prompt:
        "`transfer(db, from, to, amount)` moves money between accounts. A customer sent 50 to an account number with a typo: the transfer failed with `No account`, but the 50 **left their account anyway** and landed nowhere. Find out why half the transfer stayed, then fix it.\n\nThe database has `db.get(id)`, `db.set(id, balance)` and `db.transaction(fn)`: inside `fn`, use the `tx` it passes you; if `fn` throws, every write made through `tx` is rolled back.",
      goals: ["A normal transfer moves the money", "A failed transfer changes nothing", "Not enough money still fails", "Name the bug in one line"],
      file: "transfer.js",
      starter: `function transfer(db, from, to, amount) {
  const sender = db.get(from);
  if (sender.balance < amount) throw new Error("Insufficient funds");
  db.set(from, sender.balance - amount);
  const receiver = db.get(to);
  db.set(to, receiver.balance + amount);
}

module.exports = transfer;
`,
      tests: `const transfer = require("./transfer");
${ACCOUNTS_DB}
test("moves the money", () => {
  const db = makeDb({ ana: 100, ben: 0 });
  transfer(db, "ana", "ben", 50);
  expect([db.get("ana").balance, db.get("ben").balance]).toEqual([50, 50]);
});

test("a transfer to a missing account changes nothing", () => {
  const db = makeDb({ ana: 100 });
  expect(() => transfer(db, "ana", "bne", 50)).toThrow();
  expect(db.get("ana").balance).toBe(100);
});

test("not enough money fails", () => {
  const db = makeDb({ ana: 10, ben: 0 });
  expect(() => transfer(db, "ana", "ben", 50)).toThrow("Insufficient funds");
});
`,
      solution: `function transfer(db, from, to, amount) {
  db.transaction((tx) => {
    const sender = tx.get(from);
    if (sender.balance < amount) throw new Error("Insufficient funds");
    tx.set(from, sender.balance - amount);
    const receiver = tx.get(to);
    tx.set(to, receiver.balance + amount);
  });
}

module.exports = transfer;
`,
      cause:
        "The debit and the credit are two separate writes. When the second one fails, the first one has already been saved, so the money is gone. That's the A in ACID, atomicity: wrap both writes in one transaction and a failure anywhere rolls back everything.",
      hints: [
        "Which write has already happened when `db.get(to)` throws?",
        "The debit is saved before the credit fails. You need both writes to succeed together or not at all.",
        "Wrap the body in `db.transaction((tx) => { ... })` and use `tx.get` / `tx.set` inside it.",
      ],
    },
    {
      id: "acid-write-apply-all",
      type: "write",
      title: "Apply a batch, all or nothing",
      prompt:
        "Payroll pays many people at once. Write `applyAll(db, changes)`, where `changes` is a list of `{ id, delta }`. Add each `delta` to that account's balance. If **any** change would make a balance negative, throw `\"Negative balance: <id>\"` and apply **none** of them. Use `db.transaction(fn)`: it rolls back every write made through its `tx` if `fn` throws.",
      goals: ["Every change is applied", "A negative result throws with the account id", "A failed batch applies nothing", "Works for an empty batch"],
      file: "applyAll.js",
      starter: `function applyAll(db, changes) {
  // your code here
}

module.exports = applyAll;
`,
      tests: `const applyAll = require("./applyAll");
${ACCOUNTS_DB}
test("applies every change", () => {
  const db = makeDb({ ana: 100, ben: 0 });
  applyAll(db, [{ id: "ana", delta: -30 }, { id: "ben", delta: 30 }]);
  expect([db.get("ana").balance, db.get("ben").balance]).toEqual([70, 30]);
});

test("a negative balance throws with the account id", () => {
  const db = makeDb({ ana: 100, ben: 0 });
  expect(() => applyAll(db, [{ id: "ben", delta: -1 }])).toThrow("Negative balance: ben");
});

test("a failed batch applies nothing", () => {
  const db = makeDb({ ana: 100, ben: 0 });
  expect(() => applyAll(db, [{ id: "ana", delta: 50 }, { id: "ben", delta: -1 }])).toThrow();
  expect([db.get("ana").balance, db.get("ben").balance]).toEqual([100, 0]);
});

test("an empty batch is fine", () => {
  const db = makeDb({ ana: 100 });
  applyAll(db, []);
  expect(db.get("ana").balance).toBe(100);
});
`,
      solution: `function applyAll(db, changes) {
  db.transaction((tx) => {
    for (const { id, delta } of changes) {
      const next = tx.get(id).balance + delta;
      if (next < 0) throw new Error("Negative balance: " + id);
      tx.set(id, next);
    }
  });
}

module.exports = applyAll;
`,
      hints: [
        "If change 3 fails, changes 1 and 2 must disappear too. What gives you that?",
        "Do every read and write inside `db.transaction((tx) => { ... })`, through `tx`.",
        "Loop the changes: compute `tx.get(id).balance + delta`, throw if it's below 0, otherwise `tx.set(id, next)`.",
      ],
    },
    {
      id: "acid-review-oversold-seats",
      type: "review",
      title: "The AI sold the last seat twice",
      request: "Write reserveSeat(db, eventId) for our ticketing API: take one seat, or throw \"Sold out\".",
      prompt:
        "An AI wrote `reserveSeat`. It reads the seats left, checks, then writes the new count, and its tests pass. When a concert goes on sale, **hundreds** of requests arrive in the same second. The database also offers `takeSeatIfAvailable(eventId)`: one atomic `UPDATE ... WHERE seats > 0` that returns true if it took a seat. Is the AI's version safe?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what two requests at the same moment both see" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "reserve.js",
      starter: `async function reserveSeat(db, eventId) {
  const seats = await db.getSeats(eventId);
  if (seats <= 0) throw new Error("Sold out");
  await db.setSeats(eventId, seats - 1);
}

module.exports = reserveSeat;
`,
      happyTests: `const reserveSeat = require("./reserve");
${SEATS_DB}
test("takes a seat", async () => {
  const db = makeDb(2);
  await reserveSeat(db, "concert");
  expect(db.seatsLeft()).toBe(1);
});

test("throws when sold out", async () => {
  const db = makeDb(0);
  const outcome = await reserveSeat(db, "concert").then(() => "reserved", (error) => error.message);
  expect(outcome).toBe("Sold out");
});
`,
      tests: `const reserveSeat = require("./reserve");
${SEATS_DB}
test("two buyers, one seat: only one gets it", async () => {
  const db = makeDb(1);
  const results = await Promise.allSettled([reserveSeat(db, "concert"), reserveSeat(db, "concert")]);
  expect(results.filter((r) => r.status === "fulfilled").length).toBe(1);
});

test("a rush never sells more seats than exist", async () => {
  const db = makeDb(3);
  const rush = Array.from({ length: 10 }, () => reserveSeat(db, "concert"));
  const results = await Promise.allSettled(rush);
  expect([results.filter((r) => r.status === "fulfilled").length, db.seatsLeft()]).toEqual([3, 0]);
});
`,
      solution: `async function reserveSeat(db, eventId) {
  // Check and write in ONE statement, so no other request can slip in between.
  const taken = await db.takeSeatIfAvailable(eventId);
  if (!taken) throw new Error("Sold out");
}

module.exports = reserveSeat;
`,
      testFile: "reserve.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const reserveSeat = require("./reserve");
${SEATS_DB}
test("one seat can't be sold twice", async () => {
  // your test here
});
`,
      proofTest: `const reserveSeat = require("./reserve");
${SEATS_DB}
test("one seat can't be sold twice", async () => {
  const db = makeDb(1);
  const results = await Promise.allSettled([reserveSeat(db, "concert"), reserveSeat(db, "concert")]);
  expect(results.filter((r) => r.status === "fulfilled").length).toBe(1);
});
`,
      risk: "concurrency",
      riskNote:
        "Read, check, write is three steps. Two requests can both read \"1 seat left\" before either writes, so both pass the check and both sell the seat: a lost update. Isolation needs the check and the write to be one atomic statement (`UPDATE ... WHERE seats > 0`), or a row lock.",
      hints: [
        "What does each request see if both read the seat count before either writes?",
        "Start two reservations at once with `Promise.allSettled([...])` on an event with 1 seat, and count how many succeed.",
        "Use `db.takeSeatIfAvailable(eventId)`: it checks and decrements in one step. Throw \"Sold out\" when it returns false.",
      ],
    },
  ],
};
