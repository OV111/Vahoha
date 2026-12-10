// Lab for the mern-1 lesson "Browser DevTools: inspecting layout, styles and the Network tab".
// The runner has no browser, so these tasks rebuild small parts of what
// DevTools shows: which CSS rule wins, and what the Network tab tells you.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "devtools-fix-cascade-winner",
      type: "fix",
      title: "The rule is there but has no effect",
      prompt:
        "Our style inspector calls `winningValue(rules)` to show which value an element really gets, like the Styles panel in DevTools. Each rule is `{ selector, specificity, value }` in source order, and `specificity` is `[ids, classes, tags]`. It always shows the **last** rule, so it says a `.btn` rule wins over an earlier `#buy` rule. The browser disagrees. Fix it.",
      goals: ["Higher specificity wins, whatever the order", "At equal specificity the later rule wins", "Name the bug in one line"],
      file: "winningValue.js",
      starter: `function winningValue(rules) {
  return rules[rules.length - 1].value;
}

module.exports = winningValue;
`,
      tests: `const winningValue = require("./winningValue");

test("an id beats a later class", () => {
  const rules = [
    { selector: "#buy", specificity: [1, 0, 0], value: "red" },
    { selector: ".btn", specificity: [0, 1, 0], value: "blue" },
  ];
  expect(winningValue(rules)).toBe("red");
});

test("a class beats a later tag", () => {
  const rules = [
    { selector: ".btn", specificity: [0, 1, 0], value: "blue" },
    { selector: "button", specificity: [0, 0, 1], value: "gray" },
  ];
  expect(winningValue(rules)).toBe("blue");
});

test("one id beats many classes", () => {
  const rules = [
    { selector: "#buy", specificity: [1, 0, 0], value: "red" },
    { selector: ".a.b.c", specificity: [0, 3, 0], value: "blue" },
  ];
  expect(winningValue(rules)).toBe("red");
});

test("at equal specificity the later rule wins", () => {
  const rules = [
    { selector: ".btn", specificity: [0, 1, 0], value: "blue" },
    { selector: ".primary", specificity: [0, 1, 0], value: "green" },
  ];
  expect(winningValue(rules)).toBe("green");
});
`,
      solution: `// Compares [ids, classes, tags] from left to right.
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

function winningValue(rules) {
  let winner = null;
  for (const rule of rules) {
    // >= so that, at equal specificity, the later rule wins.
    if (winner === null || compare(rule.specificity, winner.specificity) >= 0) winner = rule;
  }
  return winner ? winner.value : undefined;
}

module.exports = winningValue;
`,
      cause:
        "The cascade compares specificity first and only uses source order to break a tie. The code used order alone. In DevTools, the losing rule is struck through, and its selector shows why: an id outranks any number of classes.",
      hints: [
        "When two rules set the same property, what does the browser compare before it looks at their order?",
        "Specificity is compared column by column: ids, then classes, then tags. Order only decides a tie.",
        "Keep the winner so far and replace it when the next rule's specificity is greater **or equal** (equal means it came later).",
      ],
    },
    {
      id: "devtools-write-network-summary",
      type: "write",
      title: "Read the Network tab",
      prompt:
        "Write `summarizeNetwork(entries)`. Each entry is a row of the Network tab: `{ url, status, ms }`. A status of `0` means the request never got an answer (blocked, offline, CORS). Return `{ failed, slowest, totalMs }`:\n\n- `failed`: the urls with status `0` or `400` and up, in order.\n- `slowest`: the url with the largest `ms`, or `null` for no entries.\n- `totalMs`: the sum of all `ms`.",
      goals: ["Lists failed requests, including status 0", "Finds the slowest request", "Adds up the time", "Handles an empty list"],
      file: "network.js",
      starter: `function summarizeNetwork(entries) {
  // your code here
}

module.exports = summarizeNetwork;
`,
      tests: `const summarizeNetwork = require("./network");

const entries = [
  { url: "/app.js", status: 200, ms: 120 },
  { url: "/api/user", status: 401, ms: 40 },
  { url: "/api/feed", status: 200, ms: 900 },
  { url: "https://ads.example/x.js", status: 0, ms: 5 },
  { url: "/api/save", status: 500, ms: 60 },
];

test("lists the failed requests in order", () => {
  expect(summarizeNetwork(entries).failed).toEqual(["/api/user", "https://ads.example/x.js", "/api/save"]);
});

test("finds the slowest request", () => {
  expect(summarizeNetwork(entries).slowest).toBe("/api/feed");
});

test("adds up the time", () => {
  expect(summarizeNetwork(entries).totalMs).toBe(1125);
});

test("an empty list", () => {
  expect(summarizeNetwork([])).toEqual({ failed: [], slowest: null, totalMs: 0 });
});
`,
      solution: `function summarizeNetwork(entries) {
  const failed = entries.filter((e) => e.status === 0 || e.status >= 400).map((e) => e.url);
  const slowest = entries.reduce((max, e) => (max === null || e.ms > max.ms ? e : max), null);
  const totalMs = entries.reduce((sum, e) => sum + e.ms, 0);
  return { failed, slowest: slowest ? slowest.url : null, totalMs };
}

module.exports = summarizeNetwork;
`,
      hints: [
        "Three separate questions, three passes over the array: `filter` + `map`, a search for the maximum, and a sum.",
        "For the slowest, `reduce` with `null` as the start value and keep whichever entry has the larger `ms`.",
        "`failed` is `entries.filter((e) => e.status === 0 || e.status >= 400).map((e) => e.url)`; `totalMs` is a `reduce` from 0.",
      ],
    },
    {
      id: "devtools-review-logged-secrets",
      type: "review",
      title: "The AI's request log leaks tokens",
      request: "Log every request our app sends, like the Network tab, and send the log to our error tracker.",
      prompt:
        "An AI wrote `describeRequest(request)`. It turns `{ method, url, headers }` into one log line. Its own tests pass. The log goes to a **third-party error tracker** that the whole support team can read, and our requests carry an `Authorization` header and cookies. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which headers should never be logged" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "describeRequest.js",
      starter: `function describeRequest(request) {
  return request.method + " " + request.url + " " + JSON.stringify(request.headers);
}

module.exports = describeRequest;
`,
      happyTests: `const describeRequest = require("./describeRequest");

test("shows the method and url", () => {
  expect(describeRequest({ method: "GET", url: "/api/feed", headers: {} })).toContain("GET /api/feed");
});

test("shows the content type", () => {
  const line = describeRequest({ method: "POST", url: "/api/save", headers: { "Content-Type": "application/json" } });
  expect(line).toContain("application/json");
});
`,
      tests: `const describeRequest = require("./describeRequest");

const request = {
  method: "GET",
  url: "/api/me",
  headers: { Authorization: "Bearer secret-token", Cookie: "session=abc123", Accept: "application/json" },
};

test("the access token is never logged", () => {
  expect(describeRequest(request)).not.toContain("secret-token");
});

test("cookies are never logged", () => {
  expect(describeRequest(request)).not.toContain("abc123");
});

test("header names are matched in any case", () => {
  const line = describeRequest({ method: "GET", url: "/", headers: { authorization: "Bearer t0ken" } });
  expect(line).not.toContain("t0ken");
});

test("harmless headers are still shown", () => {
  expect(describeRequest(request)).toContain("application/json");
});
`,
      solution: `const SECRET_HEADERS = ["authorization", "cookie", "set-cookie", "x-api-key"];

function describeRequest(request) {
  const headers = {};
  for (const [name, value] of Object.entries(request.headers)) {
    headers[name] = SECRET_HEADERS.includes(name.toLowerCase()) ? "[hidden]" : value;
  }
  return request.method + " " + request.url + " " + JSON.stringify(headers);
}

module.exports = describeRequest;
`,
      testFile: "describeRequest.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const describeRequest = require("./describeRequest");

test("a log line never contains the token", () => {
  // your test here
});
`,
      proofTest: `const describeRequest = require("./describeRequest");

test("a log line never contains the token", () => {
  const line = describeRequest({ method: "GET", url: "/api/me", headers: { Authorization: "Bearer secret-token" } });
  expect(line).not.toContain("secret-token");
});
`,
      risk: "security",
      riskNote:
        "The log copies every header, including `Authorization` and `Cookie`. Anyone who can read the error tracker can copy a token and act as that user. Hide secret headers (compared case-insensitively) before anything leaves the app.",
      hints: [
        "The Network tab shows everything, because it is only on your machine. Who can read this log?",
        "Log a request with an `Authorization: Bearer secret-token` header and check that `secret-token` isn't in the line.",
        "Copy the headers, replacing the value of `authorization`, `cookie`, `set-cookie` and `x-api-key` (lower-cased name) with `\"[hidden]\"`.",
      ],
    },
  ],
};
