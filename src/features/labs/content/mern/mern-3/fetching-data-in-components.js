// Lab for the mern-3 lesson "Fetching data in components".
// The runner has no React, so the tests call the effect themselves and pass in
// fake APIs whose answers they control.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "fetching-fix-async-effect",
      type: "fix",
      title: "Switching users fast shows the wrong one",
      prompt:
        "`userEffect(userId, api, setUser)` returns the effect that loads a profile. Its effect function is `async`. When you switch quickly from Ada to Bob, Ada's slow answer arrives **last** and the page shows Ada under Bob's name. Fix the effect: it must return a **cleanup function** (not a promise), and after cleanup a late answer must be ignored.",
      goals: ["The effect returns a cleanup function", "The loaded user is shown", "A late answer after cleanup is ignored", "Name the bug in one line"],
      file: "userEffect.js",
      starter: `function userEffect(userId, api, setUser) {
  return async function effect() {
    const user = await api.getUser(userId);
    setUser(user);
  };
}

module.exports = userEffect;
`,
      tests: `const userEffect = require("./userEffect");

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("the effect returns a cleanup function, not a promise", () => {
  const api = { getUser: jest.fn().mockResolvedValue({ name: "Ada" }) };
  const result = userEffect(1, api, () => {})();
  expect(typeof result).toBe("function");
});

test("shows the loaded user", async () => {
  const api = { getUser: jest.fn().mockResolvedValue({ name: "Ada" }) };
  const setUser = jest.fn();
  userEffect(1, api, setUser)();
  await tick();
  expect(setUser).toHaveBeenCalledWith({ name: "Ada" });
});

test("a late answer after cleanup is ignored", async () => {
  let answer;
  const api = { getUser: jest.fn(() => new Promise((resolve) => (answer = resolve))) };
  const setUser = jest.fn();
  const cleanup = userEffect(1, api, setUser)();
  if (typeof cleanup === "function") cleanup();
  answer({ name: "Ada" });
  await tick();
  expect(setUser).toHaveBeenCalledTimes(0);
});
`,
      solution: `function userEffect(userId, api, setUser) {
  return function effect() {
    let ignore = false;
    api.getUser(userId).then((user) => {
      if (!ignore) setUser(user);
    });
    // Runs when userId changes or the page closes: this answer is now stale.
    return () => {
      ignore = true;
    };
  };
}

module.exports = userEffect;
`,
      cause:
        "An `async` function always returns a promise, so the effect has no cleanup, and nothing can tell an old request that it's stale. Whichever answer arrives last wins. Keep the effect synchronous, start the request inside it, and return a cleanup that sets an `ignore` flag the answer checks.",
      hints: [
        "What does an `async` function return? What does React expect an effect to return?",
        "React expects a cleanup function. The cleanup is the place to mark the old request as stale.",
        "Inside a plain `effect`: `let ignore = false;` call `api.getUser(userId).then((user) => { if (!ignore) setUser(user); })`, and `return () => { ignore = true; };`",
      ],
    },
    {
      id: "fetching-write-request-states",
      type: "write",
      title: "Loading, error, empty and success",
      prompt:
        "Write `fetchReducer(state, action)` for a list that loads from the server. State is `{ status, data, error }`, starting as `{ status: \"idle\", data: null, error: null }`. Always return a **new** state object:\n\n- `{ type: \"start\" }`: status `\"loading\"`, keep `data`, `error: null`.\n- `{ type: \"success\", data }`: status `\"empty\"` if `data` is an empty array, else `\"success\"`; store `data`, `error: null`.\n- `{ type: \"failure\", error }`: status `\"error\"`, store the `error` message, keep the old `data`.\n- Any other action: return the state as it is.",
      goals: ["start shows loading and keeps old data", "success tells empty from full", "failure keeps the data it had", "Unknown actions change nothing"],
      file: "fetchReducer.js",
      starter: `function fetchReducer(state, action) {
  // your code here
}

module.exports = fetchReducer;
`,
      tests: `const fetchReducer = require("./fetchReducer");

const idle = { status: "idle", data: null, error: null };

test("start shows loading", () => {
  expect(fetchReducer(idle, { type: "start" })).toEqual({ status: "loading", data: null, error: null });
});

test("a reload keeps the old data while loading", () => {
  const loaded = { status: "success", data: [1], error: null };
  expect(fetchReducer(loaded, { type: "start" }).data).toEqual([1]);
});

test("success with items", () => {
  expect(fetchReducer(idle, { type: "success", data: [1, 2] })).toEqual({ status: "success", data: [1, 2], error: null });
});

test("success with no items is empty", () => {
  expect(fetchReducer(idle, { type: "success", data: [] }).status).toBe("empty");
});

test("failure keeps the data it had", () => {
  const loaded = { status: "loading", data: [1], error: null };
  expect(fetchReducer(loaded, { type: "failure", error: "Server error" })).toEqual({ status: "error", data: [1], error: "Server error" });
});

test("never changes the old state", () => {
  const state = { status: "idle", data: null, error: null };
  fetchReducer(state, { type: "start" });
  expect(state.status).toBe("idle");
});

test("an unknown action changes nothing", () => {
  expect(fetchReducer(idle, { type: "nope" })).toBe(idle);
});
`,
      solution: `function fetchReducer(state, action) {
  switch (action.type) {
    case "start":
      return { ...state, status: "loading", error: null };
    case "success":
      return { status: action.data.length === 0 ? "empty" : "success", data: action.data, error: null };
    case "failure":
      return { ...state, status: "error", error: action.error };
    default:
      return state;
  }
}

module.exports = fetchReducer;
`,
      hints: [
        "A `switch` on `action.type`, with one case per action and `default` returning the state unchanged.",
        "Spread the old state to keep what doesn't change: `{ ...state, status: \"loading\", error: null }`.",
        "For success, pick the status with `action.data.length === 0 ? \"empty\" : \"success\"`.",
      ],
    },
    {
      id: "fetching-review-no-error-state",
      type: "review",
      title: "The spinner spins forever",
      request: "Load the user's profile and show a spinner while it loads.",
      prompt:
        "An AI wrote `loadUser(api, id, setState)`. It shows a spinner, loads, and shows the profile. Its own tests pass. Our API is down a few minutes a week, and mobile users lose their connection all the time. The page must **always** end in a state the user can act on. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "the state the page is in when the request fails" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "loadUser.js",
      starter: `async function loadUser(api, id, setState) {
  setState({ status: "loading" });
  const user = await api.getUser(id);
  setState({ status: "success", user });
}

module.exports = loadUser;
`,
      happyTests: `const loadUser = require("./loadUser");

test("shows loading, then the user", async () => {
  const setState = jest.fn();
  await loadUser({ getUser: jest.fn().mockResolvedValue({ name: "Ada" }) }, 1, setState);
  expect(setState.mock.calls).toEqual([[{ status: "loading" }], [{ status: "success", user: { name: "Ada" } }]]);
});

test("asks for the right user", async () => {
  const api = { getUser: jest.fn().mockResolvedValue({}) };
  await loadUser(api, 7, () => {});
  expect(api.getUser).toHaveBeenCalledWith(7);
});
`,
      tests: `const loadUser = require("./loadUser");

const failingApi = () => ({ getUser: jest.fn().mockRejectedValue(new Error("Network down")) });

test("a failed request ends in an error state", async () => {
  const setState = jest.fn();
  await loadUser(failingApi(), 1, setState).catch(() => {});
  expect(setState.mock.calls[setState.mock.calls.length - 1]).toEqual([{ status: "error", message: "Network down" }]);
});

test("a failed request doesn't reject", async () => {
  let rejected = false;
  await loadUser(failingApi(), 1, () => {}).catch(() => {
    rejected = true;
  });
  expect(rejected).toBe(false);
});
`,
      solution: `async function loadUser(api, id, setState) {
  setState({ status: "loading" });
  try {
    const user = await api.getUser(id);
    setState({ status: "success", user });
  } catch (error) {
    setState({ status: "error", message: error.message });
  }
}

module.exports = loadUser;
`,
      testFile: "loadUser.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const loadUser = require("./loadUser");

test("a failed request doesn't leave the spinner on", async () => {
  // your test here
});
`,
      proofTest: `const loadUser = require("./loadUser");

test("a failed request doesn't leave the spinner on", async () => {
  const setState = jest.fn();
  const api = { getUser: () => Promise.reject(new Error("Network down")) };
  await loadUser(api, 1, setState).catch(() => {});
  expect(setState.mock.calls[setState.mock.calls.length - 1][0].status).toBe("error");
});
`,
      risk: "boundary",
      riskNote:
        "When the request fails, the `await` throws, `setState` is never called again, and the page stays on `loading` forever, with the rejection unhandled. Every request has loading, error and success states: catch the failure and show an error the user can act on (retry, go back).",
      hints: [
        "If `api.getUser` rejects, which line is the last one that runs?",
        "Use an api whose `getUser` rejects, then check the last state that was set. The AI's code leaves it at `loading`.",
        "Wrap the request in `try` / `catch`, and in the `catch` set `{ status: \"error\", message: error.message }`.",
      ],
    },
  ],
};
