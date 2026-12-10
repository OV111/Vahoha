// Lab for the mern-2 lesson "Promise.all, Promise.allSettled and race conditions".
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 20,
  status: "draft",
  tasks: [
    {
      id: "combinators-fix-stale-search",
      type: "fix",
      title: "The search shows results for 're'",
      prompt:
        "The search box calls `search(query)` on every key press. A user typed **react**, but the page shows results for **re**. The request for `re` was slow and answered last. Find out why an old answer can overwrite a newer one, then fix it so only the answer to the **latest** search is rendered.",
      goals: ["A search renders its results", "A late answer to an old search is ignored", "The newest answer shows even when it is the slow one", "Name the bug in one line"],
      file: "search.js",
      starter: `function createSearch(api, render) {
  return async function search(query) {
    const results = await api.search(query);
    render(results);
  };
}

module.exports = createSearch;
`,
      tests: `const createSearch = require("./search");

// A promise the test settles by hand, to control which answer arrives first.
const later = () => {
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
};

const setup = () => {
  const answers = { re: later(), react: later() };
  const api = { search: jest.fn((query) => answers[query].promise) };
  const render = jest.fn();
  return { answers, render, search: createSearch(api, render) };
};

test("shows the results of a search", async () => {
  const render = jest.fn();
  const api = { search: jest.fn().mockResolvedValue(["react"]) };
  await createSearch(api, render)("react");
  expect(render).toHaveBeenCalledWith(["react"]);
});

test("a slow old answer does not overwrite a newer one", async () => {
  const { answers, render, search } = setup();
  const first = search("re");
  const second = search("react");
  answers.react.resolve(["react results"]);
  await second;
  answers.re.resolve(["re results"]);
  await first;
  expect(render.mock.calls).toEqual([[["react results"]]]);
});

test("the newest answer shows when it is the slow one", async () => {
  const { answers, render, search } = setup();
  const first = search("re");
  const second = search("react");
  answers.re.resolve(["re results"]);
  await first;
  answers.react.resolve(["react results"]);
  await second;
  expect(render.mock.calls[render.mock.calls.length - 1]).toEqual([["react results"]]);
});
`,
      solution: `function createSearch(api, render) {
  let latest = 0;
  return async function search(query) {
    const id = ++latest;
    const results = await api.search(query);
    // A newer search started while this one waited: its answer is stale.
    if (id === latest) render(results);
  };
}

module.exports = createSearch;
`,
      cause:
        "Answers don't arrive in the order the requests were sent. Each search renders whatever comes back, so a slow answer to an older query overwrites the newer one. Number each search and render only if it is still the latest when its answer arrives.",
      hints: [
        "Two requests are in flight. Who decides which answer is shown last: the order you sent them, or the order they come back?",
        "When an answer arrives, the code needs to know if a newer search has started since. Keep a counter outside `search`.",
        "`let latest = 0;` In `search`: `const id = ++latest;`, await the results, then `if (id === latest) render(results);`",
      ],
    },
    {
      id: "combinators-write-all-settled",
      type: "write",
      title: "Load a dashboard that survives one failure",
      prompt:
        "Write `loadWidgets(loaders)`. `loaders` is an object like `{ sales: fn, users: fn }`; each function returns a promise. Start them **all at once** and return `{ data, failed }`: `data` holds the value of every widget that loaded, `failed` lists the names of the ones that didn't. One broken widget must never blank the whole dashboard, so `loadWidgets` never rejects.",
      goals: ["All loaders start at the same time", "Loaded widgets are in `data`", "Failed widgets are listed in `failed`", "Never rejects, even if everything fails"],
      file: "widgets.js",
      starter: `async function loadWidgets(loaders) {
  // your code here
}

module.exports = loadWidgets;
`,
      tests: `const loadWidgets = require("./widgets");

test("all loaders start at the same time", () => {
  const sales = jest.fn(() => new Promise(() => {}));
  const users = jest.fn(() => new Promise(() => {}));
  loadWidgets({ sales, users });
  expect([sales.mock.calls.length, users.mock.calls.length]).toEqual([1, 1]);
});

test("every widget loads", async () => {
  const result = await loadWidgets({
    sales: jest.fn().mockResolvedValue(120),
    users: jest.fn().mockResolvedValue(8),
  });
  expect(result).toEqual({ data: { sales: 120, users: 8 }, failed: [] });
});

test("one failure keeps the other widgets", async () => {
  const result = await loadWidgets({
    sales: jest.fn().mockRejectedValue(new Error("timeout")),
    users: jest.fn().mockResolvedValue(8),
  });
  expect(result).toEqual({ data: { users: 8 }, failed: ["sales"] });
});

test("never rejects, even if everything fails", async () => {
  const result = await loadWidgets({
    sales: jest.fn().mockRejectedValue(new Error("timeout")),
    users: jest.fn().mockRejectedValue(new Error("500")),
  });
  expect(result).toEqual({ data: {}, failed: ["sales", "users"] });
});
`,
      solution: `async function loadWidgets(loaders) {
  const names = Object.keys(loaders);
  const reports = await Promise.allSettled(names.map((name) => loaders[name]()));

  const data = {};
  const failed = [];
  reports.forEach((report, i) => {
    if (report.status === "fulfilled") data[names[i]] = report.value;
    else failed.push(names[i]);
  });
  return { data, failed };
}

module.exports = loadWidgets;
`,
      hints: [
        "`Promise.all` rejects as soon as one widget fails. Which combinator always fulfills, with one report per promise?",
        "`Promise.allSettled` gives `{ status: \"fulfilled\", value }` or `{ status: \"rejected\", reason }` for each promise, in input order. Keep the names from `Object.keys(loaders)` to match them up.",
        "`const reports = await Promise.allSettled(names.map((name) => loaders[name]()));` then put each fulfilled value into `data[names[i]]` and each rejected name into `failed`.",
      ],
    },
    {
      id: "combinators-review-race-first-failure",
      type: "review",
      title: "The AI's fastest mirror loses to a 404",
      request: "Download a file from whichever CDN mirror answers first.",
      prompt:
        "An AI wrote `downloadFromFastest(mirrors, file)` with `Promise.race`. Its own tests pass: the fastest mirror wins. In production, mirrors sometimes go down, and **a mirror that is down answers fast, with an error.** The download must succeed if any mirror can serve the file. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "what 'first' means when one mirror is down" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "download.js",
      starter: `function downloadFromFastest(mirrors, file) {
  return Promise.race(mirrors.map((mirror) => mirror.get(file)));
}

module.exports = downloadFromFastest;
`,
      happyTests: `const downloadFromFastest = require("./download");

const mirror = (ms, outcome) => ({
  get: jest.fn(
    () =>
      new Promise((resolve, reject) =>
        setTimeout(() => (outcome instanceof Error ? reject(outcome) : resolve(outcome)), ms),
      ),
  ),
});

test("the fastest mirror wins", async () => {
  expect(await downloadFromFastest([mirror(20, "slow"), mirror(5, "fast")], "app.js")).toBe("fast");
});

test("asks every mirror for the file", async () => {
  const a = mirror(5, "a");
  const b = mirror(10, "b");
  await downloadFromFastest([a, b], "app.js");
  expect(b.get).toHaveBeenCalledWith("app.js");
});
`,
      tests: `const downloadFromFastest = require("./download");

const mirror = (ms, outcome) => ({
  get: jest.fn(
    () =>
      new Promise((resolve, reject) =>
        setTimeout(() => (outcome instanceof Error ? reject(outcome) : resolve(outcome)), ms),
      ),
  ),
});

test("a mirror that fails fast does not win", async () => {
  const down = mirror(2, new Error("404"));
  const up = mirror(10, "file");
  expect(await downloadFromFastest([down, up], "app.js")).toBe("file");
});

test("rejects only when every mirror fails", async () => {
  let error = null;
  try {
    await downloadFromFastest([mirror(2, new Error("404")), mirror(4, new Error("500"))], "app.js");
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeTruthy();
});
`,
      solution: `function downloadFromFastest(mirrors, file) {
  // any waits for the first success; race would settle on the first failure.
  return Promise.any(mirrors.map((mirror) => mirror.get(file)));
}

module.exports = downloadFromFastest;
`,
      testFile: "download.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const downloadFromFastest = require("./download");

test("a mirror that is down doesn't break the download", async () => {
  // your test here
});
`,
      proofTest: `const downloadFromFastest = require("./download");

test("a mirror that is down doesn't break the download", async () => {
  const down = { get: () => Promise.reject(new Error("404")) };
  const up = { get: () => new Promise((resolve) => setTimeout(() => resolve("file"), 10)) };
  expect(await downloadFromFastest([down, up], "app.js")).toBe("file");
});
`,
      risk: "concurrency",
      riskNote:
        "`Promise.race` settles with the first promise to settle, success or failure. A mirror that is down answers fastest, with an error, so the whole download fails while a healthy mirror is still working. The result depends on which concurrent request wins the race. `Promise.any` waits for the first success, and rejects only when all fail.",
      hints: [
        "`race` takes the first promise that settles. Does a rejection count as settling?",
        "Give one mirror a `get` that rejects right away and another that resolves after 10 ms. The AI's code rejects, though a mirror had the file.",
        "Swap `Promise.race` for `Promise.any`: it takes the first fulfilled promise and rejects only if every mirror fails.",
      ],
    },
  ],
};
