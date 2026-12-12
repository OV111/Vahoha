// Lab for the javascript-1 lesson "Browser, Node.js and tooling".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.
// The runtime is passed in as a plain object, so the tests don't depend on
// whether the runner itself has a `window`.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "runtimes-fix-return-newline",
      type: "fix",
      title: "The name that comes back undefined",
      prompt:
        "`fullName` was reformatted so the long template fits on its own line. Since then it returns `undefined` for everyone. Prettier didn't complain, and the code \"looks right\". Find out what JavaScript did with that line break, then fix it.",
      goals: ["Returns \"first last\"", "Works when there's no last name", "Name the bug in one line"],
      file: "name.js",
      starter: `function fullName(user) {
  return
    \`\${user.first} \${user.last ?? ""}\`.trim();
}

module.exports = fullName;
`,
      tests: `const fullName = require("./name");

test("first and last", () => {
  expect(fullName({ first: "Ada", last: "Lovelace" })).toBe("Ada Lovelace");
});

test("first only", () => {
  expect(fullName({ first: "Cher" })).toBe("Cher");
});
`,
      solution: `function fullName(user) {
  return \`\${user.first} \${user.last ?? ""}\`.trim();
}

module.exports = fullName;
`,
      cause:
        "Automatic semicolon insertion: a line break right after `return` ends the statement, so JavaScript reads `return;` and the template below is unreachable. A formatter keeps code valid but can't know what you meant; a linter rule like `no-unreachable` catches it. Keep the value on the same line as `return`.",
      hints: [
        "What does JavaScript do when a line ends right after `return`?",
        "Automatic semicolon insertion turns it into `return;`. The next line never runs.",
        "Join the two lines so the template starts on the same line as `return`.",
      ],
    },
    {
      id: "runtimes-write-detect-runtime",
      type: "write",
      title: "Tell the browser from Node",
      prompt:
        "The same code ships to the browser, a web worker and Node. Write `detectRuntime(g)`, where `g` is the global object. Return `\"browser\"` when it has both `window` and `document`, `\"worker\"` when it has an `importScripts` function, `\"node\"` when `process.versions.node` exists, and `\"unknown\"` otherwise. Never assume a global exists before checking it.",
      goals: ["Detects the browser", "Detects a worker", "Detects Node", "Anything else is \"unknown\", without throwing"],
      file: "runtime.js",
      starter: `function detectRuntime(g) {
  // your code here
}

module.exports = detectRuntime;
`,
      tests: `const detectRuntime = require("./runtime");

test("browser", () => {
  expect(detectRuntime({ window: {}, document: {} })).toBe("browser");
});

test("worker", () => {
  expect(detectRuntime({ importScripts: () => {} })).toBe("worker");
});

test("node", () => {
  expect(detectRuntime({ process: { versions: { node: "22.12.0" } } })).toBe("node");
});

test("anything else", () => {
  expect([detectRuntime({}), detectRuntime({ process: {} }), detectRuntime({ window: {} })]).toEqual(["unknown", "unknown", "unknown"]);
});
`,
      solution: `function detectRuntime(g) {
  if (g.window && g.document) return "browser";
  if (typeof g.importScripts === "function") return "worker";
  if (g.process?.versions?.node) return "node";
  return "unknown";
}

module.exports = detectRuntime;
`,
      hints: [
        "Each runtime has globals only it provides. Check for them one at a time.",
        "Optional chaining (`g.process?.versions?.node`) reads deep without throwing when a level is missing.",
        "Check browser first, then `typeof g.importScripts === \"function\"`, then Node, then return \"unknown\".",
      ],
    },
    {
      id: "runtimes-review-theme-storage",
      type: "review",
      title: "The AI's theme loader crashes the server render",
      request: "Read the user's saved theme (\"light\" or \"dark\") so the page renders in the right colors.",
      prompt:
        "An AI wrote `loadTheme(g)`, where `g` is the global object. It works in the browser and its tests pass. The same code also runs during **server-side rendering** in Node, and in Safari private mode `localStorage` exists but throws when you touch it. Is it safe to ship?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which runtimes don't give it what it assumes" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "theme.js",
      starter: `function loadTheme(g) {
  return g.localStorage.getItem("theme") === "dark" ? "dark" : "light";
}

module.exports = loadTheme;
`,
      happyTests: `const loadTheme = require("./theme");

const browser = (saved) => ({ localStorage: { getItem: () => saved } });

test("reads a saved dark theme", () => {
  expect(loadTheme(browser("dark"))).toBe("dark");
});

test("defaults to light", () => {
  expect(loadTheme(browser(null))).toBe("light");
});
`,
      tests: `const loadTheme = require("./theme");

test("on the server there is no localStorage: light", () => {
  expect(loadTheme({})).toBe("light");
});

test("storage that throws (private mode): light", () => {
  const g = {
    localStorage: {
      getItem: () => {
        throw new Error("SecurityError");
      },
    },
  };
  expect(loadTheme(g)).toBe("light");
});

test("still reads dark in the browser", () => {
  expect(loadTheme({ localStorage: { getItem: () => "dark" } })).toBe("dark");
});
`,
      solution: `function loadTheme(g) {
  try {
    return g.localStorage?.getItem("theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

module.exports = loadTheme;
`,
      testFile: "theme.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const loadTheme = require("./theme");

test("works where there is no localStorage", () => {
  // your test here
});
`,
      proofTest: `const loadTheme = require("./theme");

test("works where there is no localStorage", () => {
  expect(loadTheme({})).toBe("light");
});
`,
      risk: "boundary",
      riskNote:
        "`localStorage` is a browser API, not part of JavaScript. On the server it doesn't exist, so `g.localStorage.getItem` throws a TypeError and the whole render fails; in private mode it exists but throws. Theme is optional: check it exists, catch errors, and fall back to \"light\".",
      hints: [
        "Which runtime in the prompt has no `localStorage` at all?",
        "Call `loadTheme({})`, a global object with nothing on it. What happens?",
        "Use `g.localStorage?.getItem(...)` inside a `try`, and return \"light\" from the `catch`.",
      ],
    },
  ],
};
