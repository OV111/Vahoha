// Lab for the mern-1 lesson "Event bubbling, delegation and removeEventListener".
// The runner has no real DOM, so each test file builds small elements with
// addEventListener, removeEventListener and closest, and a click() that
// bubbles from the target up through its parents like the browser does.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

const ELEMENTS = `const makeEl = (tag, id, parent) => {
  const el = {
    tag,
    id,
    parent: parent || null,
    children: [],
    listeners: {},
    addEventListener(type, fn) {
      this.listeners[type] = (this.listeners[type] || []).concat(fn);
    },
    removeEventListener(type, fn) {
      this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
    },
    closest(wanted) {
      let node = this;
      while (node && node.tag !== wanted) node = node.parent;
      return node || null;
    },
  };
  if (parent) parent.children.push(el);
  return el;
};

// Bubbles from the target up through its parents, like a real click.
const click = (target) => {
  const event = { type: "click", target };
  for (let node = target; node; node = node.parent) {
    for (const fn of node.listeners.click || []) fn(event);
  }
};
`;

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "events-fix-delegation",
      type: "fix",
      title: "New rows have no working delete button",
      prompt:
        "`setupDelete(list, onDelete)` runs once when the page loads. Each row (`li`) has a delete button inside it. The rows that were there at load work. Rows added **later** don't react at all. Fix it with **one** listener on the list that works for every row, now and later.",
      goals: ["Old rows can be deleted", "Rows added later can be deleted", "A click on the list itself deletes nothing", "Name the bug in one line"],
      file: "setupDelete.js",
      starter: `function setupDelete(list, onDelete) {
  for (const row of list.children) {
    row.addEventListener("click", () => onDelete(row.id));
  }
}

module.exports = setupDelete;
`,
      tests: `const setupDelete = require("./setupDelete");

${ELEMENTS}
const makeList = () => {
  const list = makeEl("ul", "list");
  for (const id of ["a", "b"]) makeEl("button", "del-" + id, makeEl("li", id, list));
  return list;
};

test("deletes a row that was there at load", () => {
  const list = makeList();
  const onDelete = jest.fn();
  setupDelete(list, onDelete);
  click(list.children[0].children[0]);
  expect(onDelete).toHaveBeenCalledWith("a");
});

test("deletes a row added later", () => {
  const list = makeList();
  const onDelete = jest.fn();
  setupDelete(list, onDelete);
  const button = makeEl("button", "del-c", makeEl("li", "c", list));
  click(button);
  expect(onDelete).toHaveBeenCalledWith("c");
});

test("one click deletes one row", () => {
  const list = makeList();
  const onDelete = jest.fn();
  setupDelete(list, onDelete);
  click(list.children[1].children[0]);
  expect(onDelete).toHaveBeenCalledTimes(1);
});

test("a click on the list itself deletes nothing", () => {
  const list = makeList();
  const onDelete = jest.fn();
  setupDelete(list, onDelete);
  click(list);
  expect(onDelete).toHaveBeenCalledTimes(0);
});
`,
      solution: `function setupDelete(list, onDelete) {
  // One listener on the parent: clicks bubble up from every row, even new ones.
  list.addEventListener("click", (event) => {
    const row = event.target.closest("li");
    if (row) onDelete(row.id);
  });
}

module.exports = setupDelete;
`,
      cause:
        "The loop adds a listener to each row that exists when it runs. A row added later never got one. Clicks bubble up, so one listener on the list (delegation) sees clicks from every row, and `event.target.closest(\"li\")` finds which one.",
      hints: [
        "When the loop runs, which rows exist? Who adds a listener to a row created afterwards?",
        "A click on a button bubbles up through its `li` to the `ul`. The list is always there, so listen on the list.",
        "`list.addEventListener(\"click\", (event) => { const row = event.target.closest(\"li\"); if (row) onDelete(row.id); });`",
      ],
    },
    {
      id: "events-write-once",
      type: "write",
      title: "A listener that runs only once",
      prompt:
        "Write `once(target, type, handler)`. It adds a listener that calls `handler` with the event the **first** time the event happens, and then removes itself, so the target keeps no listener behind. Remember: `removeEventListener` removes a listener only when you pass the **same function** you added.",
      goals: ["`handler` gets the first event", "Later events don't call it", "No listener is left behind"],
      file: "once.js",
      starter: `function once(target, type, handler) {
  // your code here
}

module.exports = once;
`,
      tests: `const once = require("./once");

${ELEMENTS}
test("the handler gets the first event", () => {
  const button = makeEl("button", "go");
  const handler = jest.fn();
  once(button, "click", handler);
  click(button);
  expect(handler).toHaveBeenCalledTimes(1);
  expect(handler.mock.calls[0][0].target).toBe(button);
});

test("later events don't call it again", () => {
  const button = makeEl("button", "go");
  const handler = jest.fn();
  once(button, "click", handler);
  click(button);
  click(button);
  expect(handler).toHaveBeenCalledTimes(1);
});

test("no listener is left behind", () => {
  const button = makeEl("button", "go");
  once(button, "click", () => {});
  click(button);
  expect(button.listeners.click.length).toBe(0);
});
`,
      solution: `function once(target, type, handler) {
  // A named function, so removeEventListener gets the very same one.
  function listener(event) {
    target.removeEventListener(type, listener);
    handler(event);
  }
  target.addEventListener(type, listener);
}

module.exports = once;
`,
      hints: [
        "The listener has to remove itself, so it needs a way to refer to itself.",
        "Give it a name: `function listener(event) { ... }`. Inside, call `target.removeEventListener(type, listener)` with that same function.",
        "`function listener(event) { target.removeEventListener(type, listener); handler(event); } target.addEventListener(type, listener);`",
      ],
    },
    {
      id: "events-review-listener-leak",
      type: "review",
      title: "The AI's stop() stops nothing",
      request: "Track clicks on a page for analytics, and give me a function to stop tracking.",
      prompt:
        "An AI wrote `trackClicks(target, send)`. It returns `stop()`. Its own tests pass. Our single-page app starts tracking when a page opens and calls `stop()` when you leave it, so a user who visits **50 pages** starts and stops it 50 times. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what `stop()` actually removes" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "trackClicks.js",
      starter: `function trackClicks(target, send) {
  target.addEventListener("click", (event) => send(event.target.id));
  return function stop() {
    target.removeEventListener("click", (event) => send(event.target.id));
  };
}

module.exports = trackClicks;
`,
      happyTests: `const trackClicks = require("./trackClicks");

${ELEMENTS}
test("sends the id of what was clicked", () => {
  const body = makeEl("body", "body");
  const button = makeEl("button", "buy", body);
  const send = jest.fn();
  trackClicks(body, send);
  click(button);
  expect(send).toHaveBeenCalledWith("buy");
});

test("returns a stop function", () => {
  expect(typeof trackClicks(makeEl("body", "body"), () => {})).toBe("function");
});
`,
      tests: `const trackClicks = require("./trackClicks");

${ELEMENTS}
test("after stop, clicks are not sent", () => {
  const body = makeEl("body", "body");
  const button = makeEl("button", "buy", body);
  const send = jest.fn();
  const stop = trackClicks(body, send);
  stop();
  click(button);
  expect(send).toHaveBeenCalledTimes(0);
});

test("starting and stopping leaves no listeners behind", () => {
  const body = makeEl("body", "body");
  for (let i = 0; i < 3; i++) trackClicks(body, () => {})();
  expect(body.listeners.click.length).toBe(0);
});
`,
      solution: `function trackClicks(target, send) {
  const onClick = (event) => send(event.target.id);
  target.addEventListener("click", onClick);
  // Removing needs the same function object that was added.
  return function stop() {
    target.removeEventListener("click", onClick);
  };
}

module.exports = trackClicks;
`,
      testFile: "trackClicks.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const trackClicks = require("./trackClicks");

// makeEl(tag, id, parent) builds an element; click(el) bubbles a click from it.
${ELEMENTS}
test("after stop, nothing is tracked", () => {
  // your test here
});
`,
      proofTest: `const trackClicks = require("./trackClicks");

${ELEMENTS}
test("after stop, nothing is tracked", () => {
  const body = makeEl("body", "body");
  const send = jest.fn();
  trackClicks(body, send)();
  click(body);
  expect(send).toHaveBeenCalledTimes(0);
});
`,
      risk: "performance",
      riskNote:
        "`stop()` passes a new arrow function to `removeEventListener`, and a new function is never the one that was added, so nothing is removed. Every page visit adds one more listener that never goes away: memory grows and each click runs dozens of handlers (and sends duplicate analytics). Keep the handler in a variable and remove that same one.",
      hints: [
        "Two arrow functions with the same code: are they the same function?",
        "Call `stop()`, then click. If `send` still runs, the listener was never removed.",
        "Store the handler once: `const onClick = (event) => send(event.target.id);` add it, and remove `onClick` in `stop`.",
      ],
    },
  ],
};
