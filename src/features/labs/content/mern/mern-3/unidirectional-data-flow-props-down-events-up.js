// Lab for the mern-3 lesson "Unidirectional data flow: props down, events up".
// The runner has no React or JSX, so each file has a tiny h() that does what
// JSX compiles to. Calling an element's props.onClick() stands in for a click.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

const H = `// What JSX compiles to: <p className="x">Hi</p> is h("p", { className: "x" }, "Hi").
const h = (type, props, ...children) => ({ type, props: { ...props, children } });`;

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "props-fix-child-changes-prop",
      type: "fix",
      title: "The child changed its prop, nothing happened",
      prompt:
        "`Stepper` gets `value` and `onChange` from its parent and shows a **+1** button. Clicking it should raise the value, but the number on the screen never changes (and in strict mode it even throws). Find out why, then fix it so the child asks the parent for the change.",
      goals: ["A click asks the parent for value + 1", "The props object is never changed", "Name the bug in one line"],
      file: "Stepper.js",
      starter: `${H}

function Stepper(props) {
  return h("button", { onClick: () => { props.value = props.value + 1; } }, "+1");
}

module.exports = { Stepper, h };
`,
      tests: `const { Stepper } = require("./Stepper");

// React freezes props: a component may read them, never change them.
const makeProps = (value) => Object.freeze({ value, onChange: jest.fn() });

test("a click asks the parent for value + 1", () => {
  const props = makeProps(3);
  try {
    Stepper(props).props.onClick();
  } catch {
    // A failed write to frozen props lands here; the expectation below reports it.
  }
  expect(props.onChange).toHaveBeenCalledWith(4);
});

test("clicking never writes to the props", () => {
  const button = Stepper(makeProps(3));
  expect(() => button.props.onClick()).not.toThrow();
});

test("the button says +1", () => {
  expect(Stepper(makeProps(0)).props.children).toEqual(["+1"]);
});
`,
      solution: `${H}

function Stepper({ value, onChange }) {
  return h("button", { onClick: () => onChange(value + 1) }, "+1");
}

module.exports = { Stepper, h };
`,
      cause:
        "Props belong to the parent: they are read-only for the child, and changing them doesn't tell React anything, so nothing re-renders. Data flows down and requests flow up: the child calls the function it was given, `onChange(value + 1)`, and the parent updates its state.",
      hints: [
        "Who owns `value`: the Stepper or its parent? Who has to change it?",
        "The parent passed `onChange` so the child can ask for a change. Assigning to `props.value` doesn't tell anyone.",
        "`onClick: () => props.onChange(props.value + 1)` and leave the props alone.",
      ],
    },
    {
      id: "props-write-render-prop-list",
      type: "write",
      title: "A list that takes a function as a prop",
      prompt:
        "Props can be anything, including functions. Write `List({ items, renderItem, emptyText })`:\n\n- No items: return `h(\"p\", null, emptyText)`.\n- Otherwise: a `ul` with one `li` per item. Each `li` has `key: item.id`, and its child is whatever `renderItem(item)` returns.",
      goals: ["One li per item, keyed by id", "renderItem decides what each item shows", "An empty list shows emptyText"],
      file: "List.js",
      starter: `${H}

function List({ items, renderItem, emptyText }) {
  // your code here
}

module.exports = { List, h };
`,
      tests: `const { List, h } = require("./List");

const items = [{ id: "a", name: "Ada" }, { id: "b", name: "Bob" }];

test("one li per item", () => {
  const el = List({ items, renderItem: (item) => item.name, emptyText: "None" });
  expect(el.type).toBe("ul");
  expect(el.props.children.flat().map((li) => li.type)).toEqual(["li", "li"]);
});

test("each li is keyed by id", () => {
  const el = List({ items, renderItem: (item) => item.name, emptyText: "None" });
  expect(el.props.children.flat().map((li) => li.props.key)).toEqual(["a", "b"]);
});

test("renderItem decides what each item shows", () => {
  const renderItem = jest.fn((item) => h("b", null, item.name));
  const el = List({ items, renderItem, emptyText: "None" });
  expect(renderItem).toHaveBeenCalledTimes(2);
  expect(el.props.children.flat()[1].props.children).toEqual([h("b", null, "Bob")]);
});

test("an empty list shows the empty text", () => {
  expect(List({ items: [], renderItem: () => null, emptyText: "No users yet" })).toEqual(h("p", null, "No users yet"));
});
`,
      solution: `${H}

function List({ items, renderItem, emptyText }) {
  if (items.length === 0) return h("p", null, emptyText);
  return h("ul", null, items.map((item) => h("li", { key: item.id }, renderItem(item))));
}

module.exports = { List, h };
`,
      hints: [
        "Two cases: empty, and not empty. Return early for the empty one.",
        "`items.map(...)` turns each item into an `li`. Put the array straight into the `ul` as its child.",
        "`return h(\"ul\", null, items.map((item) => h(\"li\", { key: item.id }, renderItem(item))));`",
      ],
    },
    {
      id: "props-review-spread-user-data",
      type: "review",
      title: "The AI spreads user data into props",
      request: "Make an Avatar component that takes the user object from our API.",
      prompt:
        "An AI wrote `Avatar({ user })`. It spreads the user object into the `img` props, which saves typing, and its own tests pass. Users can edit **any field of their own profile** through our API, and the user object comes straight from there. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what a user could put in their profile" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "Avatar.js",
      starter: `${H}

const Avatar = ({ user }) => h("img", { ...user, className: "avatar" });

module.exports = { Avatar, h };
`,
      happyTests: `const { Avatar } = require("./Avatar");

test("shows the user's picture", () => {
  expect(Avatar({ user: { src: "/ada.png", name: "Ada" } }).props.src).toBe("/ada.png");
});

test("is an avatar image", () => {
  const el = Avatar({ user: { src: "/ada.png", name: "Ada" } });
  expect([el.type, el.props.className]).toEqual(["img", "avatar"]);
});
`,
      tests: `const { Avatar } = require("./Avatar");

test("a profile field can't inject HTML", () => {
  const user = { src: "/eve.png", name: "Eve", dangerouslySetInnerHTML: { __html: "<script>steal()</script>" } };
  expect(Avatar({ user }).props.dangerouslySetInnerHTML).toBe(undefined);
});

test("a profile field can't add an event handler", () => {
  const user = { src: "/eve.png", name: "Eve", onError: "steal()" };
  expect(Avatar({ user }).props.onError).toBe(undefined);
});

test("the image has the user's name as alt text", () => {
  expect(Avatar({ user: { src: "/ada.png", name: "Ada" } }).props.alt).toBe("Ada");
});
`,
      solution: `${H}

// Pick the fields the image needs; never spread data a user controls into props.
const Avatar = ({ user }) => h("img", { src: user.src, alt: user.name, className: "avatar" });

module.exports = { Avatar, h };
`,
      testFile: "Avatar.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const { Avatar } = require("./Avatar");

test("a user can't inject HTML through their profile", () => {
  // your test here
});
`,
      proofTest: `const { Avatar } = require("./Avatar");

test("a user can't inject HTML through their profile", () => {
  const user = { src: "/eve.png", name: "Eve", dangerouslySetInnerHTML: { __html: "<b>hi</b>" } };
  expect(Avatar({ user }).props.dangerouslySetInnerHTML).toBe(undefined);
});
`,
      risk: "security",
      riskNote:
        "Spreading the user object passes every field the user controls straight into the element's props. A profile with `dangerouslySetInnerHTML` or an event handler field becomes markup or code in every page that shows the avatar. Pass only the props the element needs: `src`, `alt`, `className`.",
      hints: [
        "`{ ...user }` copies every field. Which fields could a user add to their own profile?",
        "Give the user object a `dangerouslySetInnerHTML` field and check whether it reaches the `img` props.",
        "Name the props yourself: `h(\"img\", { src: user.src, alt: user.name, className: \"avatar\" })`.",
      ],
    },
  ],
};
