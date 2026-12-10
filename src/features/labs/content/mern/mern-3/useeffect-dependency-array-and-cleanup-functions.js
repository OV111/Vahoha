// Lab for the mern-3 lesson "useEffect: the dependency array and cleanup functions".
// The runner has no React, so the tests play React's part: they run the
// effect, call its cleanup, and run it again when its dependencies change.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

const RENDERER = `// Runs effects the way React does: after a render whose deps changed (or on
// every render when there is no deps array), cleaning up the last run first.
const makeRenderer = () => {
  let lastDeps;
  let cleanup;
  return {
    render({ effect, deps }) {
      const changed =
        deps === undefined ||
        lastDeps === undefined ||
        deps.length !== lastDeps.length ||
        deps.some((dep, i) => !Object.is(dep, lastDeps[i]));
      if (!changed) return;
      if (typeof cleanup === "function") cleanup();
      cleanup = effect();
      lastDeps = deps;
    },
    unmount() {
      if (typeof cleanup === "function") cleanup();
    },
  };
};
`;

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "effects-fix-missing-cleanup",
      type: "fix",
      title: "The clock runs twice as fast",
      prompt:
        "`clockEffect(tick, timers)` returns the effect for a clock that should tick once per second. In development, React mounts the component, cleans up, and mounts it again, and the clock now ticks **twice** per second. After a few page visits it is even faster. Fix the effect so only one interval ever runs.",
      goals: ["Mount, clean up, mount leaves one interval", "Unmounting stops the clock", "Name the bug in one line"],
      file: "clockEffect.js",
      starter: `function clockEffect(tick, timers) {
  return function effect() {
    timers.setInterval(tick, 1000);
  };
}

module.exports = clockEffect;
`,
      tests: `const clockEffect = require("./clockEffect");

// Fake timers: we only count which intervals are still running.
const makeTimers = () => {
  const active = new Set();
  let nextId = 1;
  return {
    active,
    setInterval: () => {
      const id = nextId++;
      active.add(id);
      return id;
    },
    clearInterval: (id) => active.delete(id),
  };
};

// What React does in development: mount, clean up, mount again.
const strictMount = (effect) => {
  const cleanup = effect();
  if (typeof cleanup === "function") cleanup();
  return effect();
};

test("only one interval runs after a strict mount", () => {
  const timers = makeTimers();
  strictMount(clockEffect(() => {}, timers));
  expect(timers.active.size).toBe(1);
});

test("unmounting stops the clock", () => {
  const timers = makeTimers();
  const cleanup = strictMount(clockEffect(() => {}, timers));
  if (typeof cleanup === "function") cleanup();
  expect(timers.active.size).toBe(0);
});
`,
      solution: `function clockEffect(tick, timers) {
  return function effect() {
    const id = timers.setInterval(tick, 1000);
    return () => timers.clearInterval(id);
  };
}

module.exports = clockEffect;
`,
      cause:
        "The effect starts an interval and never stops it. Every time the effect runs again (the development double mount, or a later remount), another interval starts next to the old one. Return a cleanup that clears the interval, so each run undoes itself.",
      hints: [
        "React may run an effect more than once. What happens to the first interval when it runs the second time?",
        "Nothing stops it: the effect returns no cleanup. Keep the id `setInterval` returns.",
        "`const id = timers.setInterval(tick, 1000); return () => timers.clearInterval(id);`",
      ],
    },
    {
      id: "effects-write-deps-changed",
      type: "write",
      title: "Decide when an effect runs again",
      prompt:
        "Write `depsChanged(prevDeps, nextDeps)`, the check React makes before running an effect again:\n\n- `nextDeps` is `undefined` (no array): always `true`, the effect runs after every render.\n- `prevDeps` is `undefined` (first render): `true`.\n- Different lengths: `true`.\n- Otherwise `true` if any item differs by `Object.is`, and `false` when all are the same.",
      goals: ["No array means run every time", "The first render runs", "Items are compared with Object.is", "A new object is a change"],
      file: "depsChanged.js",
      starter: `function depsChanged(prevDeps, nextDeps) {
  // your code here
}

module.exports = depsChanged;
`,
      tests: `const depsChanged = require("./depsChanged");

test("no deps array: runs after every render", () => {
  expect(depsChanged(undefined, undefined)).toBe(true);
});

test("the first render runs", () => {
  expect(depsChanged(undefined, [1])).toBe(true);
});

test("an empty array never changes", () => {
  expect(depsChanged([], [])).toBe(false);
});

test("the same values don't change", () => {
  expect(depsChanged([1, "a"], [1, "a"])).toBe(false);
});

test("a different value changes", () => {
  expect(depsChanged([1], [2])).toBe(true);
});

test("NaN equals NaN with Object.is", () => {
  expect(depsChanged([NaN], [NaN])).toBe(false);
});

test("a new object is a change, even with the same content", () => {
  expect(depsChanged([{ id: 1 }], [{ id: 1 }])).toBe(true);
});
`,
      solution: `function depsChanged(prevDeps, nextDeps) {
  if (prevDeps === undefined || nextDeps === undefined) return true;
  if (prevDeps.length !== nextDeps.length) return true;
  return nextDeps.some((dep, i) => !Object.is(dep, prevDeps[i]));
}

module.exports = depsChanged;
`,
      hints: [
        "Handle the special cases first (missing arrays, different lengths), then compare item by item.",
        "`Object.is` is like `===`, except `Object.is(NaN, NaN)` is true. Objects are equal only if they are the same object.",
        "`return nextDeps.some((dep, i) => !Object.is(dep, prevDeps[i]));` after the early returns.",
      ],
    },
    {
      id: "effects-review-missing-deps-array",
      type: "review",
      title: "The AI's chat reconnects on every key press",
      request: "Connect to the chat room when the chat opens, and disconnect when it closes.",
      prompt:
        "An AI wrote `chatRoom(roomId, connection)`, which returns `{ effect, deps }` for `useEffect`. Its own tests pass: it joins and leaves. The chat component **re-renders on every key press** in the message box, and every join opens a new websocket on our server. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "when an effect without deps runs" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "chatRoom.js",
      starter: `function chatRoom(roomId, connection) {
  return {
    effect() {
      connection.join(roomId);
      return () => connection.leave(roomId);
    },
  };
}

module.exports = chatRoom;
`,
      happyTests: `const chatRoom = require("./chatRoom");

${RENDERER}
const makeConnection = () => ({ join: jest.fn(), leave: jest.fn() });

test("joins the room when the chat opens", () => {
  const connection = makeConnection();
  makeRenderer().render(chatRoom("general", connection));
  expect(connection.join).toHaveBeenCalledWith("general");
});

test("leaves the room when the chat closes", () => {
  const connection = makeConnection();
  const renderer = makeRenderer();
  renderer.render(chatRoom("general", connection));
  renderer.unmount();
  expect(connection.leave).toHaveBeenCalledWith("general");
});
`,
      tests: `const chatRoom = require("./chatRoom");

${RENDERER}
const makeConnection = () => ({ join: jest.fn(), leave: jest.fn() });

test("typing doesn't reconnect", () => {
  const connection = makeConnection();
  const renderer = makeRenderer();
  for (let i = 0; i < 5; i++) renderer.render(chatRoom("general", connection));
  expect(connection.join).toHaveBeenCalledTimes(1);
});

test("switching rooms leaves the old one and joins the new one", () => {
  const connection = makeConnection();
  const renderer = makeRenderer();
  renderer.render(chatRoom("general", connection));
  renderer.render(chatRoom("random", connection));
  expect(connection.leave).toHaveBeenCalledWith("general");
  expect(connection.join.mock.calls).toEqual([["general"], ["random"]]);
});
`,
      solution: `function chatRoom(roomId, connection) {
  return {
    effect() {
      connection.join(roomId);
      return () => connection.leave(roomId);
    },
    // Reconnect only when the room changes, not on every render.
    deps: [roomId],
  };
}

module.exports = chatRoom;
`,
      testFile: "chatRoom.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const chatRoom = require("./chatRoom");

// makeRenderer() gives { render({ effect, deps }), unmount() }, like React.
${RENDERER}
test("re-rendering doesn't open a new connection", () => {
  // your test here
});
`,
      proofTest: `const chatRoom = require("./chatRoom");

${RENDERER}
test("re-rendering doesn't open a new connection", () => {
  const connection = { join: jest.fn(), leave: jest.fn() };
  const renderer = makeRenderer();
  renderer.render(chatRoom("general", connection));
  renderer.render(chatRoom("general", connection));
  expect(connection.join).toHaveBeenCalledTimes(1);
});
`,
      risk: "performance",
      riskNote:
        "Without a dependency array, an effect runs after every render. The chat leaves and rejoins on every key press, opening and closing a websocket each time, which floods the server. List what the effect uses, `[roomId]`, so it reconnects only when the room changes.",
      hints: [
        "The effect has no `deps`. When does React run such an effect?",
        "Render the same room five times and count the joins: there should be one.",
        "Add `deps: [roomId]`: the effect uses `roomId`, so it must rerun when, and only when, the room changes.",
      ],
    },
  ],
};
