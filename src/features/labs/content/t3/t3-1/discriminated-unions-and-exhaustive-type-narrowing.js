// Lab for the t3-1 lesson "Discriminated unions and exhaustive type narrowing".
// Debug -> Build -> Review AI code. The runner strips TS types (sucrase) but does
// not type-check; tasks grade runtime behavior. Files use CommonJS exports/require.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "t3-narrowing-fix-area",
      type: "fix",
      title: "Every shape becomes a circle",
      prompt:
        "A drawing tool calculates a shape's area. A shape is a discriminated union: each kind has a `kind` tag (`\"circle\"`, `\"square\"`, `\"rect\"`).\n\nRight now `area()` reads `shape.radius` for **every** shape, so squares and rectangles come out wrong (and sometimes `NaN`). Fix it so it returns the correct area for each kind, and returns `0` for an unknown shape.",
      goals: [
        "Circle area uses the radius (pi * r * r)",
        "Square and rectangle use their own fields",
        "An unknown shape returns 0 instead of crashing or guessing",
      ],
      file: "area.ts",
      starter: `type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; size: number }
  | { kind: "rect"; width: number; height: number };

function area(shape: Shape): number {
  // broken: treats every shape like a circle
  return Math.PI * (shape as any).radius * (shape as any).radius;
}

module.exports = { area };
`,
      tests: `const { area } = require("./area");

test("circle area", () => {
  expect(area({ kind: "circle", radius: 2 })).toBeCloseTo(12.566, 2);
});

test("square area", () => {
  expect(area({ kind: "square", size: 3 })).toBe(9);
});

test("rectangle area", () => {
  expect(area({ kind: "rect", width: 4, height: 5 })).toBe(20);
});

test("unknown shape returns 0", () => {
  expect(area({ kind: "triangle", base: 3, height: 4 })).toBe(0);
});
`,
      solution: `type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; size: number }
  | { kind: "rect"; width: number; height: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius * shape.radius;
    case "square":
      return shape.size * shape.size;
    case "rect":
      return shape.width * shape.height;
    default:
      return 0;
  }
}

module.exports = { area };
`,
      cause:
        "The code ignored the `kind` tag and read `radius` from every shape. With a discriminated union you branch on the discriminant (`kind`) so each branch narrows to the right fields; a default handles anything unexpected.",
      hints: [
        "Each shape carries a `kind` tag. Which field tells you whether to read `radius`, `size`, or `width/height`?",
        "Check `shape.kind` (an `if`/`else` or a `switch`). In the `\"circle\"` branch use `radius`; in `\"square\"` use `size`; in `\"rect\"` use `width * height`.",
        "Use `switch (shape.kind)` with a case for each kind, and a `default` that returns `0` for an unknown shape.",
      ],
    },
    {
      id: "t3-narrowing-write-result",
      type: "write",
      title: "Build a safe result handler",
      prompt:
        "Write `handleResult(result)` for a discriminated union:\n\n```ts\ntype Result =\n  | { status: \"ok\"; data: string }\n  | { status: \"error\"; message: string };\n```\n\n- when `status` is `\"ok\"`, return the data in upper case\n- when `status` is `\"error\"`, return `\"Error: <message>\"`\n- for anything else, return `\"Error: unknown\"`",
      goals: [
        "Returns upper-cased data for an ok result",
        "Returns `Error: <message>` for an error result",
        "Returns `Error: unknown` for an unknown status",
      ],
      file: "result.ts",
      starter: `type Result =
  | { status: "ok"; data: string }
  | { status: "error"; message: string };

function handleResult(result: Result): string {
  // your code here
}

module.exports = { handleResult };
`,
      tests: `const { handleResult } = require("./result");

test("ok result uppercases the data", () => {
  expect(handleResult({ status: "ok", data: "hello" })).toBe("HELLO");
});

test("error result formats the message", () => {
  expect(handleResult({ status: "error", message: "not found" })).toBe("Error: not found");
});

test("unknown status returns a safe fallback", () => {
  expect(handleResult({ status: "loading" })).toBe("Error: unknown");
});
`,
      solution: `type Result =
  | { status: "ok"; data: string }
  | { status: "error"; message: string };

function handleResult(result: Result): string {
  if (result.status === "ok") {
    return result.data.toUpperCase();
  }
  if (result.status === "error") {
    return "Error: " + result.message;
  }
  return "Error: unknown";
}

module.exports = { handleResult };
`,
      hints: [
        "The `status` field tells you which branch you are in. Which field exists only when status is `\"ok\"`?",
        "Check `result.status === \"ok\"` to read `result.data`, and `result.status === \"error\"` to read `result.message`.",
        "Return `result.data.toUpperCase()` for ok, `\"Error: \" + result.message` for error, and `\"Error: unknown\"` otherwise.",
      ],
    },
    {
      id: "t3-narrowing-review-state-reducer",
      type: "review",
      title: "The AI's reducer hides new states",
      request:
        "Write a getStatusLabel(state) function for our request state union so the UI can show a label.",
      prompt:
        "An AI wrote `getStatusLabel`. Its own tests pass. The state is a discriminated union (`idle | loading | success | error`). Next sprint we're adding a `\"timeout\"` state. Is this production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what happens when a new state is added" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "status.ts",
      starter: `type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: string }
  | { status: "error"; message: string };

function getStatusLabel(state: State): string {
  if (state.status === "idle") return "Waiting";
  if (state.status === "loading") return "Loading...";
  if (state.status === "success") return "Done: " + state.data;
  // assume anything else is an error
  return "Failed: " + (state as any).message;
}

module.exports = { getStatusLabel };
`,
      happyTests: `const { getStatusLabel } = require("./status");

test("idle label", () => {
  expect(getStatusLabel({ status: "idle" })).toBe("Waiting");
});

test("loading label", () => {
  expect(getStatusLabel({ status: "loading" })).toBe("Loading...");
});

test("success label shows data", () => {
  expect(getStatusLabel({ status: "success", data: "ok" })).toBe("Done: ok");
});

test("error label shows message", () => {
  expect(getStatusLabel({ status: "error", message: "nope" })).toBe("Failed: nope");
});
`,
      tests: `const { getStatusLabel } = require("./status");

test("unknown state returns a safe fallback", () => {
  expect(getStatusLabel({ status: "timeout" })).toBe("Unknown state");
});

test("still labels known states", () => {
  expect(getStatusLabel({ status: "success", data: "ok" })).toBe("Done: ok");
  expect(getStatusLabel({ status: "error", message: "nope" })).toBe("Failed: nope");
});
`,
      solution: `type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: string }
  | { status: "error"; message: string };

function getStatusLabel(state: State): string {
  switch (state.status) {
    case "idle":
      return "Waiting";
    case "loading":
      return "Loading...";
    case "success":
      return "Done: " + state.data;
    case "error":
      return "Failed: " + state.message;
    default:
      return "Unknown state";
  }
}

module.exports = { getStatusLabel };
`,
      testFile: "status.review.test.ts",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const { getStatusLabel } = require("./status");

test("a new state is handled safely", () => {
  // your test here
});
`,
      proofTest: `const { getStatusLabel } = require("./status");

test("a new state is handled safely", () => {
  expect(getStatusLabel({ status: "timeout" })).toBe("Unknown state");
});
`,
      risk: "boundary",
      riskNote:
        "The code assumed any non-matched state is an error and read `message` from it. When a new state like `timeout` arrives, it falls into the error branch and shows `Failed: undefined`. A discriminated union should be handled exhaustively so unknown states hit an explicit fallback instead of being misread.",
      hints: [
        "What does the function return when `state.status` is something it doesn't recognize, like `\"timeout\"`?",
        "It falls into the last branch and reads `message`, but a `timeout` state has no `message`. Write a test that passes a `{ status: \"timeout\" }` state and expect a safe label.",
        "Handle the `error` case explicitly, and make the default return a safe fallback like `\"Unknown state\"` instead of assuming an error shape.",
      ],
    },
  ],
};
