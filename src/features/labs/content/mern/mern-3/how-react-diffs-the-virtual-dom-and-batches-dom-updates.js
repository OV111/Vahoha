// Lab for the mern-3 lesson "How React diffs the virtual DOM and batches DOM updates".
// The runner has no React, so these tasks rebuild the comparisons React makes:
// memo's shallow compare and matching children by key.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "rendering-fix-shallow-equal",
      type: "fix",
      title: "memo skips a render it shouldn't",
      prompt:
        "Our `memo` calls `shallowEqual(prev, next)` and skips the render when it returns `true`. The parent started passing a new `badge` prop, and the child **never shows it**. Find out why the comparison says nothing changed, then fix it so it is true only when both objects have the same keys with the same values (compared with `Object.is`).",
      goals: ["Same props give true", "A changed value gives false", "An added or removed prop gives false", "Name the bug in one line"],
      file: "shallowEqual.js",
      starter: `function shallowEqual(prev, next) {
  return Object.keys(prev).every((key) => prev[key] === next[key]);
}

module.exports = shallowEqual;
`,
      tests: `const shallowEqual = require("./shallowEqual");

test("the same values are equal", () => {
  expect(shallowEqual({ id: 1, name: "Ada" }, { id: 1, name: "Ada" })).toBe(true);
});

test("a changed value is not equal", () => {
  expect(shallowEqual({ id: 1 }, { id: 2 })).toBe(false);
});

test("an added prop is not equal", () => {
  expect(shallowEqual({ id: 1 }, { id: 1, badge: "new" })).toBe(false);
});

test("a removed prop is not equal", () => {
  expect(shallowEqual({ id: 1, badge: undefined }, { id: 1 })).toBe(false);
});

test("objects are compared by reference, not content", () => {
  const style = { color: "red" };
  expect(shallowEqual({ style }, { style })).toBe(true);
  expect(shallowEqual({ style: { color: "red" } }, { style: { color: "red" } })).toBe(false);
});
`,
      solution: `function shallowEqual(prev, next) {
  const prevKeys = Object.keys(prev);
  const nextKeys = Object.keys(next);
  if (prevKeys.length !== nextKeys.length) return false;
  return prevKeys.every((key) => Object.hasOwn(next, key) && Object.is(prev[key], next[key]));
}

module.exports = shallowEqual;
`,
      cause:
        "It only looked at the keys of `prev`. A prop that is new in `next` was never checked, so the props looked equal and memo skipped the render. Compare the number of keys too, and check that each key exists in both.",
      hints: [
        "Which object's keys does the loop go through? What about a key that only `next` has?",
        "`{ id: 1 }` vs `{ id: 1, badge: \"new\" }`: the loop only checks `id`, which matches.",
        "Return `false` when the two objects have a different number of keys, and require `Object.hasOwn(next, key)` for each key.",
      ],
    },
    {
      id: "rendering-write-plan-by-key",
      type: "write",
      title: "Match children by key",
      prompt:
        "Between two renders, React matches a list's children by key: same key means the same component, which keeps its state. Write `planUpdate(oldKeys, newKeys)` that returns `{ kept, added, removed }`:\n\n- `kept`: keys in both lists, in the **new** order.\n- `added`: keys only in the new list, in the new order.\n- `removed`: keys only in the old list, in the old order.",
      goals: ["Kept keys follow the new order", "New keys are added", "Missing keys are removed"],
      file: "planUpdate.js",
      starter: `function planUpdate(oldKeys, newKeys) {
  // your code here
}

module.exports = planUpdate;
`,
      tests: `const planUpdate = require("./planUpdate");

test("nothing changed", () => {
  expect(planUpdate(["a", "b"], ["a", "b"])).toEqual({ kept: ["a", "b"], added: [], removed: [] });
});

test("an item added at the top", () => {
  expect(planUpdate(["a", "b"], ["z", "a", "b"])).toEqual({ kept: ["a", "b"], added: ["z"], removed: [] });
});

test("an item removed", () => {
  expect(planUpdate(["a", "b", "c"], ["a", "c"])).toEqual({ kept: ["a", "c"], added: [], removed: ["b"] });
});

test("reordered items are kept, in the new order", () => {
  expect(planUpdate(["a", "b", "c"], ["c", "a", "d"])).toEqual({ kept: ["c", "a"], added: ["d"], removed: ["b"] });
});
`,
      solution: `function planUpdate(oldKeys, newKeys) {
  const before = new Set(oldKeys);
  const after = new Set(newKeys);
  return {
    kept: newKeys.filter((key) => before.has(key)),
    added: newKeys.filter((key) => !before.has(key)),
    removed: oldKeys.filter((key) => !after.has(key)),
  };
}

module.exports = planUpdate;
`,
      hints: [
        "Each result is one of the two lists, filtered by whether a key is in the other list.",
        "Turn each list into a `Set` so \"is this key in the other list?\" is one `has` call.",
        "`kept` and `added` filter `newKeys` by `before.has(key)`; `removed` filters `oldKeys` by `!after.has(key)`.",
      ],
    },
    {
      id: "rendering-review-new-props-each-render",
      type: "review",
      title: "The AI's memoized rows render every time",
      request: "Build the props for our memoized Row so a row only renders when its item changes.",
      prompt:
        "An AI wrote `rowProps(item, onSelect)`. The list calls it on every render for each of its **2,000 rows**, and passes the result to a `Row` wrapped in `memo`, which compares props with a shallow compare. Its own tests pass, but typing in the search box is slow and the profiler shows every row rendering on every key press. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which props are new on every render" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "rowProps.js",
      starter: `function rowProps(item, onSelect) {
  return {
    item,
    style: { padding: 8 },
    onSelect: () => onSelect(item.id),
  };
}

module.exports = rowProps;
`,
      happyTests: `const rowProps = require("./rowProps");

test("passes the item", () => {
  const item = { id: 1, name: "Lamp" };
  expect(rowProps(item, () => {}).item).toBe(item);
});

test("rows are padded", () => {
  expect(rowProps({ id: 1 }, () => {}).style.padding).toBe(8);
});

test("a row can select its item", () => {
  const onSelect = jest.fn();
  const props = rowProps({ id: 7 }, onSelect);
  props.onSelect(props.item.id);
  expect(onSelect).toHaveBeenCalledWith(7);
});
`,
      tests: `const rowProps = require("./rowProps");

// What memo does: skip the render when every prop is the same value.
const shallowEqual = (a, b) =>
  Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((key) => Object.is(a[key], b[key]));

test("an unchanged row gets equal props on the next render", () => {
  const item = { id: 1, name: "Lamp" };
  const onSelect = () => {};
  expect(shallowEqual(rowProps(item, onSelect), rowProps(item, onSelect))).toBe(true);
});

test("a changed item still gives new props", () => {
  const onSelect = () => {};
  expect(shallowEqual(rowProps({ id: 1 }, onSelect), rowProps({ id: 1 }, onSelect))).toBe(false);
});
`,
      solution: `// Created once, so every render passes the very same object.
const ROW_STYLE = { padding: 8 };

function rowProps(item, onSelect) {
  // Pass the parent's stable onSelect itself; the Row calls onSelect(item.id).
  return { item, style: ROW_STYLE, onSelect };
}

module.exports = rowProps;
`,
      testFile: "rowProps.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const rowProps = require("./rowProps");

test("memo can skip an unchanged row", () => {
  // your test here
});
`,
      proofTest: `const rowProps = require("./rowProps");

test("memo can skip an unchanged row", () => {
  const item = { id: 1 };
  const onSelect = () => {};
  const first = rowProps(item, onSelect);
  const second = rowProps(item, onSelect);
  expect(second.style).toBe(first.style);
  expect(second.onSelect).toBe(first.onSelect);
});
`,
      risk: "performance",
      riskNote:
        "`{ padding: 8 }` and `() => onSelect(item.id)` are new objects on every call, and memo compares props by reference, so every row looks changed and all 2,000 render on every key press. Hoist constants out of the render and pass stable functions, so an unchanged row gets the same props and memo can skip it.",
      hints: [
        "memo compares each prop with `Object.is`. Is `{ padding: 8 }` from one call the same object as from the next?",
        "Call `rowProps` twice with the same item and handler, then compare `style` and `onSelect` with `toBe`.",
        "Move the style into a constant outside the function, and pass `onSelect` itself instead of wrapping it in a new arrow.",
      ],
    },
  ],
};
