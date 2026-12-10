// Lab for the mern-2 lesson "Promise chaining versus async/await for sequential calls".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "promises-fix-swallowed-error",
      type: "fix",
      title: "The save failed, the email went out anyway",
      prompt:
        "`placeOrder(api, order)` saves the order, then emails a confirmation. Today the database was down: the error was caught and logged, and **customers still got a confirmation** for orders that don't exist. Find out why the code went on after the error, then fix it so a failed save stops everything and rejects.",
      goals: ["A failed save sends no confirmation", "A failed save rejects with the real error", "The failure is still logged", "Name the bug in one line"],
      file: "placeOrder.js",
      starter: `async function placeOrder(api, order) {
  const saved = await api.save(order).catch((error) => {
    api.log("save failed: " + error.message);
  });
  await api.sendConfirmation(order.email);
  return saved;
}

module.exports = placeOrder;
`,
      tests: `const placeOrder = require("./placeOrder");

const makeApi = (save) => ({
  save,
  sendConfirmation: jest.fn().mockResolvedValue(true),
  log: jest.fn(),
});

const order = { email: "ada@example.test" };

const failure = async (promise) => {
  try {
    await promise;
    return null;
  } catch (error) {
    return error;
  }
};

test("a saved order gets a confirmation", async () => {
  const api = makeApi(jest.fn().mockResolvedValue({ id: 1 }));
  expect(await placeOrder(api, order)).toEqual({ id: 1 });
  expect(api.sendConfirmation).toHaveBeenCalledWith("ada@example.test");
});

test("a failed save sends no confirmation", async () => {
  const api = makeApi(jest.fn().mockRejectedValue(new Error("Database down")));
  await failure(placeOrder(api, order));
  expect(api.sendConfirmation).toHaveBeenCalledTimes(0);
});

test("a failed save rejects with the real error", async () => {
  const api = makeApi(jest.fn().mockRejectedValue(new Error("Database down")));
  const error = await failure(placeOrder(api, order));
  expect(error && error.message).toBe("Database down");
});

test("the failure is still logged", async () => {
  const api = makeApi(jest.fn().mockRejectedValue(new Error("Database down")));
  await failure(placeOrder(api, order));
  expect(api.log).toHaveBeenCalledWith("save failed: Database down");
});
`,
      solution: `async function placeOrder(api, order) {
  const saved = await api.save(order).catch((error) => {
    api.log("save failed: " + error.message);
    throw error;
  });
  await api.sendConfirmation(order.email);
  return saved;
}

module.exports = placeOrder;
`,
      cause:
        "A `catch` that returns normally ends the error: the promise it returns fulfills with `undefined`, so `await` gets `undefined` and the code below runs as if all was fine. Rethrow inside the `catch` (`throw error`) so the failure keeps travelling.",
      hints: [
        "After the `catch` callback runs, does the promise it returns fulfill or reject?",
        "The `catch` returns nothing, so it fulfills with `undefined`. To `await`, that looks like a success.",
        "Log, then rethrow: add `throw error;` as the last line of the `catch` callback.",
      ],
    },
    {
      id: "promises-write-dependent-calls",
      type: "write",
      title: "Chain calls that depend on each other",
      prompt:
        "Write `latestOrderTotal(api, userId)` with `async`/`await`. Each step needs the result of the one before:\n\n1. `api.getUser(userId)` gives the user. If `user.blocked`, reject with `Error(\"Blocked user\")` and load nothing more.\n2. `api.getOrders(user.id)` gives their orders, oldest first. No orders means a total of `0`.\n3. `api.getOrderTotal(order.id)` for the **latest** order gives the answer.",
      goals: [
        "Each call uses the result of the one before",
        "Returns the latest order's total",
        "No orders gives 0",
        "A blocked user rejects and loads no orders",
      ],
      file: "latestOrder.js",
      starter: `async function latestOrderTotal(api, userId) {
  // your code here
}

module.exports = latestOrderTotal;
`,
      tests: `const latestOrderTotal = require("./latestOrder");

const makeApi = (user, orders) => ({
  getUser: jest.fn().mockResolvedValue(user),
  getOrders: jest.fn().mockResolvedValue(orders),
  getOrderTotal: jest.fn((id) => Promise.resolve(id * 10)),
});

test("returns the total of the latest order", async () => {
  const api = makeApi({ id: "u5" }, [{ id: 1 }, { id: 3 }]);
  expect(await latestOrderTotal(api, 5)).toBe(30);
});

test("each call uses the result of the one before", async () => {
  const api = makeApi({ id: "u5" }, [{ id: 1 }, { id: 3 }]);
  await latestOrderTotal(api, 5);
  expect(api.getUser).toHaveBeenCalledWith(5);
  expect(api.getOrders).toHaveBeenCalledWith("u5");
  expect(api.getOrderTotal).toHaveBeenCalledWith(3);
});

test("a user with no orders has a total of 0", async () => {
  const api = makeApi({ id: "u5" }, []);
  expect(await latestOrderTotal(api, 5)).toBe(0);
  expect(api.getOrderTotal).toHaveBeenCalledTimes(0);
});

test("a blocked user rejects and no orders are loaded", async () => {
  const api = makeApi({ id: "u5", blocked: true }, [{ id: 1 }]);
  let error = null;
  try {
    await latestOrderTotal(api, 5);
  } catch (caught) {
    error = caught;
  }
  expect(error && error.message).toBe("Blocked user");
  expect(api.getOrders).toHaveBeenCalledTimes(0);
});
`,
      solution: `async function latestOrderTotal(api, userId) {
  const user = await api.getUser(userId);
  if (user.blocked) throw new Error("Blocked user");

  const orders = await api.getOrders(user.id);
  if (orders.length === 0) return 0;

  const latest = orders[orders.length - 1];
  return api.getOrderTotal(latest.id);
}

module.exports = latestOrderTotal;
`,
      hints: [
        "Each step needs the one before it, so these calls can't run at the same time. `await` them one by one.",
        "Inside an async function, `throw` turns into a rejection, and `return 0` into a fulfilled promise.",
        "`const user = await api.getUser(userId);` check `user.blocked`; `const orders = await api.getOrders(user.id);` then `return api.getOrderTotal(orders[orders.length - 1].id);`",
      ],
    },
    {
      id: "promises-review-sequential-awaits",
      type: "review",
      title: "The AI's price loader waits in line",
      request: "Load the prices for every product in the cart.",
      prompt:
        "An AI wrote `getPrices(api, ids)`. Its own tests pass and the prices come back right. Each lookup takes about 300 ms, a cart can hold 40 products, and the lookups don't depend on each other. Your team's rule: **independent requests run at the same time.** Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "how long 40 lookups take" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "getPrices.js",
      starter: `async function getPrices(api, ids) {
  const prices = [];
  for (const id of ids) {
    prices.push(await api.getPrice(id));
  }
  return prices;
}

module.exports = getPrices;
`,
      happyTests: `const getPrices = require("./getPrices");

test("returns the prices in the order of the ids", async () => {
  const api = { getPrice: jest.fn((id) => Promise.resolve(id.length)) };
  expect(await getPrices(api, ["a", "bb", "ccc"])).toEqual([1, 2, 3]);
});

test("looks up each id once", async () => {
  const api = { getPrice: jest.fn().mockResolvedValue(1) };
  await getPrices(api, ["a", "b"]);
  expect(api.getPrice).toHaveBeenCalledTimes(2);
});
`,
      tests: `const getPrices = require("./getPrices");

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("every lookup starts before the first one finishes", async () => {
  const pending = [];
  const api = { getPrice: jest.fn(() => new Promise((resolve) => pending.push(resolve))) };
  const result = getPrices(api, ["a", "b", "c"]);
  await tick();
  expect(api.getPrice).toHaveBeenCalledTimes(3);
  pending.forEach((resolve, i) => resolve(i));
  expect(await result).toEqual([0, 1, 2]);
});

test("prices keep the order of the ids, whatever order they finish in", async () => {
  const pending = [];
  const api = { getPrice: jest.fn(() => new Promise((resolve) => pending.push(resolve))) };
  const result = getPrices(api, ["a", "b", "c"]);
  await tick();
  expect(pending.length).toBe(3);
  [2, 1, 0].forEach((i) => pending[i](i * 10));
  expect(await result).toEqual([0, 10, 20]);
});
`,
      solution: `function getPrices(api, ids) {
  // Start every lookup at once; Promise.all keeps the order of the ids.
  return Promise.all(ids.map((id) => api.getPrice(id)));
}

module.exports = getPrices;
`,
      testFile: "getPrices.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const getPrices = require("./getPrices");

test("all lookups start at the same time", async () => {
  // your test here
});
`,
      proofTest: `const getPrices = require("./getPrices");

test("all lookups start at the same time", async () => {
  const pending = [];
  const api = { getPrice: jest.fn(() => new Promise((resolve) => pending.push(resolve))) };
  const result = getPrices(api, ["a", "b", "c"]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(api.getPrice).toHaveBeenCalledTimes(3);
  pending.forEach((resolve) => resolve(1));
  await result;
});
`,
      risk: "performance",
      riskNote:
        "`await` inside the loop waits for each lookup before starting the next, so 40 lookups of 300 ms take 12 seconds instead of 300 ms. The lookups don't depend on each other: start them all with `map` and wait once with `Promise.all`.",
      hints: [
        "When does the second `getPrice` call start: right away, or only after the first one finishes?",
        "Make `getPrice` return a promise you resolve by hand (push the `resolve` into an array). Call `getPrices`, wait one tick, and count the calls. Sequential code has made only one.",
        "Start them all, then wait once: `return Promise.all(ids.map((id) => api.getPrice(id)));`",
      ],
    },
  ],
};
