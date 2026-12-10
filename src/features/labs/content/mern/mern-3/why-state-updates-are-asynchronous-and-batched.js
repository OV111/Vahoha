// Lab for the mern-3 lesson "Why state updates are asynchronous and batched".
// The runner has no React, so the tests play React's part: a handler gets this
// render's state and a setter, and the queued updates are applied afterwards.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "state-fix-stale-snapshot",
      type: "fix",
      title: "+3 adds only 1",
      prompt:
        "The **+3** button runs `addThree(count, setCount)`: it calls `setCount` three times. The counter goes up by **1**, not 3. Find out why, then fix it.",
      goals: ["One click adds 3", "Works from any starting value", "Name the bug in one line"],
      file: "addThree.js",
      starter: `function addThree(count, setCount) {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
}

module.exports = addThree;
`,
      tests: `const addThree = require("./addThree");

// Like React: the handler sees this render's count; updates are queued and
// applied in order after it returns.
const click = (count, handler) => {
  const queue = [];
  handler(count, (update) => queue.push(update));
  return queue.reduce((value, update) => (typeof update === "function" ? update(value) : update), count);
};

test("one click adds 3", () => {
  expect(click(0, addThree)).toBe(3);
});

test("from 5 it goes to 8", () => {
  expect(click(5, addThree)).toBe(8);
});
`,
      solution: `function addThree(count, setCount) {
  // Each updater gets the result of the one before it.
  setCount((c) => c + 1);
  setCount((c) => c + 1);
  setCount((c) => c + 1);
}

module.exports = addThree;
`,
      cause:
        "`count` is fixed for this render. All three calls compute `count + 1` from the same old value, so they all queue the same number. When the next value depends on the previous one, pass an updater function: `setCount((c) => c + 1)` gets the latest queued value.",
      hints: [
        "If `count` is 0, what number does each of the three calls ask for?",
        "`count` doesn't change inside one render; `setCount` only queues the next value. All three queue `1`.",
        "Pass a function instead of a value: `setCount((c) => c + 1)` three times.",
      ],
    },
    {
      id: "state-write-immutable-todos",
      type: "write",
      title: "Update a todo list without changing it",
      prompt:
        "State is replaced, never changed, so React can see that something is new. Write three functions that each return a **new** array and never change the one they get. A todo is `{ id, text, done }`.\n\n- `addTodo(todos, todo)`: the todo added at the end.\n- `toggleTodo(todos, id)`: that todo with `done` flipped, as a **new object**. All other todos stay the very same objects.\n- `removeTodo(todos, id)`: without that todo.",
      goals: ["Every function returns a new array", "The original array never changes", "A toggled todo is a new object; the others are kept"],
      file: "todos.js",
      starter: `function addTodo(todos, todo) {
  // your code here
}

function toggleTodo(todos, id) {
  // your code here
}

function removeTodo(todos, id) {
  // your code here
}

module.exports = { addTodo, toggleTodo, removeTodo };
`,
      tests: `const { addTodo, toggleTodo, removeTodo } = require("./todos");

const makeTodos = () => [
  { id: 1, text: "Write tests", done: false },
  { id: 2, text: "Ship it", done: false },
];

test("addTodo adds at the end, in a new array", () => {
  const todos = makeTodos();
  const next = addTodo(todos, { id: 3, text: "Rest", done: false });
  expect(next.map((t) => t.id)).toEqual([1, 2, 3]);
  expect(todos.length).toBe(2);
});

test("toggleTodo flips done on a new object", () => {
  const todos = makeTodos();
  const next = toggleTodo(todos, 1);
  expect(next[0].done).toBe(true);
  expect(todos[0].done).toBe(false);
  expect(next[0]).not.toBe(todos[0]);
});

test("toggleTodo keeps the other todos as they are", () => {
  const todos = makeTodos();
  expect(toggleTodo(todos, 1)[1]).toBe(todos[1]);
});

test("removeTodo removes it, in a new array", () => {
  const todos = makeTodos();
  expect(removeTodo(todos, 1).map((t) => t.id)).toEqual([2]);
  expect(todos.length).toBe(2);
});
`,
      solution: `function addTodo(todos, todo) {
  return [...todos, todo];
}

function toggleTodo(todos, id) {
  return todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo));
}

function removeTodo(todos, id) {
  return todos.filter((todo) => todo.id !== id);
}

module.exports = { addTodo, toggleTodo, removeTodo };
`,
      hints: [
        "`push`, `splice` and assigning to `todo.done` all change what you were given. Which array methods make a new array instead?",
        "Spread for adding, `filter` for removing, `map` for toggling. In `map`, copy only the todo you change: `{ ...todo, done: !todo.done }`.",
        "`toggleTodo` is `todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo))`.",
      ],
    },
    {
      id: "state-review-stale-timer",
      type: "review",
      title: "Two quick clicks add only 1",
      request: "Add a button that adds 1 to the counter after a short animation.",
      prompt:
        "An AI wrote `addLater(count, setCount)`: it waits for the animation, then sets the new count. Its own tests pass. Users **double-click** the button all the time, and both clicks land before the first animation ends. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which `count` the timer sees" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "addLater.js",
      starter: `function addLater(count, setCount) {
  setTimeout(() => setCount(count + 1), 10);
}

module.exports = addLater;
`,
      happyTests: `const addLater = require("./addLater");

// State that lives outside the handler, like React's.
const makeCounter = () => {
  let count = 0;
  return {
    get: () => count,
    setCount: (update) => {
      count = typeof update === "function" ? update(count) : update;
    },
  };
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("one click adds 1 after the animation", async () => {
  const counter = makeCounter();
  addLater(counter.get(), counter.setCount);
  await wait(30);
  expect(counter.get()).toBe(1);
});

test("nothing changes before the animation ends", () => {
  const counter = makeCounter();
  addLater(counter.get(), counter.setCount);
  expect(counter.get()).toBe(0);
});
`,
      tests: `const addLater = require("./addLater");

const makeCounter = () => {
  let count = 0;
  return {
    get: () => count,
    setCount: (update) => {
      count = typeof update === "function" ? update(count) : update;
    },
  };
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("two quick clicks add 2", async () => {
  const counter = makeCounter();
  addLater(counter.get(), counter.setCount);
  addLater(counter.get(), counter.setCount);
  await wait(30);
  expect(counter.get()).toBe(2);
});
`,
      solution: `function addLater(count, setCount) {
  // The updater reads the latest count when the timer fires, not this render's.
  setTimeout(() => setCount((c) => c + 1), 10);
}

module.exports = addLater;
`,
      testFile: "addLater.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const addLater = require("./addLater");

test("a double click adds 2", async () => {
  // your test here
});
`,
      proofTest: `const addLater = require("./addLater");

test("a double click adds 2", async () => {
  let count = 0;
  const setCount = (update) => {
    count = typeof update === "function" ? update(count) : update;
  };
  addLater(count, setCount);
  addLater(count, setCount);
  await new Promise((resolve) => setTimeout(resolve, 30));
  expect(count).toBe(2);
});
`,
      risk: "concurrency",
      riskNote:
        "Each timer closes over the `count` of the render it was created in. Two clicks before the first timer fires both see 0 and both set 1, so one click is lost. When updates overlap in time, use an updater: `setCount((c) => c + 1)` reads the latest value when it runs.",
      hints: [
        "Both clicks happen while `count` is still 0. What value does each timer set?",
        "Click twice before the timers fire, wait, and expect 2. The AI's code gives 1.",
        "Use an updater in the timer: `setTimeout(() => setCount((c) => c + 1), 10);`",
      ],
    },
  ],
};
