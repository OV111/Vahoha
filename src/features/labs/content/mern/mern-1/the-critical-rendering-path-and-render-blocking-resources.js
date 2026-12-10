// Lab for the mern-1 lesson "The critical rendering path and render-blocking resources".
// The runner has no browser, so these tasks work with what the browser would
// do: which steps a style change costs, and how script tags load.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "rendering-fix-animate-left",
      type: "fix",
      title: "The slide-in animation stutters",
      prompt:
        "`moveTo(style, x)` runs on every animation frame to slide a panel `x` pixels to the right. It stutters on phones, and DevTools shows **Layout** and **Paint** on every frame. Fix it so the panel moves without either: only compositing.",
      goals: ["The panel ends up `x` pixels to the right", "Each frame sets only a cheap property", "Name the bug in one line"],
      file: "moveTo.js",
      starter: `function moveTo(style, x) {
  style.left = x + "px";
}

module.exports = moveTo;
`,
      tests: `const moveTo = require("./moveTo");

test("the panel moves x pixels to the right", () => {
  const style = {};
  moveTo(style, 120);
  expect(style.transform).toBe("translateX(120px)");
});

test("each frame changes nothing that needs layout", () => {
  const style = {};
  moveTo(style, 40);
  expect(Object.keys(style)).toEqual(["transform"]);
});

test("the last frame wins", () => {
  const style = {};
  moveTo(style, 10);
  moveTo(style, 20);
  expect(style.transform).toBe("translateX(20px)");
});
`,
      solution: `function moveTo(style, x) {
  // transform only needs compositing; left would cost layout and paint.
  style.transform = "translateX(" + x + "px)";
}

module.exports = moveTo;
`,
      cause:
        "`left` changes the box's position in the layout, so the browser has to recalculate layout and paint again on every frame. `transform` moves the already-painted layer on the GPU: only the compositing step runs.",
      hints: [
        "Which properties make the browser recalculate layout? Which ones only need compositing?",
        "`left` affects layout. `transform` and `opacity` are the two properties the browser can change by compositing alone.",
        "`style.transform = \"translateX(\" + x + \"px)\";` and don't set `left` at all.",
      ],
    },
    {
      id: "rendering-write-pipeline-steps",
      type: "write",
      title: "Which steps does a change cost?",
      prompt:
        "Write `pipelineSteps(properties)`. Given the CSS properties a change touches, return the steps of the pipeline the browser must run, in order, out of `[\"layout\", \"paint\", \"composite\"]`:\n\n- `width`, `height`, `top`, `left`, `margin`, `padding`, `font-size`: layout, paint and composite.\n- `transform`, `opacity`: composite only.\n- Any other property (like `color` or `background`): paint and composite.\n\nThe costliest property decides. No properties means no steps.",
      goals: ["Layout properties cost all three steps", "transform and opacity cost only composite", "Anything else costs paint and composite", "No change costs nothing"],
      file: "pipeline.js",
      starter: `function pipelineSteps(properties) {
  // your code here
}

module.exports = pipelineSteps;
`,
      tests: `const pipelineSteps = require("./pipeline");

test("no change costs nothing", () => {
  expect(pipelineSteps([])).toEqual([]);
});

test("opacity is composite only", () => {
  expect(pipelineSteps(["opacity"])).toEqual(["composite"]);
});

test("color needs paint", () => {
  expect(pipelineSteps(["color"])).toEqual(["paint", "composite"]);
});

test("width needs layout", () => {
  expect(pipelineSteps(["width"])).toEqual(["layout", "paint", "composite"]);
});

test("the costliest property decides", () => {
  expect(pipelineSteps(["transform", "background", "opacity"])).toEqual(["paint", "composite"]);
  expect(pipelineSteps(["opacity", "margin"])).toEqual(["layout", "paint", "composite"]);
});
`,
      solution: `const LAYOUT = ["width", "height", "top", "left", "margin", "padding", "font-size"];
const COMPOSITE_ONLY = ["transform", "opacity"];

function pipelineSteps(properties) {
  if (properties.length === 0) return [];
  if (properties.some((p) => LAYOUT.includes(p))) return ["layout", "paint", "composite"];
  if (properties.some((p) => !COMPOSITE_ONLY.includes(p))) return ["paint", "composite"];
  return ["composite"];
}

module.exports = pipelineSteps;
`,
      hints: [
        "The steps always come in the same order, and a later step always follows an earlier one. So there are only three possible answers, plus the empty one.",
        "Check the most expensive case first: does any property need layout? Then: is any property not composite-only?",
        "Two lists, `LAYOUT` and `COMPOSITE_ONLY`, and `properties.some(...)` for each check, from costliest to cheapest.",
      ],
    },
    {
      id: "rendering-review-blocking-scripts",
      type: "review",
      title: "The AI's script tags block the page",
      request: "Generate the script tags for our page's head from a list of bundles.",
      prompt:
        "An AI wrote `scriptTags(sources)`. It returns the HTML for the `head`. Its own tests pass. The bundles are big (`vendor.js` is 400 KB), our users are on slow phones, and `app.js` needs `vendor.js` to have run first. The page stays **white for four seconds** before anything shows. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what a plain script tag in the head does to parsing" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "scriptTags.js",
      starter: `function scriptTags(sources) {
  return sources.map((src) => '<script src="' + src + '"></script>').join("");
}

module.exports = scriptTags;
`,
      happyTests: `const scriptTags = require("./scriptTags");

test("one tag per bundle", () => {
  expect(scriptTags(["vendor.js", "app.js"]).split("<script").length - 1).toBe(2);
});

test("bundles keep their order", () => {
  const html = scriptTags(["vendor.js", "app.js"]);
  expect(html.indexOf("vendor.js")).toBeLessThan(html.indexOf("app.js"));
});
`,
      tests: `const scriptTags = require("./scriptTags");

const tags = (html) => html.split("</script>").filter(Boolean);

test("no tag blocks the HTML parser", () => {
  expect(tags(scriptTags(["vendor.js", "app.js"])).every((tag) => tag.includes(" defer"))).toBe(true);
});

test("run order is kept, so app.js runs after vendor.js", () => {
  const html = scriptTags(["vendor.js", "app.js"]);
  expect(html).not.toContain("async");
  expect(html.indexOf("vendor.js")).toBeLessThan(html.indexOf("app.js"));
});
`,
      solution: `function scriptTags(sources) {
  // defer: download while parsing, run after it, in document order.
  return sources.map((src) => '<script defer src="' + src + '"></script>').join("");
}

module.exports = scriptTags;
`,
      testFile: "scriptTags.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const scriptTags = require("./scriptTags");

test("the scripts don't block the page", () => {
  // your test here
});
`,
      proofTest: `const scriptTags = require("./scriptTags");

test("the scripts don't block the page", () => {
  expect(scriptTags(["app.js"])).toContain("defer");
});
`,
      risk: "performance",
      riskNote:
        "A plain script tag stops the HTML parser until the file is downloaded and run, so nothing below it is drawn: on a slow phone the page stays white. `defer` downloads in parallel and runs after parsing, in document order, which keeps `vendor.js` before `app.js`. `async` would also unblock, but runs in whatever order the files arrive.",
      hints: [
        "What does the parser do when it meets `<script src>` without any attribute?",
        "It stops, downloads and runs the script before it reads the rest of the page. Check that every tag has `defer`.",
        "Add `defer` to each tag. Not `async`: async scripts run as soon as they arrive, so `app.js` could run before `vendor.js`.",
      ],
    },
  ],
};
