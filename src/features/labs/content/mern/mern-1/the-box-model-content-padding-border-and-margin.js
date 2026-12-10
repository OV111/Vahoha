// Lab for the mern-1 lesson "The box model: content, padding, border and margin".
// The runner can't lay out CSS, so these tasks compute what the browser
// computes: the size a box really takes on the page.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "box-fix-content-box-width",
      type: "fix",
      title: "Two 50% boxes don't fit side by side",
      prompt:
        "Our layout checker calls `fitsInRow(containerWidth, boxes)` to warn when boxes won't fit on one line. Each box is `{ width, padding, border, margin, boxSizing }`, where `padding`, `border` and `margin` are per side. It says two `200px` boxes fit in `400px`, but the browser wraps them. Fix it so it counts the space each box really takes.",
      goals: ["content-box adds padding and border to the width", "border-box keeps them inside the width", "Margins take space too", "Name the bug in one line"],
      file: "fitsInRow.js",
      starter: `function fitsInRow(containerWidth, boxes) {
  const used = boxes.reduce((sum, box) => sum + box.width, 0);
  return used <= containerWidth;
}

module.exports = fitsInRow;
`,
      tests: `const fitsInRow = require("./fitsInRow");

const box = (overrides) => ({ width: 200, padding: 0, border: 0, margin: 0, boxSizing: "content-box", ...overrides });

test("plain boxes that add up exactly fit", () => {
  expect(fitsInRow(400, [box(), box()])).toBe(true);
});

test("content-box padding makes them too wide", () => {
  expect(fitsInRow(400, [box({ padding: 10 }), box({ padding: 10 })])).toBe(false);
});

test("content-box borders make them too wide", () => {
  expect(fitsInRow(400, [box({ border: 1 }), box()])).toBe(false);
});

test("border-box keeps padding and border inside the width", () => {
  const b = box({ padding: 10, border: 1, boxSizing: "border-box" });
  expect(fitsInRow(400, [b, b])).toBe(true);
});

test("margins take space too", () => {
  const b = box({ margin: 5, boxSizing: "border-box" });
  expect(fitsInRow(400, [b, b])).toBe(false);
});
`,
      solution: `// The space a box takes in its row: its border box plus margins.
function outerWidth(box) {
  const borderBox = box.boxSizing === "border-box" ? box.width : box.width + 2 * box.padding + 2 * box.border;
  return borderBox + 2 * box.margin;
}

function fitsInRow(containerWidth, boxes) {
  const used = boxes.reduce((sum, box) => sum + outerWidth(box), 0);
  return used <= containerWidth;
}

module.exports = fitsInRow;
`,
      cause:
        "With the default `box-sizing: content-box`, `width` is only the content: padding and border are added on top, and margins come on top of that. Two `width: 50%` boxes with padding are wider than 100%, so they wrap. Count padding and border for content-box, and margins always.",
      hints: [
        "With `box-sizing: content-box`, what does `width` measure: the whole visible box, or only the content?",
        "Visible width = width + padding on both sides + border on both sides (content-box), or just width (border-box). Then add the margin on both sides.",
        "Write an `outerWidth(box)` helper with that formula and sum it instead of `box.width`.",
      ],
    },
    {
      id: "box-write-margin-collapse",
      type: "write",
      title: "Stack blocks with collapsing margins",
      prompt:
        "Write `stackHeight(blocks)`: the total height of block elements stacked top to bottom inside a padded parent. Each block is `{ height, marginTop, marginBottom }` (height includes padding and border; margins are never negative). Between two neighbours the vertical margins **collapse**: the gap is the larger margin, not the sum. The first block's top margin and the last block's bottom margin count in full. An empty list is `0`.",
      goals: ["One block: margins plus height", "Neighbouring margins collapse to the larger one", "An empty list is 0"],
      file: "stackHeight.js",
      starter: `function stackHeight(blocks) {
  // your code here
}

module.exports = stackHeight;
`,
      tests: `const stackHeight = require("./stackHeight");

const block = (height, marginTop, marginBottom) => ({ height, marginTop, marginBottom });

test("an empty stack is 0", () => {
  expect(stackHeight([])).toBe(0);
});

test("one block counts both margins", () => {
  expect(stackHeight([block(100, 10, 20)])).toBe(130);
});

test("the gap between two blocks is the larger margin", () => {
  expect(stackHeight([block(100, 0, 20), block(50, 30, 0)])).toBe(180);
});

test("three blocks", () => {
  expect(stackHeight([block(10, 5, 10), block(10, 10, 10), block(10, 4, 6)])).toBe(5 + 10 + 10 + 10 + 10 + 10 + 6);
});
`,
      solution: `function stackHeight(blocks) {
  if (blocks.length === 0) return 0;
  let total = blocks[0].marginTop + blocks[blocks.length - 1].marginBottom;
  blocks.forEach((block, i) => {
    total += block.height;
    // Margins of neighbours collapse: only the larger one makes the gap.
    if (i > 0) total += Math.max(blocks[i - 1].marginBottom, block.marginTop);
  });
  return total;
}

module.exports = stackHeight;
`,
      hints: [
        "Split it into three parts: the outer margins, the heights, and the gaps between neighbours.",
        "There is one gap per neighbour pair: between block `i - 1` and block `i` the gap is `Math.max(previous.marginBottom, current.marginTop)`.",
        "Start with `first.marginTop + last.marginBottom`, then loop: add each height, and for `i > 0` add the `Math.max` gap.",
      ],
    },
    {
      id: "box-review-text-overflow",
      type: "review",
      title: "The AI's product names spill out of the card",
      request: "Cut product names so they fit in the card, with an ellipsis when they're too long.",
      prompt:
        "An AI wrote `fitText(text, card, charWidth)`. Our font is monospaced, so every character is `charWidth` wide. Its own tests pass. Our cards use `box-sizing: border-box` and have **padding and a border**: `card` is `{ width, padding, border }`. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "how wide the text area really is" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "fitText.js",
      starter: `function fitText(text, card, charWidth) {
  const max = Math.floor(card.width / charWidth);
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

module.exports = fitText;
`,
      happyTests: `const fitText = require("./fitText");

const plainCard = { width: 100, padding: 0, border: 0 };

test("a short name stays whole", () => {
  expect(fitText("Mouse", plainCard, 10)).toBe("Mouse");
});

test("a long name is cut with an ellipsis", () => {
  expect(fitText("Wireless headphones", plainCard, 10)).toBe("Wireless …");
});
`,
      tests: `const fitText = require("./fitText");

const card = { width: 100, padding: 10, border: 0 };

test("padding leaves less room for text", () => {
  expect(fitText("Wireless headphones", card, 10)).toBe("Wireles…");
});

test("a name that fills the whole card is too long for its text area", () => {
  expect(fitText("Keyboards", card, 10)).toBe("Keyboar…");
});

test("borders take room too", () => {
  expect(fitText("Wireless headphones", { width: 100, padding: 0, border: 10 }, 10)).toBe("Wireles…");
});
`,
      solution: `function fitText(text, card, charWidth) {
  // border-box: padding and border sit inside card.width, so the text gets less.
  const contentWidth = card.width - 2 * card.padding - 2 * card.border;
  const max = Math.floor(contentWidth / charWidth);
  return text.length > max ? text.slice(0, max - 1) + "…" : text;
}

module.exports = fitText;
`,
      testFile: "fitText.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const fitText = require("./fitText");

test("the text fits inside a padded card", () => {
  // your test here
});
`,
      proofTest: `const fitText = require("./fitText");

test("the text fits inside a padded card", () => {
  const card = { width: 100, padding: 10, border: 0 };
  expect(fitText("Wireless headphones", card, 10).length).toBe(8);
});
`,
      risk: "boundary",
      riskNote:
        "With `box-sizing: border-box`, `width` includes padding and border, so the text area is `width - 2 * padding - 2 * border`. The AI measured against the full card width, so names cut to 'fit' still run past the text area's edge. Measure the content box.",
      hints: [
        "With border-box, `width` is the whole card. How much of it is left for the text after padding and border?",
        "Use a card with `padding: 10` and a long name. With 10px characters, the 80px text area holds only 8 characters, ellipsis included.",
        "Compute `card.width - 2 * card.padding - 2 * card.border` and divide that by `charWidth`.",
      ],
    },
  ],
};
