// Lab for the mern-3 lesson "Synthetic events and event pooling in React".
// The runner has no React or JSX, so each file has a tiny h() that does what
// JSX compiles to, and the tests pass in plain objects shaped like events.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

const H = `// What JSX compiles to: <button onClick={fn}>Hi</button> is h("button", { onClick: fn }, "Hi").
const h = (type, props, ...children) => ({ type, props: { ...props, children } });`;

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "react-events-fix-called-handler",
      type: "fix",
      title: "Saving on every render until it crashes",
      prompt:
        "`SaveButton` should call `onSave` when it's clicked. Instead it saves **while rendering**: the save updates state, the state update renders again, which saves again, until React stops with *Too many re-renders*. One pair of parentheses does it. Fix it.",
      goals: ["Rendering doesn't save", "A click saves once", "Name the bug in one line"],
      file: "SaveButton.js",
      starter: `${H}

function SaveButton({ onSave }) {
  return h("button", { onClick: onSave() }, "Save");
}

module.exports = { SaveButton, h };
`,
      tests: `const { SaveButton } = require("./SaveButton");

test("rendering doesn't save", () => {
  const onSave = jest.fn();
  SaveButton({ onSave });
  expect(onSave).toHaveBeenCalledTimes(0);
});

test("a click saves once", () => {
  const onSave = jest.fn();
  const button = SaveButton({ onSave });
  onSave.mockClear();
  button.props.onClick({ type: "click" });
  expect(onSave).toHaveBeenCalledTimes(1);
});
`,
      solution: `${H}

function SaveButton({ onSave }) {
  return h("button", { onClick: () => onSave() }, "Save");
}

module.exports = { SaveButton, h };
`,
      cause:
        "`onClick: onSave()` calls `onSave` right now, while rendering, and passes its return value (`undefined`) as the handler. React needs a function to call later: `onClick: onSave` or `onClick: () => onSave()`.",
      hints: [
        "What is the value of `onSave()`, and when is it worked out?",
        "With the parentheses, `onSave` runs while the component renders, and `onClick` gets whatever it returned.",
        "Pass a function: `onClick: () => onSave()` (or just `onClick: onSave`).",
      ],
    },
    {
      id: "react-events-write-keyboard",
      type: "write",
      title: "Keyboard controls for a menu",
      prompt:
        "Write `handleKeyDown(event, actions)` for a dropdown menu. `actions` has `submit`, `cancel`, `next` and `previous`.\n\n- `Enter`: `submit()`.\n- `Escape`: `cancel()`.\n- `ArrowDown` / `ArrowUp`: `next()` / `previous()`, and call `event.preventDefault()` so the page doesn't scroll.\n- Any other key: do nothing, and don't prevent the default (typing must still work).",
      goals: ["Enter submits, Escape cancels", "Arrows move and don't scroll the page", "Other keys are left alone"],
      file: "menuKeys.js",
      starter: `function handleKeyDown(event, actions) {
  // your code here
}

module.exports = handleKeyDown;
`,
      tests: `const handleKeyDown = require("./menuKeys");

const makeActions = () => ({ submit: jest.fn(), cancel: jest.fn(), next: jest.fn(), previous: jest.fn() });
const press = (key) => ({ key, preventDefault: jest.fn() });

test("Enter submits", () => {
  const actions = makeActions();
  handleKeyDown(press("Enter"), actions);
  expect(actions.submit).toHaveBeenCalledTimes(1);
});

test("Escape cancels", () => {
  const actions = makeActions();
  handleKeyDown(press("Escape"), actions);
  expect(actions.cancel).toHaveBeenCalledTimes(1);
});

test("arrows move without scrolling the page", () => {
  const actions = makeActions();
  const down = press("ArrowDown");
  const up = press("ArrowUp");
  handleKeyDown(down, actions);
  handleKeyDown(up, actions);
  expect([actions.next.mock.calls.length, actions.previous.mock.calls.length]).toEqual([1, 1]);
  expect([down.preventDefault.mock.calls.length, up.preventDefault.mock.calls.length]).toEqual([1, 1]);
});

test("other keys are left alone", () => {
  const actions = makeActions();
  const event = press("a");
  handleKeyDown(event, actions);
  expect(event.preventDefault).toHaveBeenCalledTimes(0);
  expect(Object.values(actions).every((fn) => fn.mock.calls.length === 0)).toBe(true);
});
`,
      solution: `function handleKeyDown(event, actions) {
  if (event.key === "Enter") actions.submit();
  else if (event.key === "Escape") actions.cancel();
  else if (event.key === "ArrowDown") {
    event.preventDefault();
    actions.next();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    actions.previous();
  }
}

module.exports = handleKeyDown;
`,
      hints: [
        "`event.key` tells you which key was pressed, as a name like `\"Enter\"` or `\"ArrowDown\"`.",
        "Only the arrows need `preventDefault()`: their default is scrolling. Leave every other key's default alone.",
        "An `if` / `else if` chain on `event.key`; in the two arrow branches call `event.preventDefault()` before moving.",
      ],
    },
    {
      id: "react-events-review-return-false",
      type: "review",
      title: "Every link click reloads the whole app",
      request: "Make our nav links switch pages inside the app, without a full page load.",
      prompt:
        "An AI wrote `handleLinkClick(event, navigate)` and returns `false` to stop the browser from following the link, as old HTML handlers did. Its own tests pass. In React, **the return value of a handler is ignored**. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what stops the browser's default action in React" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "handleLinkClick.js",
      starter: `function handleLinkClick(event, navigate) {
  navigate(event.currentTarget.getAttribute("href"));
  return false;
}

module.exports = handleLinkClick;
`,
      happyTests: `const handleLinkClick = require("./handleLinkClick");

const clickOn = (href) => ({ currentTarget: { getAttribute: () => href }, preventDefault: jest.fn() });

test("navigates to the link's page", () => {
  const navigate = jest.fn();
  handleLinkClick(clickOn("/about"), navigate);
  expect(navigate).toHaveBeenCalledWith("/about");
});

test("navigates once per click", () => {
  const navigate = jest.fn();
  handleLinkClick(clickOn("/blog"), navigate);
  expect(navigate).toHaveBeenCalledTimes(1);
});
`,
      tests: `const handleLinkClick = require("./handleLinkClick");

const clickOn = (href) => ({ currentTarget: { getAttribute: () => href }, preventDefault: jest.fn() });

test("the browser doesn't load the page itself", () => {
  const event = clickOn("/about");
  handleLinkClick(event, () => {});
  expect(event.preventDefault).toHaveBeenCalledTimes(1);
});
`,
      solution: `function handleLinkClick(event, navigate) {
  // React ignores a handler's return value; only preventDefault stops the browser.
  event.preventDefault();
  navigate(event.currentTarget.getAttribute("href"));
}

module.exports = handleLinkClick;
`,
      testFile: "handleLinkClick.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const handleLinkClick = require("./handleLinkClick");

test("a click doesn't trigger a full page load", () => {
  // your test here
});
`,
      proofTest: `const handleLinkClick = require("./handleLinkClick");

test("a click doesn't trigger a full page load", () => {
  const event = { currentTarget: { getAttribute: () => "/about" }, preventDefault: jest.fn() };
  handleLinkClick(event, () => {});
  expect(event.preventDefault).toHaveBeenCalled();
});
`,
      risk: "performance",
      riskNote:
        "React ignores `return false`, so the browser still follows the link: the app navigates, then the whole page reloads. Every click downloads and starts the app again and loses all state. Call `event.preventDefault()` to stop the default action.",
      hints: [
        "In React, what happens to the value a handler returns?",
        "It's ignored. Pass an event whose `preventDefault` is a `jest.fn()` and check that it was called.",
        "Call `event.preventDefault()` first, then `navigate(...)`, and drop the `return false`.",
      ],
    },
  ],
};
