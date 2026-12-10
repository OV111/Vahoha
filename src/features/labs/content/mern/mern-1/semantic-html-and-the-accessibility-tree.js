// Lab for the mern-1 lesson "Semantic HTML and the accessibility tree".
// The runner has no real DOM, so elements are plain objects
// ({ tag, attrs, text, children, onClick }) and the tests model what the
// browser and a screen reader do with them.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "semantic-fix-div-button",
      type: "fix",
      title: "The button no keyboard can press",
      prompt:
        "`makeButton(label, onPress)` builds the shop's **Buy** button. It looks perfect and works with a mouse. People who use a keyboard can't reach it with Tab, and screen readers don't announce it as a button. Fix it so it works for everyone.",
      goals: ["A mouse click still presses it", "Keyboard users can focus it and press Enter", "Screen readers hear a button", "Name the bug in one line"],
      file: "makeButton.js",
      starter: `function makeButton(label, onPress) {
  return {
    tag: "div",
    attrs: { className: "btn" },
    text: label,
    onClick: onPress,
  };
}

module.exports = makeButton;
`,
      tests: `const makeButton = require("./makeButton");

// What the browser gives each element for free.
const NATIVE_ROLES = { button: "button", a: "link", input: "textbox" };
const roleOf = (el) => (el.attrs && el.attrs.role) || NATIVE_ROLES[el.tag] || "generic";
const canFocus = (el) => ["button", "a", "input"].includes(el.tag) || (el.attrs && el.attrs.tabIndex === 0);
// Enter on a native button fires its click; nothing else does that on its own.
const pressEnter = (el) => {
  if (!canFocus(el)) return;
  if (el.tag === "button") el.onClick();
  else if (el.onKeyDown) el.onKeyDown({ key: "Enter" });
};

test("a mouse click presses it", () => {
  const onPress = jest.fn();
  makeButton("Buy", onPress).onClick();
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("keyboard users can reach it with Tab", () => {
  expect(canFocus(makeButton("Buy", () => {}))).toBe(true);
});

test("Enter presses it", () => {
  const onPress = jest.fn();
  pressEnter(makeButton("Buy", onPress));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("screen readers hear a button", () => {
  expect(roleOf(makeButton("Buy", () => {}))).toBe("button");
});

test("the label is its text", () => {
  expect(makeButton("Buy", () => {}).text).toBe("Buy");
});
`,
      solution: `function makeButton(label, onPress) {
  return {
    tag: "button",
    attrs: { type: "button", className: "btn" },
    text: label,
    onClick: onPress,
  };
}

module.exports = makeButton;
`,
      cause:
        "A `div` is only a box: it has no role, can't get focus, and Enter does nothing on it. A real `button` brings all three with it. Styling made the div look like a button, but nothing told the browser it is one.",
      hints: [
        "What does the browser know about a `div`? Is it focusable? What role does it have?",
        "A native `button` can be focused with Tab, fires `click` on Enter and Space, and has the role `button`. A div has none of that.",
        "Change `tag: \"div\"` to `tag: \"button\"` and add `type: \"button\"` to `attrs`.",
      ],
    },
    {
      id: "semantic-write-accessible-name",
      type: "write",
      title: "Work out what a screen reader says",
      prompt:
        "Write `accessibleName(el)`: the name a screen reader reads for an element `{ tag, attrs, text, children }` (every field except `tag` may be missing). The rules, in order:\n\n1. `attrs[\"aria-hidden\"]` is true: the name is `\"\"` (it is hidden from screen readers).\n2. `attrs[\"aria-label\"]` is set: that is the name.\n3. An `img`: its `attrs.alt`, or `\"\"`.\n4. Otherwise: its own `text` and the names of its children, joined with spaces, with extra spaces removed.",
      goals: ["Text content becomes the name", "aria-label wins", "An img inside gives its alt", "aria-hidden parts are skipped"],
      file: "accessibleName.js",
      starter: `function accessibleName(el) {
  // your code here
}

module.exports = accessibleName;
`,
      tests: `const accessibleName = require("./accessibleName");

test("a button's text is its name", () => {
  expect(accessibleName({ tag: "button", text: "Save" })).toBe("Save");
});

test("aria-label wins over the text", () => {
  expect(accessibleName({ tag: "button", attrs: { "aria-label": "Close dialog" }, text: "X" })).toBe("Close dialog");
});

test("an icon button is named by its image's alt", () => {
  const el = { tag: "button", children: [{ tag: "img", attrs: { alt: "Delete" } }] };
  expect(accessibleName(el)).toBe("Delete");
});

test("text from several children is joined", () => {
  const el = { tag: "a", children: [{ tag: "span", text: "Add" }, { tag: "span", text: "to cart" }] };
  expect(accessibleName(el)).toBe("Add to cart");
});

test("a hidden icon is skipped", () => {
  const el = { tag: "button", children: [{ tag: "svg", attrs: { "aria-hidden": true } }, { tag: "span", text: "Save" }] };
  expect(accessibleName(el)).toBe("Save");
});

test("an image without alt has no name", () => {
  expect(accessibleName({ tag: "img", attrs: { src: "logo.png" } })).toBe("");
});
`,
      solution: `function accessibleName(el) {
  const attrs = el.attrs || {};
  if (attrs["aria-hidden"]) return "";
  if (attrs["aria-label"]) return attrs["aria-label"];
  if (el.tag === "img") return attrs.alt || "";

  const parts = [el.text || "", ...(el.children || []).map(accessibleName)];
  return parts.join(" ").split(" ").filter(Boolean).join(" ");
}

module.exports = accessibleName;
`,
      hints: [
        "Check the rules in order and return as soon as one applies. Only the last rule needs the children.",
        "For the children, call `accessibleName` on each one: the same rules apply all the way down.",
        "Collect `[el.text || \"\", ...children.map(accessibleName)]`, join with spaces, then `split(\" \").filter(Boolean).join(\" \")` removes the extra spaces.",
      ],
    },
    {
      id: "semantic-review-unsafe-link",
      type: "review",
      title: "The AI's profile link runs code",
      request: "Make a link for the website users put in their profile. Open it in a new tab.",
      prompt:
        "An AI wrote `externalLink(url, text)`. It uses a real `a` element and opens a new tab, and its own tests pass. **Users type the URL themselves**, and the link appears on their public profile. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which URLs aren't web pages" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "externalLink.js",
      starter: `function externalLink(url, text) {
  return { tag: "a", attrs: { href: url, target: "_blank" }, text };
}

module.exports = externalLink;
`,
      happyTests: `const externalLink = require("./externalLink");

test("is a link to the URL", () => {
  const link = externalLink("https://ada.dev", "My site");
  expect([link.tag, link.attrs.href, link.text]).toEqual(["a", "https://ada.dev", "My site"]);
});

test("opens in a new tab", () => {
  expect(externalLink("https://ada.dev", "My site").attrs.target).toBe("_blank");
});
`,
      tests: `const externalLink = require("./externalLink");

test("a javascript: URL never becomes a link", () => {
  const el = externalLink("javascript:steal()", "Click me");
  expect(el.tag).not.toBe("a");
  expect(el.text).toBe("Click me");
});

test("upper case doesn't sneak past", () => {
  expect(externalLink("JavaScript:steal()", "x").tag).not.toBe("a");
});

test("the new tab can't reach back into our page", () => {
  const rel = externalLink("https://ada.dev", "My site").attrs.rel || "";
  expect(rel).toContain("noopener");
  expect(rel).toContain("noreferrer");
});
`,
      solution: `function externalLink(url, text) {
  // Only web addresses become links: a "javascript:" URL runs code on click.
  const lower = url.toLowerCase();
  if (!lower.startsWith("https://") && !lower.startsWith("http://")) {
    return { tag: "span", attrs: {}, text };
  }
  return { tag: "a", attrs: { href: url, target: "_blank", rel: "noopener noreferrer" }, text };
}

module.exports = externalLink;
`,
      testFile: "externalLink.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const externalLink = require("./externalLink");

test("a profile link can't run code", () => {
  // your test here
});
`,
      proofTest: `const externalLink = require("./externalLink");

test("a profile link can't run code", () => {
  expect(externalLink("javascript:steal()", "Click me").tag).not.toBe("a");
});
`,
      risk: "security",
      riskNote:
        "An `href` of `javascript:...` runs code in our page when someone clicks it, so any user can put a script on their public profile (XSS). Allow only `http://` and `https://` links. A page opened with `target=\"_blank\"` can also reach back through `window.opener` unless the link has `rel=\"noopener noreferrer\"`.",
      hints: [
        "An `href` doesn't have to start with `https://`. What does a link to `javascript:alert(1)` do when clicked?",
        "Call `externalLink(\"javascript:steal()\", \"Click me\")` and check that the result isn't an `a`.",
        "Lower-case the URL and make a link only if it starts with `https://` or `http://`; otherwise return a `span` with the text. Add `rel: \"noopener noreferrer\"` to real links.",
      ],
    },
  ],
};
