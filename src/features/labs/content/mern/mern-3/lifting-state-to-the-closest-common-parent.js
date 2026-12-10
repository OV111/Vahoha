// Lab for the mern-3 lesson "Lifting state to the closest common parent".
// The runner has no React, so components are modelled as plain objects: one
// is created once and render(props) runs on every parent render, the way
// React calls your component again each time.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "lifting-fix-copied-prop",
      type: "fix",
      title: "Two prices on one page disagree",
      prompt:
        "`createPriceTag(firstProps)` is created once; after that the parent calls `render(props)` on every render, like React calls your component again. The cart total changed from $5 to $8, and the header shows **$8** while this tag still shows **$5**. Find out why it keeps an old price, then fix it so it always shows the price it is given.",
      goals: ["Shows the price from the latest props", "Two tags given the same props agree", "Name the bug in one line"],
      file: "PriceTag.js",
      starter: `function createPriceTag(firstProps) {
  const price = firstProps.price;
  return {
    render(props) {
      return "$" + price;
    },
  };
}

module.exports = createPriceTag;
`,
      tests: `const createPriceTag = require("./PriceTag");

test("shows the first price", () => {
  const tag = createPriceTag({ price: 5 });
  expect(tag.render({ price: 5 })).toBe("$5");
});

test("shows the new price after the parent changes it", () => {
  const tag = createPriceTag({ price: 5 });
  tag.render({ price: 5 });
  expect(tag.render({ price: 8 })).toBe("$8");
});

test("two tags with the same props agree", () => {
  const old = createPriceTag({ price: 5 });
  const fresh = createPriceTag({ price: 8 });
  expect(old.render({ price: 8 })).toBe(fresh.render({ price: 8 }));
});
`,
      solution: `function createPriceTag() {
  return {
    // Read the prop on every render: the parent owns the price.
    render(props) {
      return "$" + props.price;
    },
  };
}

module.exports = createPriceTag;
`,
      cause:
        "The tag copied the prop into its own variable once, when it was created, and never looked at the props again. Now there are two owners of one price, and they disagree. Read the value from props on every render: the parent is its only owner.",
      hints: [
        "When does `const price = firstProps.price` run: on every render, or once?",
        "It runs once, so the tag keeps its own old copy. The parent's new price arrives in `render(props)` and is ignored.",
        "Return `\"$\" + props.price` in `render` and drop the copy.",
      ],
    },
    {
      id: "lifting-write-shared-cart",
      type: "write",
      title: "One owner for the cart",
      prompt:
        "The header badge and the cart page both show the cart, and they must always agree. Lift the state into **one** owner. Write `createCart()`, which returns:\n\n- `items()`: the current items (start: `[]`).\n- `add(item)` and `remove(id)`: replace the items with a **new** array, then call every subscriber with it.\n- `subscribe(listener)`: registers a listener and returns a function that unsubscribes it.",
      goals: ["Starts empty", "add and remove notify every subscriber", "Every subscriber sees the same items", "Unsubscribed listeners hear nothing"],
      file: "cart.js",
      starter: `function createCart() {
  // your code here
}

module.exports = createCart;
`,
      tests: `const createCart = require("./cart");

test("starts empty", () => {
  expect(createCart().items()).toEqual([]);
});

test("add tells every subscriber", () => {
  const cart = createCart();
  const badge = jest.fn();
  const page = jest.fn();
  cart.subscribe(badge);
  cart.subscribe(page);
  cart.add({ id: 1, name: "Lamp" });
  expect(badge).toHaveBeenCalledWith([{ id: 1, name: "Lamp" }]);
  expect(page.mock.calls[0][0]).toBe(badge.mock.calls[0][0]);
});

test("remove takes the item out", () => {
  const cart = createCart();
  cart.add({ id: 1 });
  cart.add({ id: 2 });
  cart.remove(1);
  expect(cart.items()).toEqual([{ id: 2 }]);
});

test("each change makes a new array", () => {
  const cart = createCart();
  const before = cart.items();
  cart.add({ id: 1 });
  expect(cart.items()).not.toBe(before);
  expect(before).toEqual([]);
});

test("an unsubscribed listener hears nothing", () => {
  const cart = createCart();
  const listener = jest.fn();
  const unsubscribe = cart.subscribe(listener);
  unsubscribe();
  cart.add({ id: 1 });
  expect(listener).toHaveBeenCalledTimes(0);
});
`,
      solution: `function createCart() {
  let items = [];
  const listeners = new Set();

  const update = (next) => {
    items = next;
    listeners.forEach((listener) => listener(items));
  };

  return {
    items: () => items,
    add: (item) => update([...items, item]),
    remove: (id) => update(items.filter((item) => item.id !== id)),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

module.exports = createCart;
`,
      hints: [
        "Keep two private variables inside `createCart`: the items and the set of listeners.",
        "Write one `update(next)` that replaces the items and calls every listener; `add` and `remove` just build the next array and call it.",
        "`subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }` with `const listeners = new Set()`.",
      ],
    },
    {
      id: "lifting-review-copied-selection",
      type: "review",
      title: "The AI's selection shows a deleted item",
      request: "Keep track of which item is selected in the list.",
      prompt:
        "An AI wrote `createSelection(items)`. It stores the **selected item object** next to the list. Its own tests pass. In our app, users rename and delete items while one is selected, and the detail panel shows `selected()`. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what happens to the copy when the list changes" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "selection.js",
      starter: `function createSelection(items) {
  let selected = null;
  return {
    select(id) {
      selected = items.find((item) => item.id === id) || null;
    },
    rename(id, name) {
      items = items.map((item) => (item.id === id ? { ...item, name } : item));
    },
    remove(id) {
      items = items.filter((item) => item.id !== id);
    },
    selected: () => selected,
  };
}

module.exports = createSelection;
`,
      happyTests: `const createSelection = require("./selection");

const items = [{ id: 1, name: "Draft" }, { id: 2, name: "Notes" }];

test("nothing is selected at first", () => {
  expect(createSelection(items).selected()).toBe(null);
});

test("select picks the item", () => {
  const selection = createSelection(items);
  selection.select(2);
  expect(selection.selected()).toEqual({ id: 2, name: "Notes" });
});
`,
      tests: `const createSelection = require("./selection");

const items = [{ id: 1, name: "Draft" }, { id: 2, name: "Notes" }];

test("renaming the selected item shows the new name", () => {
  const selection = createSelection(items);
  selection.select(1);
  selection.rename(1, "Final");
  expect(selection.selected().name).toBe("Final");
});

test("deleting the selected item clears the selection", () => {
  const selection = createSelection(items);
  selection.select(1);
  selection.remove(1);
  expect(selection.selected()).toBe(null);
});
`,
      solution: `function createSelection(items) {
  // Store only the id: the list is the one owner of the item itself.
  let selectedId = null;
  return {
    select(id) {
      selectedId = id;
    },
    rename(id, name) {
      items = items.map((item) => (item.id === id ? { ...item, name } : item));
    },
    remove(id) {
      items = items.filter((item) => item.id !== id);
    },
    selected: () => items.find((item) => item.id === selectedId) || null,
  };
}

module.exports = createSelection;
`,
      testFile: "selection.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const createSelection = require("./selection");

test("a deleted item isn't shown as selected", () => {
  // your test here
});
`,
      proofTest: `const createSelection = require("./selection");

test("a deleted item isn't shown as selected", () => {
  const selection = createSelection([{ id: 1, name: "Draft" }]);
  selection.select(1);
  selection.remove(1);
  expect(selection.selected()).toBe(null);
});
`,
      risk: "boundary",
      riskNote:
        "The selection holds a copy of the item, so the same data now has two owners. When the item is renamed or deleted, the list changes and the copy doesn't: the panel shows an old name, or an item that no longer exists. Store only the id and look the item up in the list.",
      hints: [
        "After `remove(1)`, the list no longer has item 1. Does `selected` know?",
        "Select an item, delete it, and expect `selected()` to be `null`. The AI's copy is still there.",
        "Keep `selectedId` instead of the object, and make `selected()` find it in `items` (or give `null`).",
      ],
    },
  ],
};
