// Lab for the mern-3 lesson "Rendering lists with key props and conditional rendering".
// The runner has no React or JSX, so each file has a tiny h() that does what
// JSX compiles to. Here the key sits in props, which is enough to check it.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

const H = `// What JSX compiles to: <li key="a">Hi</li> is h("li", { key: "a" }, "Hi").
const h = (type, props, ...children) => ({ type, props: { ...props, children } });`;

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "lists-fix-index-key",
      type: "fix",
      title: "One row deleted, another row's text vanished",
      prompt:
        "`TodoRows` renders one `li` per todo. Each row has an input with its own state. After deleting the **first** todo, the text typed into the second row shows up in the wrong row. React matches rows between renders by `key`. Find out why the wrong rows match, then fix it.",
      goals: ["Each row's key is its todo's id", "A todo keeps its key when a row above it is removed", "Name the bug in one line"],
      file: "TodoRows.js",
      starter: `${H}

function TodoRows({ todos }) {
  return todos.map((todo, index) => h("li", { key: index }, todo.text));
}

module.exports = { TodoRows, h };
`,
      tests: `const { TodoRows } = require("./TodoRows");

const todos = [
  { id: "t1", text: "Buy milk" },
  { id: "t2", text: "Call Ada" },
  { id: "t3", text: "Ship it" },
];
const keysOf = (rows) => rows.map((row) => row.props.key);

test("each row is keyed by its todo's id", () => {
  expect(keysOf(TodoRows({ todos }))).toEqual(["t1", "t2", "t3"]);
});

test("a todo keeps its key when the first row is removed", () => {
  const before = TodoRows({ todos });
  const after = TodoRows({ todos: todos.slice(1) });
  expect(after[0].props.key).toBe(before[1].props.key);
});
`,
      solution: `${H}

function TodoRows({ todos }) {
  return todos.map((todo) => h("li", { key: todo.id }, todo.text));
}

module.exports = { TodoRows, h };
`,
      cause:
        "With the index as key, removing the first row shifts every index by one: the todo that was key 1 is now key 0. React thinks row 0 survived and only the last row went away, so it keeps row 0's state and puts it next to the wrong todo. Key by something that belongs to the item: its id.",
      hints: [
        "Before the delete, \"Call Ada\" has key 1. What key does it have after the first row is removed?",
        "React keeps state with the key. Index keys move when items move, so state ends up with the wrong item.",
        "Use the todo's own id: `h(\"li\", { key: todo.id }, todo.text)`.",
      ],
    },
    {
      id: "lists-write-filtered-list",
      type: "write",
      title: "A todo list with filters and empty states",
      prompt:
        "Write `TodoList({ todos, showDone })`:\n\n- No todos at all: `h(\"p\", null, \"Nothing to do\")`.\n- Otherwise show only the open todos, or all of them when `showDone` is true.\n- If that leaves none: `h(\"p\", null, \"All done\")`.\n- Else: a `ul` with an `li` per todo, `key: todo.id`, showing `todo.text`.",
      goals: ["Empty list message", "Done todos hidden unless showDone", "All-done message", "Rows keyed by id"],
      file: "TodoList.js",
      starter: `${H}

function TodoList({ todos, showDone }) {
  // your code here
}

module.exports = { TodoList, h };
`,
      tests: `const { TodoList, h } = require("./TodoList");

const todos = [
  { id: 1, text: "Write", done: true },
  { id: 2, text: "Test", done: false },
];
const rows = (el) => el.props.children.flat();

test("no todos at all", () => {
  expect(TodoList({ todos: [], showDone: false })).toEqual(h("p", null, "Nothing to do"));
});

test("done todos are hidden", () => {
  expect(rows(TodoList({ todos, showDone: false })).map((li) => li.props.key)).toEqual([2]);
});

test("showDone shows every todo", () => {
  expect(rows(TodoList({ todos, showDone: true })).map((li) => li.props.key)).toEqual([1, 2]);
});

test("every todo done", () => {
  expect(TodoList({ todos: [todos[0]], showDone: false })).toEqual(h("p", null, "All done"));
});

test("rows show the text", () => {
  expect(rows(TodoList({ todos, showDone: false }))[0]).toEqual(h("li", { key: 2 }, "Test"));
});
`,
      solution: `${H}

function TodoList({ todos, showDone }) {
  if (todos.length === 0) return h("p", null, "Nothing to do");
  const visible = showDone ? todos : todos.filter((todo) => !todo.done);
  if (visible.length === 0) return h("p", null, "All done");
  return h("ul", null, visible.map((todo) => h("li", { key: todo.id }, todo.text)));
}

module.exports = { TodoList, h };
`,
      hints: [
        "Conditions in components are plain JavaScript: return early for each special case.",
        "Check `todos.length` first, then filter, then check the filtered length.",
        "`const visible = showDone ? todos : todos.filter((todo) => !todo.done);` then map `visible` to keyed `li`s.",
      ],
    },
    {
      id: "lists-review-text-key",
      type: "review",
      title: "Two 'Buy milk' rows get mixed up",
      request: "Fix the 'each child in a list should have a unique key' warning in TodoRows.",
      prompt:
        "An AI fixed the warning by using the todo's text as the key. Its own tests pass, and the keys stay stable between renders. Users write whatever they like, and **two todos can have the same text**. Every todo has an `id` from the database. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "when two keys can be equal" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "TodoRows.js",
      starter: `${H}

function TodoRows({ todos }) {
  return todos.map((todo) => h("li", { key: todo.text }, todo.text));
}

module.exports = { TodoRows, h };
`,
      happyTests: `const { TodoRows } = require("./TodoRows");

const keysOf = (rows) => rows.map((row) => row.props.key);

test("every row has a key", () => {
  const rows = TodoRows({ todos: [{ id: 1, text: "Buy milk" }, { id: 2, text: "Call Ada" }] });
  expect(keysOf(rows).every((key) => key !== undefined)).toBe(true);
});

test("a todo keeps its key between renders", () => {
  const todos = [{ id: 1, text: "Buy milk" }, { id: 2, text: "Call Ada" }];
  expect(keysOf(TodoRows({ todos }))).toEqual(keysOf(TodoRows({ todos: [...todos] })));
});
`,
      tests: `const { TodoRows } = require("./TodoRows");

const keysOf = (rows) => rows.map((row) => row.props.key);

test("two todos with the same text get different keys", () => {
  const keys = keysOf(TodoRows({ todos: [{ id: 1, text: "Buy milk" }, { id: 2, text: "Buy milk" }] }));
  expect(new Set(keys).size).toBe(2);
});

test("editing the text keeps the key", () => {
  const before = TodoRows({ todos: [{ id: 1, text: "Buy milk" }] });
  const after = TodoRows({ todos: [{ id: 1, text: "Buy oat milk" }] });
  expect(after[0].props.key).toBe(before[0].props.key);
});
`,
      solution: `${H}

function TodoRows({ todos }) {
  return todos.map((todo) => h("li", { key: todo.id }, todo.text));
}

module.exports = { TodoRows, h };
`,
      testFile: "TodoRows.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const { TodoRows } = require("./TodoRows");

test("two todos with the same text have different keys", () => {
  // your test here
});
`,
      proofTest: `const { TodoRows } = require("./TodoRows");

test("two todos with the same text have different keys", () => {
  const rows = TodoRows({ todos: [{ id: 1, text: "Buy milk" }, { id: 2, text: "Buy milk" }] });
  expect(rows[0].props.key).not.toBe(rows[1].props.key);
});
`,
      risk: "boundary",
      riskNote:
        "Text isn't unique and isn't stable: two todos with the same text get the same key, and React mixes up their rows and state. Editing a todo's text changes its key, so React throws the row away and its input loses focus. Use the database id: unique and stable.",
      hints: [
        "A key must be unique among siblings and stay the same for the same item. Is the text either of those?",
        "Render two todos that both say \"Buy milk\" and compare their keys.",
        "Key by `todo.id`, which the database guarantees to be unique and never changes.",
      ],
    },
  ],
};
