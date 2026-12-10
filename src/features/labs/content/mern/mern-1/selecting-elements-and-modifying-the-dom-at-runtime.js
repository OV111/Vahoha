// Lab for the mern-1 lesson "Selecting elements and modifying the DOM at runtime".
// The runner has no real DOM, so the tests pass in small objects shaped like
// the parts of the DOM each task uses.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "dom-fix-null-element",
      type: "fix",
      title: "The header script crashes on the login page",
      prompt:
        "One script runs on every page and calls `markActive(document, id)` to highlight the current link in the nav. On the login page there is no nav, and the whole script crashes there. Fix it so it marks the link when it exists, returns `true` when it did, and returns `false` when the element isn't on the page.",
      goals: ["Adds the `active` class when the link exists", "Returns `false` instead of crashing when it doesn't", "Name the bug in one line"],
      file: "markActive.js",
      starter: `function markActive(doc, id) {
  doc.querySelector("#" + id).classList.add("active");
  return true;
}

module.exports = markActive;
`,
      tests: `const markActive = require("./markActive");

// A tiny stand-in for document: querySelector gives the element or null.
const makeDoc = (...ids) => {
  const elements = {};
  for (const id of ids) {
    elements["#" + id] = { id, classList: { names: [], add(name) { this.names.push(name); } } };
  }
  return { elements, querySelector: (selector) => elements[selector] || null };
};

test("marks the link as active", () => {
  const doc = makeDoc("home", "blog");
  markActive(doc, "blog");
  expect(doc.elements["#blog"].classList.names).toEqual(["active"]);
});

test("returns true when it marked a link", () => {
  expect(markActive(makeDoc("home"), "home")).toBe(true);
});

test("returns false on a page without the link", () => {
  expect(markActive(makeDoc(), "home")).toBe(false);
});
`,
      solution: `function markActive(doc, id) {
  const link = doc.querySelector("#" + id);
  if (!link) return false;
  link.classList.add("active");
  return true;
}

module.exports = markActive;
`,
      cause:
        "`querySelector` gives `null` when nothing matches, and reading `.classList` of `null` throws a TypeError that stops the script. Check the result before using it.",
      hints: [
        "What does `querySelector` give back when no element matches?",
        "It gives `null`, and `null.classList` throws. Keep the result in a variable and check it.",
        "`const link = doc.querySelector(\"#\" + id); if (!link) return false;` then add the class and return `true`.",
      ],
    },
    {
      id: "dom-write-find-in-tree",
      type: "write",
      title: "Search the tree like querySelector",
      prompt:
        "The DOM is a tree of objects. Here each node is `{ tag, classes, children }`. Write two functions that search **inside** a root node (not the root itself), in document order: depth first, parents before their children, top to bottom.\n\n- `findFirst(root, className)` gives the first node with that class, or `null`, like `querySelector`.\n- `findAll(root, className)` gives an array of every match, like `querySelectorAll`.",
      goals: ["`findFirst` gives the first match or null", "`findAll` gives every match in document order", "The root itself is never a match"],
      file: "find.js",
      starter: `function findFirst(root, className) {
  // your code here
}

function findAll(root, className) {
  // your code here
}

module.exports = { findFirst, findAll };
`,
      tests: `const { findFirst, findAll } = require("./find");

const node = (tag, classes = [], children = []) => ({ tag, classes, children });

const page = node("body", ["page"], [
  node("header", ["bar"], [node("a", ["link", "home"])]),
  node("main", [], [node("p", ["note"]), node("a", ["link", "more"])]),
]);

test("findFirst gives the first match", () => {
  expect(findFirst(page, "link").classes).toEqual(["link", "home"]);
});

test("findFirst gives null when nothing matches", () => {
  expect(findFirst(page, "missing")).toBe(null);
});

test("findAll gives every match in document order", () => {
  expect(findAll(page, "link").map((n) => n.classes[1])).toEqual(["home", "more"]);
});

test("findAll gives an empty array when nothing matches", () => {
  expect(findAll(page, "missing")).toEqual([]);
});

test("the root itself is not searched", () => {
  expect(findFirst(page, "page")).toBe(null);
});
`,
      solution: `function findAll(root, className) {
  const found = [];
  const visit = (node) => {
    for (const child of node.children) {
      if (child.classes.includes(className)) found.push(child);
      visit(child);
    }
  };
  visit(root);
  return found;
}

function findFirst(root, className) {
  return findAll(root, className)[0] || null;
}

module.exports = { findFirst, findAll };
`,
      hints: [
        "Visit each child, check it, then visit its children before moving on to the next child. That is document order.",
        "A small recursive `visit(node)` that loops over `node.children` does it. Start with the root's children so the root isn't checked.",
        "Collect matches in `findAll` with `visit`, then `findFirst` is just `findAll(root, className)[0] || null`.",
      ],
    },
    {
      id: "dom-review-comment-xss",
      type: "review",
      title: "The AI's comment HTML runs scripts",
      request: "Build the HTML for a comment so we can add it to the page with innerHTML.",
      prompt:
        "An AI wrote `renderComment(comment)`. The result goes straight into `list.innerHTML`. Its own tests pass. Anyone on the internet can post a comment, and **they choose both the author name and the text**. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what innerHTML does with a `<` in the text" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "renderComment.js",
      starter: `function renderComment(comment) {
  return '<li class="comment"><b>' + comment.author + "</b> " + comment.text + "</li>";
}

module.exports = renderComment;
`,
      happyTests: `const renderComment = require("./renderComment");

test("shows the author and the text", () => {
  const html = renderComment({ author: "Ada", text: "Great post" });
  expect(html).toContain("Ada");
  expect(html).toContain("Great post");
});

test("is a comment list item", () => {
  expect(renderComment({ author: "Ada", text: "Hi" }).startsWith('<li class="comment">')).toBe(true);
});
`,
      tests: `const renderComment = require("./renderComment");

test("HTML in the text is shown as text", () => {
  const html = renderComment({ author: "Eve", text: '<img src=x onerror="steal()">' });
  expect(html).not.toContain("<img");
  expect(html).toContain("&lt;img");
});

test("HTML in the author name is shown as text", () => {
  expect(renderComment({ author: "<script>", text: "hi" })).not.toContain("<script>");
});

test("an ampersand stays readable", () => {
  expect(renderComment({ author: "Ada", text: "Tom & Jerry" })).toContain("Tom &amp; Jerry");
});
`,
      solution: `// Turns text into HTML that shows exactly that text, so the browser never
// reads a user's "<" as the start of a tag.
const escapeHtml = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

function renderComment(comment) {
  return '<li class="comment"><b>' + escapeHtml(comment.author) + "</b> " + escapeHtml(comment.text) + "</li>";
}

module.exports = renderComment;
`,
      testFile: "renderComment.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const renderComment = require("./renderComment");

test("a comment can't add an element to the page", () => {
  // your test here
});
`,
      proofTest: `const renderComment = require("./renderComment");

test("a comment can't add an element to the page", () => {
  const html = renderComment({ author: "Eve", text: '<img src=x onerror="steal()">' });
  expect(html).not.toContain("<img");
});
`,
      risk: "security",
      riskNote:
        "innerHTML reads the string as HTML, so a comment containing `<img onerror=...>` becomes a real element and runs the attacker's code in every reader's browser. That is cross-site scripting (XSS): it can steal sessions. Escape `& < > \" '` before building HTML, or set `textContent` instead.",
      hints: [
        "The comment text goes into innerHTML. What happens if the text itself contains `<img ...>`?",
        "Post a comment whose text is `<img src=x onerror=\"steal()\">` and check that the HTML doesn't contain `<img`.",
        "Escape user text before you put it in: replace `&` with `&amp;` first, then `<` with `&lt;`, `>` with `&gt;`, and the quotes.",
      ],
    },
  ],
};
