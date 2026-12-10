// Lab for the mern-1 lesson "Mobile-first breakpoints with min-width media queries".
// The runner can't apply CSS, so these tasks compute what the cascade picks
// at a given screen width.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "responsive-fix-query-order",
      type: "fix",
      title: "Wide screens get the tablet layout",
      prompt:
        "`columnsFor(width)` mirrors our CSS: one column by default, `min-width: 640px` gives 2, `min-width: 1024px` gives 3. Like the CSS, it applies the rules **in order and the later one wins**. Phones and tablets are right, but a `1200px` laptop gets 2 columns. Fix it.",
      goals: ["Phones get 1 column", "From 640px: 2 columns", "From 1024px: 3 columns", "Name the bug in one line"],
      file: "columnsFor.js",
      starter: `function columnsFor(width) {
  let columns = 1;
  if (width >= 1024) columns = 3;
  if (width >= 640) columns = 2;
  return columns;
}

module.exports = columnsFor;
`,
      tests: `const columnsFor = require("./columnsFor");

test("a phone gets 1 column", () => {
  expect(columnsFor(375)).toBe(1);
});

test("a tablet gets 2 columns", () => {
  expect(columnsFor(800)).toBe(2);
});

test("a laptop gets 3 columns", () => {
  expect(columnsFor(1200)).toBe(3);
});

test("the breakpoints themselves", () => {
  expect([columnsFor(639), columnsFor(640), columnsFor(1023), columnsFor(1024)]).toEqual([1, 2, 2, 3]);
});
`,
      solution: `function columnsFor(width) {
  let columns = 1;
  // Mobile first: smallest min-width first, so the larger ones can override.
  if (width >= 640) columns = 2;
  if (width >= 1024) columns = 3;
  return columns;
}

module.exports = columnsFor;
`,
      cause:
        "At 1200px both `min-width` rules match, and the later one wins. The 640px rule came last, so it overrode the 1024px one. With mobile first, write min-width rules from small to large so each wider rule can override the narrower ones.",
      hints: [
        "At 1200px, which of the two `if`s are true? Which one runs last?",
        "Both match, and the last assignment wins, just like the later rule in CSS. Here the last one is the smaller breakpoint.",
        "Swap the two lines: check `>= 640` first, then `>= 1024`.",
      ],
    },
    {
      id: "responsive-write-pick-value",
      type: "write",
      title: "Pick the value for a screen width",
      prompt:
        "Write `pickValue(width, base, rules)`. `base` is the mobile-first value. `rules` is an array of `{ minWidth, value }`, like min-width media queries, in **any** order. Return the value of the rule with the **largest** `minWidth` that still matches (`width >= minWidth`), or `base` when none match.",
      goals: ["No match gives the base value", "The largest matching breakpoint wins", "Works whatever the order of the rules"],
      file: "pickValue.js",
      starter: `function pickValue(width, base, rules) {
  // your code here
}

module.exports = pickValue;
`,
      tests: `const pickValue = require("./pickValue");

const fontSizes = [
  { minWidth: 1024, value: 20 },
  { minWidth: 640, value: 18 },
];

test("below every breakpoint gives the base value", () => {
  expect(pickValue(375, 16, fontSizes)).toBe(16);
});

test("between breakpoints gives the lower one", () => {
  expect(pickValue(800, 16, fontSizes)).toBe(18);
});

test("above every breakpoint gives the largest", () => {
  expect(pickValue(1440, 16, fontSizes)).toBe(20);
});

test("a breakpoint matches at exactly its width", () => {
  expect(pickValue(640, 16, fontSizes)).toBe(18);
});

test("no rules gives the base value", () => {
  expect(pickValue(1000, 16, [])).toBe(16);
});
`,
      solution: `function pickValue(width, base, rules) {
  let best = null;
  for (const rule of rules) {
    if (width >= rule.minWidth && (best === null || rule.minWidth > best.minWidth)) best = rule;
  }
  return best ? best.value : base;
}

module.exports = pickValue;
`,
      hints: [
        "Several rules can match at once. Which one should win?",
        "Keep the best match so far: a rule replaces it if it matches and has a larger `minWidth`.",
        "Loop with `let best = null`; at the end `return best ? best.value : base;`",
      ],
    },
    {
      id: "responsive-review-device-breakpoints",
      type: "review",
      title: "The AI's layout only knows iPhones",
      request: "Choose the phone, tablet or desktop layout for a screen width.",
      prompt:
        "An AI wrote `layoutFor(width)`. Its own tests pass on the widths of popular devices. Our rule: **breakpoints sit where the content breaks**: under `640px` the cards stack (phone), from `640px` two columns (tablet), from `1024px` the sidebar fits (desktop). Real screens come in every width. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "a phone width the AI never listed" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "layoutFor.js",
      starter: `function layoutFor(width) {
  if (width === 375 || width === 390 || width === 430) return "phone";
  if (width === 768 || width === 820) return "tablet";
  return "desktop";
}

module.exports = layoutFor;
`,
      happyTests: `const layoutFor = require("./layoutFor");

test("an iPhone gets the phone layout", () => {
  expect(layoutFor(390)).toBe("phone");
});

test("an iPad gets the tablet layout", () => {
  expect(layoutFor(768)).toBe("tablet");
});

test("a laptop gets the desktop layout", () => {
  expect(layoutFor(1440)).toBe("desktop");
});
`,
      tests: `const layoutFor = require("./layoutFor");

test("any width under 640px is a phone", () => {
  expect([360, 412, 600].map(layoutFor)).toEqual(["phone", "phone", "phone"]);
});

test("640px up to 1023px is a tablet", () => {
  expect([640, 900, 1023].map(layoutFor)).toEqual(["tablet", "tablet", "tablet"]);
});

test("1024px and up is a desktop", () => {
  expect(layoutFor(1024)).toBe("desktop");
});
`,
      solution: `function layoutFor(width) {
  // Ranges, not device sizes: every width falls into exactly one layout.
  if (width < 640) return "phone";
  if (width < 1024) return "tablet";
  return "desktop";
}

module.exports = layoutFor;
`,
      testFile: "layoutFor.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const layoutFor = require("./layoutFor");

test("an Android phone gets the phone layout", () => {
  // your test here
});
`,
      proofTest: `const layoutFor = require("./layoutFor");

test("an Android phone gets the phone layout", () => {
  expect(layoutFor(360)).toBe("phone");
});
`,
      risk: "boundary",
      riskNote:
        "Matching exact device widths leaves every other width out: a 360px Android phone or a resized window falls through to the desktop layout with a sidebar that doesn't fit. Breakpoints are ranges, placed where the content breaks, so every width gets a layout.",
      hints: [
        "Phones come in many widths. What does the AI return for 360px?",
        "Anything not on its list falls through to \"desktop\". Test a common Android width and expect \"phone\".",
        "Use ranges: `if (width < 640) return \"phone\"; if (width < 1024) return \"tablet\"; return \"desktop\";`",
      ],
    },
  ],
};
