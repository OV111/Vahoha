// Lab for the mern-2 lesson "Fetch, response.ok and typed error handling".
// The runner has no network, so every task takes `fetchFn` as a parameter and
// the tests pass in fake responses shaped like fetch's.
// Debug -> Build -> Review AI code. labs.test.js runs every starter (must fail),
// solution (must pass) and the review task's AI code and proof test.

export default {
  minutes: 15,
  status: "draft",
  tasks: [
    {
      id: "fetch-fix-missing-ok-check",
      type: "fix",
      title: "The server said 404, the app said nothing",
      prompt:
        "`getUser(fetchFn, id)` loads a user. For an id that doesn't exist the server answers **404** with `{ \"message\": \"Not found\" }`, and the profile page shows a user with no name instead of an error. Find out why no error was raised, then fix it so any answer that isn't OK rejects with an error that names the status.",
      goals: ["A 200 returns the user", "A 404 or 500 rejects", "The error message names the status", "Name the bug in one line"],
      file: "getUser.js",
      starter: `async function getUser(fetchFn, id) {
  const response = await fetchFn("/api/users/" + id);
  return response.json();
}

module.exports = getUser;
`,
      tests: `const getUser = require("./getUser");

const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: jest.fn().mockResolvedValue(body),
});

const failure = async (promise) => {
  try {
    await promise;
    return null;
  } catch (error) {
    return error;
  }
};

test("a 200 returns the user", async () => {
  const fetchFn = jest.fn().mockResolvedValue(reply(200, { name: "Ada" }));
  expect(await getUser(fetchFn, 1)).toEqual({ name: "Ada" });
  expect(fetchFn).toHaveBeenCalledWith("/api/users/1");
});

test("a 404 rejects and names the status", async () => {
  const fetchFn = jest.fn().mockResolvedValue(reply(404, { message: "Not found" }));
  const error = await failure(getUser(fetchFn, 99));
  expect(error).toBeTruthy();
  expect(error.message).toContain("404");
});

test("a 500 rejects", async () => {
  const fetchFn = jest.fn().mockResolvedValue(reply(500, { message: "Oops" }));
  expect(await failure(getUser(fetchFn, 1))).toBeTruthy();
});
`,
      solution: `async function getUser(fetchFn, id) {
  const response = await fetchFn("/api/users/" + id);
  if (!response.ok) throw new Error("Request failed with status " + response.status);
  return response.json();
}

module.exports = getUser;
`,
      cause:
        "fetch rejects only when no answer arrives at all (network down, CORS, aborted). A 404 or 500 is still an answer, so the promise fulfills and the code reads the error body as if it were a user. Check `response.ok` and throw when it is false.",
      hints: [
        "Does fetch's promise reject when the server answers 404, or only when there is no answer at all?",
        "A 404 is a successful *request* with an unsuccessful *status*. Look at `response.ok` and `response.status`.",
        "Before reading the body: `if (!response.ok) throw new Error(\"Request failed with status \" + response.status);`",
      ],
    },
    {
      id: "fetch-write-typed-errors",
      type: "write",
      title: "Tell the three failures apart",
      prompt:
        "Write `request(fetchFn, url)`. It returns the parsed JSON, or rejects with an `ApiError` whose `kind` says what went wrong, because each one needs a different answer in the UI:\n\n- `\"network\"`: `fetchFn` itself rejected (offline, server unreachable). No `status`.\n- `\"http\"`: the server answered, but not OK. Set `status`.\n- `\"data\"`: the answer was OK but the body isn't valid JSON. Set `status`.\n\n`ApiError` is already written for you.",
      goals: ["OK answers return the parsed data", "Unreachable server: kind `network`", "Not OK: kind `http` with the status", "Broken body: kind `data`"],
      file: "api.js",
      starter: `class ApiError extends Error {
  constructor(kind, message, status) {
    super(message);
    this.kind = kind;
    this.status = status;
  }
}

async function request(fetchFn, url) {
  // your code here
}

module.exports = { request, ApiError };
`,
      tests: `const { request, ApiError } = require("./api");

const reply = (status, json) => ({ ok: status >= 200 && status < 300, status, json });

const failure = async (promise) => {
  try {
    await promise;
    return null;
  } catch (error) {
    return error;
  }
};

test("an OK answer returns the data", async () => {
  const fetchFn = jest.fn().mockResolvedValue(reply(200, () => Promise.resolve({ id: 1 })));
  expect(await request(fetchFn, "/api/items")).toEqual({ id: 1 });
});

test("an unreachable server is a network error", async () => {
  const fetchFn = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));
  const error = await failure(request(fetchFn, "/api/items"));
  expect(error instanceof ApiError).toBe(true);
  expect(error.kind).toBe("network");
});

test("a 404 is an http error with its status", async () => {
  const fetchFn = jest.fn().mockResolvedValue(reply(404, () => Promise.resolve({})));
  const error = await failure(request(fetchFn, "/api/items"));
  expect(error instanceof ApiError).toBe(true);
  expect([error.kind, error.status]).toEqual(["http", 404]);
});

test("a broken body is a data error", async () => {
  const fetchFn = jest.fn().mockResolvedValue(reply(200, () => Promise.reject(new SyntaxError("Unexpected token <"))));
  const error = await failure(request(fetchFn, "/api/items"));
  expect(error instanceof ApiError).toBe(true);
  expect([error.kind, error.status]).toEqual(["data", 200]);
});
`,
      solution: `class ApiError extends Error {
  constructor(kind, message, status) {
    super(message);
    this.kind = kind;
    this.status = status;
  }
}

async function request(fetchFn, url) {
  let response;
  try {
    response = await fetchFn(url);
  } catch {
    throw new ApiError("network", "Could not reach the server");
  }

  if (!response.ok) throw new ApiError("http", "Request failed with status " + response.status, response.status);

  try {
    return await response.json();
  } catch {
    throw new ApiError("data", "The server sent data we can't read", response.status);
  }
}

module.exports = { request, ApiError };
`,
      hints: [
        "There are two `await`s that can fail: `fetchFn(url)` and `response.json()`. Between them sits the `ok` check.",
        "Wrap each `await` in its own `try`/`catch` so you know which step failed, and throw an `ApiError` with the right `kind`.",
        "`try { response = await fetchFn(url) } catch { throw new ApiError(\"network\", ...) }`; then `if (!response.ok) throw new ApiError(\"http\", ..., response.status)`; then `try { return await response.json() } catch { throw new ApiError(\"data\", ..., response.status) }`.",
      ],
    },
    {
      id: "fetch-review-no-content",
      type: "review",
      title: "The AI's API helper crashes on delete",
      request: "Write a helper that calls our API and returns the JSON.",
      prompt:
        "An AI wrote `getJSON(fetchFn, url, options)`. It even checks `response.ok`, and its own tests pass. The whole app is about to use it, and **our DELETE endpoints answer `204 No Content`: an OK status with an empty body.** The helper should give `null` for those. Is it production-ready?",
      steps: [
        { label: "Read", detail: "the AI's code and the request it answered" },
        { label: "Find", detail: "which OK answer has no JSON" },
        { label: "Prove", detail: "write one test that fails on the AI's code" },
        { label: "Fix", detail: "make every test pass, including yours" },
        { label: "Name it", detail: "the risk, in one line" },
      ],
      file: "getJSON.js",
      starter: `async function getJSON(fetchFn, url, options) {
  const response = await fetchFn(url, options);
  if (!response.ok) throw new Error("Request failed with status " + response.status);
  return response.json();
}

module.exports = getJSON;
`,
      happyTests: `const getJSON = require("./getJSON");

const reply = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: jest.fn().mockResolvedValue(body),
});

test("returns the JSON of an OK answer", async () => {
  const fetchFn = jest.fn().mockResolvedValue(reply(200, { id: 1 }));
  expect(await getJSON(fetchFn, "/api/items/1")).toEqual({ id: 1 });
});

test("rejects when the answer is not OK", async () => {
  const fetchFn = jest.fn().mockResolvedValue(reply(500, {}));
  let error = null;
  try {
    await getJSON(fetchFn, "/api/items/1");
  } catch (caught) {
    error = caught;
  }
  expect(error).toBeTruthy();
});
`,
      tests: `const getJSON = require("./getJSON");

// A 204 has no body: reading it as JSON throws, like the real Response does.
const noContent = () => ({
  ok: true,
  status: 204,
  json: jest.fn().mockRejectedValue(new SyntaxError("Unexpected end of JSON input")),
});

test("a 204 No Content gives null", async () => {
  const fetchFn = jest.fn().mockResolvedValue(noContent());
  expect(await getJSON(fetchFn, "/api/items/1", { method: "DELETE" })).toBe(null);
});

test("a 204 body is never read", async () => {
  const response = noContent();
  const fetchFn = jest.fn().mockResolvedValue(response);
  await getJSON(fetchFn, "/api/items/1", { method: "DELETE" }).catch(() => {});
  expect(response.json).toHaveBeenCalledTimes(0);
});
`,
      solution: `async function getJSON(fetchFn, url, options) {
  const response = await fetchFn(url, options);
  if (!response.ok) throw new Error("Request failed with status " + response.status);
  // 204 No Content is OK but has no body; reading it as JSON would throw.
  if (response.status === 204) return null;
  return response.json();
}

module.exports = getJSON;
`,
      testFile: "getJSON.review.test.js",
      testStarter: `// Prove the problem: this test should FAIL on the AI's code
// and PASS once you've fixed it.
const getJSON = require("./getJSON");

test("deleting an item gives null", async () => {
  // your test here
});
`,
      proofTest: `const getJSON = require("./getJSON");

test("deleting an item gives null", async () => {
  const response = {
    ok: true,
    status: 204,
    json: () => Promise.reject(new SyntaxError("Unexpected end of JSON input")),
  };
  const fetchFn = jest.fn().mockResolvedValue(response);
  expect(await getJSON(fetchFn, "/api/items/1", { method: "DELETE" })).toBe(null);
});
`,
      risk: "boundary",
      riskNote:
        "`response.ok` is true for every 2xx status, including 204 No Content, which has an empty body. `response.json()` on an empty body throws a SyntaxError, so every successful delete looks like a failure. Handle 204 before reading the body.",
      hints: [
        "`ok` is true for any 2xx status. Is every 2xx answer guaranteed to have a JSON body?",
        "Fake a response with `ok: true`, `status: 204` and a `json` that rejects with a SyntaxError, like a real empty body. Expect `null`.",
        "After the `ok` check: `if (response.status === 204) return null;`",
      ],
    },
  ],
};
