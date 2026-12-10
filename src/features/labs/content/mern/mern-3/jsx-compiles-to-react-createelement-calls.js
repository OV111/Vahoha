// Lab for the mern-3 lesson "JSX compiles to React.createElement calls".
// The runner has no React or JSX, so each file has a tiny h() that does what
// JSX compiles to: it returns a plain element object.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

const H = `// What JSX compiles to: <p className="x">Hi</p> is h("p", { className: "x" }, "Hi").
const h = (type, props, ...children) => ({ type, props: { ...props, children } });`;

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "jsx-fix-missing-return",
      type: "fix",
      title: "The card renders nothing, and no error",
      prompt:
        "`Card` should render an `article` with the title in an `h2` and the body in a `p`. The page shows **nothing** and there is no error in the console. Find out why the component gives nothing back, then fix it.",
      goals: ["`Card` returns an article element", "The title is in an h2, the body in a p", "Name the bug in one line"],
      file: "Card.js",
      starter: `${H}

const Card = ({ title, body }) => {
  h("article", { className: "card" }, h("h2", null, title), h("p", null, body));
};

module.exports = { Card, h };
`,
      tests: `const { Card } = require("./Card");

test("returns an article", () => {
  const el = Card({ title: "Hi", body: "There" });
  expect(el && el.type).toBe("article");
});

test("the title is in an h2", () => {
  expect(Card({ title: "Hi", body: "There" }).props.children[0]).toEqual({ type: "h2", props: { children: ["Hi"] } });
});

test("the body is in a p", () => {
  expect(Card({ title: "Hi", body: "There" }).props.children[1]).toEqual({ type: "p", props: { children: ["There"] } });
});
`,
      solution: `${H}

const Card = ({ title, body }) =>
  h("article", { className: "card" }, h("h2", null, title), h("p", null, body));

module.exports = { Card, h };
`,
      cause:
        "An arrow function with a `{ }` body needs `return`. Without it the element is created and thrown away, and the component returns `undefined`, which React renders as nothing. Drop the braces (or add `return`) so the element is returned.",
      hints: [
        "Call `Card({ title: \"Hi\", body: \"There\" })` in your head. What does it return?",
        "An arrow function with curly braces returns nothing unless you write `return`. JSX is just a function call, so the same rule applies.",
        "Remove the braces: `const Card = ({ title, body }) => h(\"article\", ...);` or write `return h(...)` inside them.",
      ],
    },
    {
      id: "jsx-write-render-to-html",
      type: "write",
      title: "Turn elements into HTML",
      prompt:
        "JSX creates objects, not HTML. Write `render(node)`, which turns them into an HTML string, like React does on the server:\n\n- Text and numbers render as themselves.\n- `null`, `undefined`, `true` and `false` render nothing.\n- Arrays render each item.\n- If `type` is a **function** (a component, capital letter), call it with the props and render what it returns.\n- Otherwise it's an HTML tag: `<type attrs>children</type>`. Every prop except `children` becomes an attribute (`name=\"value\"`), and `className` becomes `class`.",
      goals: ["Tags with attributes", "className becomes class", "Booleans and null render nothing", "Components are called with their props"],
      file: "render.js",
      starter: `${H}

function render(node) {
  // your code here
}

module.exports = { render, h };
`,
      tests: `const { render, h } = require("./render");

test("a tag with text", () => {
  expect(render(h("p", null, "Hi"))).toBe("<p>Hi</p>");
});

test("props become attributes, className becomes class", () => {
  expect(render(h("a", { href: "/docs", className: "link" }, "Docs"))).toBe('<a href="/docs" class="link">Docs</a>');
});

test("nested tags and numbers", () => {
  expect(render(h("ul", null, h("li", null, 1), h("li", null, 2)))).toBe("<ul><li>1</li><li>2</li></ul>");
});

test("false, null and undefined render nothing", () => {
  expect(render(h("p", null, false, null, "ok", undefined))).toBe("<p>ok</p>");
});

test("a list from map renders each item", () => {
  expect(render(h("ul", null, ["a", "b"].map((x) => h("li", null, x))))).toBe("<ul><li>a</li><li>b</li></ul>");
});

test("a component is called with its props", () => {
  const Hello = ({ name }) => h("b", null, "Hi " + name);
  expect(render(h(Hello, { name: "Ada" }))).toBe("<b>Hi Ada</b>");
});
`,
      solution: `${H}

function render(node) {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(render).join("");
  if (typeof node.type === "function") return render(node.type(node.props));

  const { children, ...attrs } = node.props;
  const attrText = Object.entries(attrs)
    .map(([name, value]) => " " + (name === "className" ? "class" : name) + '="' + value + '"')
    .join("");
  return "<" + node.type + attrText + ">" + render(children) + "</" + node.type + ">";
}

module.exports = { render, h };
`,
      hints: [
        "Handle each kind of node in turn, simplest first: nothing, text, arrays, components, tags.",
        "Children are an array, and arrays render each item, so `render(children)` handles them. A component's `type` is a function: `render(node.type(node.props))`.",
        "For a tag: `const { children, ...attrs } = node.props;` build ` name=\"value\"` for each attr (with className renamed), then `\"<\" + type + attrText + \">\" + render(children) + \"</\" + type + \">\"`.",
      ],
    },
    {
      id: "jsx-review-zero-badge",
      type: "review",
      title: "An empty cart shows a stray 0",
      request: "Show a cart badge with '3 items', and nothing when the cart is empty.",
      prompt:
        "An AI wrote `CartBadge` with `count && ...`, the usual JSX way to show something conditionally. Its own tests pass. In React, `false`, `null` and `undefined` render nothing, **but numbers render**. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what `count && x` gives when count is 0" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "CartBadge.js",
      starter: `${H}

function CartBadge({ count }) {
  return h("span", { className: "badge" }, count && h("b", null, count + " items"));
}

module.exports = { CartBadge, h };
`,
      happyTests: `const { CartBadge } = require("./CartBadge");

// Renders text like React: false, null, undefined and true show nothing; numbers show.
const text = (node) => {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  return text(node.props.children);
};

test("shows the number of items", () => {
  expect(text(CartBadge({ count: 3 }))).toBe("3 items");
});

test("is a badge", () => {
  expect(CartBadge({ count: 2 }).props.className).toBe("badge");
});
`,
      tests: `const { CartBadge } = require("./CartBadge");

const text = (node) => {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  return text(node.props.children);
};

test("an empty cart shows nothing", () => {
  expect(text(CartBadge({ count: 0 }))).toBe("");
});

test("a full cart still shows its count", () => {
  expect(text(CartBadge({ count: 5 }))).toBe("5 items");
});
`,
      solution: `${H}

function CartBadge({ count }) {
  // A plain boolean condition: count && ... would render the 0 itself.
  return h("span", { className: "badge" }, count > 0 ? h("b", null, count + " items") : null);
}

module.exports = { CartBadge, h };
`,
      testFile: "CartBadge.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const { CartBadge } = require("./CartBadge");

test("an empty cart shows no 0", () => {
  // your test here
});
`,
      proofTest: `const { CartBadge } = require("./CartBadge");

test("an empty cart shows no 0", () => {
  expect(CartBadge({ count: 0 }).props.children).not.toContain(0);
});
`,
      risk: "boundary",
      riskNote:
        "`count && x` gives `count` itself when it is falsy. For `0` that is the number 0, and React renders numbers, so an empty cart shows a stray `0`. Use a real boolean: `count > 0 ? x : null`.",
      hints: [
        "`&&` doesn't give `true` or `false`: it gives one of its two sides. Which one, when `count` is 0?",
        "`0 && anything` is `0`, and React renders the number. Check the children of `CartBadge({ count: 0 })`.",
        "Make the condition a boolean: `count > 0 ? h(\"b\", null, count + \" items\") : null`.",
      ],
    },
  ],
};
