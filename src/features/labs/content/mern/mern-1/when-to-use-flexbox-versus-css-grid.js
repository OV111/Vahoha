// Lab for the mern-1 lesson "When to use flexbox versus CSS grid".
// The runner can't lay out CSS, so these tasks compute the sizes flexbox and
// grid would give.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "flex-grid-fix-auto-fit-gap",
      type: "fix",
      title: "The card grid is one column too many",
      prompt:
        "`autoFitColumns(containerWidth, minWidth, gap)` predicts what `grid-template-columns: repeat(auto-fit, minmax(minWidth, 1fr))` with a `gap` gives: how many columns fit and how wide each one is. It says 4 columns of `235px` in a `1000px` container with `minWidth: 240`, which is narrower than the minimum. On a narrow phone it even returns 0 columns. Fix it.",
      goals: ["Gaps are counted when fitting columns", "Columns are never narrower than the minimum (unless the container is)", "There is always at least 1 column", "Name the bug in one line"],
      file: "autoFit.js",
      starter: `function autoFitColumns(containerWidth, minWidth, gap) {
  const count = Math.floor(containerWidth / minWidth);
  const width = (containerWidth - gap * (count - 1)) / count;
  return { count, width };
}

module.exports = autoFitColumns;
`,
      tests: `const autoFitColumns = require("./autoFit");

test("gaps take room: 3 columns fit in 1000px, not 4", () => {
  expect(autoFitColumns(1000, 240, 20)).toEqual({ count: 3, width: 320 });
});

test("exactly two columns with one gap", () => {
  expect(autoFitColumns(500, 240, 20)).toEqual({ count: 2, width: 240 });
});

test("a container narrower than the minimum still gets one column", () => {
  expect(autoFitColumns(200, 240, 20)).toEqual({ count: 1, width: 200 });
});
`,
      solution: `function autoFitColumns(containerWidth, minWidth, gap) {
  // n columns need n * minWidth + (n - 1) * gap, so each column "costs"
  // minWidth + gap, and the last one gets its gap back.
  const count = Math.max(1, Math.floor((containerWidth + gap) / (minWidth + gap)));
  const width = (containerWidth - gap * (count - 1)) / count;
  return { count, width };
}

module.exports = autoFitColumns;
`,
      cause:
        "The count ignored the gaps: `n` columns need `n * minWidth` **plus** `(n - 1) * gap`. Dividing by `minWidth` alone fits one column too many, and the columns end up below the minimum. A container narrower than one column also needs at least 1 column.",
      hints: [
        "How much room do 4 columns of 240px with 20px gaps really need?",
        "`n` columns take `n * minWidth + (n - 1) * gap`. Solve that for `n`: `(containerWidth + gap) / (minWidth + gap)`.",
        "`const count = Math.max(1, Math.floor((containerWidth + gap) / (minWidth + gap)));` and keep the width formula.",
      ],
    },
    {
      id: "flex-grid-write-flex-grow",
      type: "write",
      title: "Share free space like flex-grow",
      prompt:
        "Write `distribute(containerWidth, items)`. Each item is `{ basis, grow }`, like `flex-basis` and `flex-grow`. Return each item's final width: the free space (`containerWidth` minus all bases) is shared **in proportion to `grow`**, on top of each basis. If there is no free space, or no item grows, every item keeps its basis.",
      goals: ["Free space is shared by grow", "grow 0 keeps the basis", "Different bases stay different (flex: 1 isn't always equal)", "No free space keeps the bases"],
      file: "distribute.js",
      starter: `function distribute(containerWidth, items) {
  // your code here
}

module.exports = distribute;
`,
      tests: `const distribute = require("./distribute");

test("equal grow and basis 0 give equal widths", () => {
  expect(distribute(300, [{ basis: 0, grow: 1 }, { basis: 0, grow: 1 }, { basis: 0, grow: 1 }])).toEqual([100, 100, 100]);
});

test("grow 2 gets twice the free space", () => {
  expect(distribute(300, [{ basis: 0, grow: 2 }, { basis: 0, grow: 1 }])).toEqual([200, 100]);
});

test("grow 0 keeps its basis", () => {
  expect(distribute(300, [{ basis: 100, grow: 0 }, { basis: 0, grow: 1 }])).toEqual([100, 200]);
});

test("equal grow with different bases is not equal width", () => {
  expect(distribute(320, [{ basis: 100, grow: 1 }, { basis: 20, grow: 1 }])).toEqual([200, 120]);
});

test("no free space keeps the bases", () => {
  expect(distribute(100, [{ basis: 80, grow: 1 }, { basis: 60, grow: 1 }])).toEqual([80, 60]);
});
`,
      solution: `function distribute(containerWidth, items) {
  const free = containerWidth - items.reduce((sum, item) => sum + item.basis, 0);
  const totalGrow = items.reduce((sum, item) => sum + item.grow, 0);
  if (free <= 0 || totalGrow === 0) return items.map((item) => item.basis);
  return items.map((item) => item.basis + (free * item.grow) / totalGrow);
}

module.exports = distribute;
`,
      hints: [
        "First work out the free space: the container minus every basis.",
        "Each item gets `free * item.grow / totalGrow` on top of its own basis.",
        "Return the bases unchanged when `free <= 0` or `totalGrow === 0`; otherwise `items.map((item) => item.basis + (free * item.grow) / totalGrow)`.",
      ],
    },
    {
      id: "flex-grid-review-fr-min-content",
      type: "review",
      title: "One long word breaks the AI's columns",
      request: "Write the function that sizes the columns of our email layout like CSS grid's fr units. (Email can't use CSS grid.)",
      prompt:
        "An AI wrote `frColumns(containerWidth, columns)`. Each column is `{ fr, minContent }`, where `minContent` is the width of its longest word or image. Its own tests pass. In CSS, `1fr` means `minmax(auto, 1fr)`: **a column never gets narrower than its content**, and the other columns share what is left. Product names can contain long words like `Ultrawidemonitorstand`. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what happens to a column with one long word" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "frColumns.js",
      starter: `function frColumns(containerWidth, columns) {
  const totalFr = columns.reduce((sum, column) => sum + column.fr, 0);
  return columns.map((column) => (containerWidth * column.fr) / totalFr);
}

module.exports = frColumns;
`,
      happyTests: `const frColumns = require("./frColumns");

test("equal fr gives equal columns", () => {
  expect(frColumns(400, [{ fr: 1, minContent: 10 }, { fr: 1, minContent: 10 }])).toEqual([200, 200]);
});

test("2fr gets twice as much as 1fr", () => {
  expect(frColumns(600, [{ fr: 2, minContent: 10 }, { fr: 1, minContent: 10 }])).toEqual([400, 200]);
});
`,
      tests: `const frColumns = require("./frColumns");

test("a column never gets narrower than its content", () => {
  expect(frColumns(400, [{ fr: 1, minContent: 300 }, { fr: 1, minContent: 20 }])).toEqual([300, 100]);
});

test("the other columns share what is left", () => {
  const columns = [{ fr: 1, minContent: 10 }, { fr: 1, minContent: 250 }, { fr: 1, minContent: 10 }];
  expect(frColumns(450, columns)).toEqual([100, 250, 100]);
});
`,
      solution: `function frColumns(containerWidth, columns) {
  const widths = columns.map(() => 0);
  let flexible = columns.map((_, i) => i);
  let space = containerWidth;

  // A column whose share is smaller than its content is fixed at its content
  // width, and the rest share what is left; repeat until every share fits.
  while (flexible.length > 0) {
    const totalFr = flexible.reduce((sum, i) => sum + columns[i].fr, 0);
    const tooSmall = flexible.filter((i) => (space * columns[i].fr) / totalFr < columns[i].minContent);
    if (tooSmall.length === 0) {
      for (const i of flexible) widths[i] = (space * columns[i].fr) / totalFr;
      break;
    }
    for (const i of tooSmall) {
      widths[i] = columns[i].minContent;
      space -= columns[i].minContent;
    }
    flexible = flexible.filter((i) => !tooSmall.includes(i));
  }
  return widths;
}

module.exports = frColumns;
`,
      testFile: "frColumns.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const frColumns = require("./frColumns");

test("a long word gets the room it needs", () => {
  // your test here
});
`,
      proofTest: `const frColumns = require("./frColumns");

test("a long word gets the room it needs", () => {
  const widths = frColumns(400, [{ fr: 1, minContent: 300 }, { fr: 1, minContent: 20 }]);
  expect(widths[0]).toBe(300);
});
`,
      risk: "boundary",
      riskNote:
        "The AI split the space by fr alone, so a column with one long word gets less room than the word needs, and the word spills out of its column. In CSS, `1fr` is `minmax(auto, 1fr)`: content sets a floor, and the other columns share what is left. Fix the too-small columns at their content width and share the rest.",
      hints: [
        "Give the first column a word 300px wide in a 400px container of two equal columns. How wide does the AI make it?",
        "If a column's share is smaller than its `minContent`, it gets `minContent`, and the other columns split what remains, by fr.",
        "Loop: find columns whose share is below `minContent`, fix them at `minContent`, subtract that from the space, and share the rest among the others. Stop when every share fits.",
      ],
    },
  ],
};
