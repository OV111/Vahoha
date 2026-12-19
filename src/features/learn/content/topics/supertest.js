// Same shape as jest-basics.js (learn_topics). Supertest for Express API
// tests without a running server.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "supertest",
  title: "Supertest: testing Express endpoints",
  mystery: "The 'integration test' hit the real server on :5000 — but a teammate's local server was running OLD code, so the tests passed against the wrong build for a week.",
  minutes: 30,
  lang: "js",
  requires: ["jest-basics", "rest-design"],

  shortAnswer:
    "Supertest takes your Express app (not a URL) and drives it in-process: request(app).get('/api/posts').send(body).expect(200) chains method, path, body, headers and assertions into one fluent call. No server needed — it binds an ephemeral port internally. Pair it with a real test database (mongodb-memory-server) for true integration tests, and assert on status, body shape, and headers, not just 'it didn't crash'.",

  ideas: [
    { id: "app-not-url", text: "Supertest wraps the Express app object — it starts an ephemeral server in-process, no port conflicts" },
    { id: "fluent", text: "request(app).get(path).send(body).set(headers).expect(status, body) chains the whole request" },
    { id: "expect-asserts", text: ".expect(status) and .expect(body) ARE assertions — a test without them verifies nothing" },
    { id: "test-db", text: "Integration tests need a real DB — mongodb-memory-server gives an in-memory MongoDB per suite" },
    { id: "auth-test", text: "Test protected routes by minting a real token (jsonwebtoken sign) or bypassing middleware in test setup" },
    { id: "supertest-vs-fetch", text: "fetch hits a running server (slow, flaky, port conflicts); Supertest drives the app directly (fast, isolated)" },
  ],

  misconceptions: [
    {
      id: "need-server",
      belief: "You have to start the Express server (npm run server) before testing endpoints",
      correction: "Supertest takes the app object and binds an ephemeral port itself — no manual server, no port conflicts, no stale-code risk from a forgotten running instance.",
    },
    {
      id: "status-only",
      belief: "expect(200) is enough — status proves the endpoint works",
      correction: "A 200 with the wrong body shape is still broken. Assert on body fields (res.body.posts.length) and content-type too.",
    },
    {
      id: "mock-everything",
      belief: "Mock the DB in API tests so they're 'unit tests'",
      correction: "Then you're testing mocks, not the endpoint. API tests are integration tests — use a real (in-memory) DB so queries, validation and serialization all run for real.",
    },
    {
      id: "test-db",
      belief: "Tests can share database state — clean up occasionally",
      correction: "Shared state makes tests order-dependent and flaky. Clear collections in beforeEach (or use transactions) so each test starts from a known state.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "The fluent request chain",
      simpler:
        "Supertest is a drive-thru for your API: you tell it the app, the path, the body and what you expect back — it hands you the receipt.",
      blocks: [
        text(
          "basics-1",
          `Import your Express app and chain the request:

\`\`\`js
const request = require("supertest");
const app = require("../app"); // your Express app, NOT a URL

it("GET /api/posts returns posts", async () => {
  const res = await request(app)
    .get("/api/posts")
    .expect(200)
    .expect("Content-Type", /json/);

  expect(res.body.posts).toHaveLength(2);
});

it("POST /api/posts creates a post", async () => {
  const res = await request(app)
    .post("/api/posts")
    .send({ title: "Hello", body: "World" })
    .expect(201);

  expect(res.body.post.title).toBe("Hello");
});
\`\`\`

The chain covers method (\`.get/.post/.put/.patch/.delete\`), path, \`.send(body)\`, \`.set(header, value)\`, \`.query(params)\`, and \`.expect()\` assertions on status, headers or body. \`.expect()\` throws on mismatch — it IS the assertion, no separate expect needed for status.

Key: you pass the **app object**, not \`http://localhost:5000\`. Supertest binds an ephemeral port internally — tests can't collide with your dev server or each other.`,
        ),
        {
          id: "basics-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "The chain in one line",
          source: `await request(app)
  .post("/api/posts")
  .set("Authorization", \`Bearer \${token}\`)
  .send({ title: "Hi" })
  .expect(201)
  .expect((res) => {
    if (!res.body.post._id) throw new Error("missing id");
  });`,
        },
        question(
          "q-app",
          "app-not-url",
          "What do you pass to request() in Supertest?",
          {
            app: "The Express app object — it binds an ephemeral port in-process",
            url: "http://localhost:5000 — a running server URL",
            port: "Just the port number",
          },
          "app",
          "Supertest drives the app directly — no running server needed, no port conflicts.",
        ),
        question(
          "q-expect",
          "expect-asserts",
          "What does .expect(200) do in the chain?",
          {
            assert: "Asserts the response status is 200 — throws on mismatch",
            send: "Sends a 200 status to the server",
            wait: "Waits 200ms",
          },
          "assert",
          ".expect() is an assertion built into the chain — it fails the test if the response doesn't match.",
        ),
      ],
    },
    {
      id: "db",
      title: "The test database",
      simpler:
        "API tests need a real database or they're testing mocks. mongodb-memory-server spins up a real MongoDB in RAM — real queries, real validation, zero cleanup.",
      blocks: [
        text(
          "db-1",
          `The pattern for Express + MongoDB API tests:

\`\`\`js
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase(); // clean slate per test
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
\`\`\`

Why this works: real MongoDB semantics (queries, indexes, validation) with no external dependency, and \`dropDatabase()\` in \`beforeEach\` gives every test a known-empty state — no order dependence, no flaky cleanup.

The alternative — mocking the db layer — turns API tests into 'does my mock wiring work' tests. The endpoint's real value is that query + validation + serialization actually run together.`,
        ),
        question(
          "q-memory",
          "test-db",
          "Why mongodb-memory-server instead of mocking the DB in API tests?",
          {
            real: "It runs real MongoDB in RAM — queries and validation actually execute",
            fast: "It's faster than any database",
            free: "It's the only free option",
          },
          "real",
          "API tests are integration tests — the point is that the endpoint's real DB calls work. A memory server gives real semantics without infrastructure.",
          { difficulty: 2 },
        ),
        question(
          "q-clean",
          "test-db",
          "How do you keep API tests independent?",
          {
            drop: "dropDatabase() in beforeEach — every test starts empty",
            after: "Clean up only in afterAll",
            unique: "Use unique ids per test",
          },
          "drop",
          "Per-test cleanup in beforeEach prevents order dependence — each test sees only its own data.",
        ),
        realCase(
          "db-case",
          "The test that hit production-shaped data",
          "An API test suite ran against a shared staging database. One test's leftover 'admin' user made another test's 'register new user' fail — and a cleanup script once truncated the wrong collection.",
          "Flaky CI and a near-miss data loss on shared infra.",
          "Tests shared mutable state on a real database — order-dependent and dangerous.",
          "Switched to mongodb-memory-server with dropDatabase() in beforeEach — isolated, fast, zero risk to shared data.",
        ),
      ],
    },
    {
      id: "auth",
      title: "Testing protected routes",
      simpler:
        "Protected routes need a real token — mint one with the same secret the app uses, or the test is checking a different code path than production.",
      blocks: [
        text(
          "auth-1",
          `Two approaches for auth-protected endpoints:

\`\`\`js
// OPTION A — mint a real JWT (tests the full auth path)
const jwt = require("jsonwebtoken");
const token = jwt.sign({ sub: user._id, role: "user" }, process.env.JWT_SECRET);

await request(app)
  .get("/api/me")
  .set("Authorization", \`Bearer \${token}\`)
  .expect(200);

// and the negative case — no token
await request(app).get("/api/me").expect(401);
\`\`\`

\`\`\`js
// OPTION B — bypass auth in test setup (tests the handler, not the middleware)
app.use("/api/test", (req, res, next) => {
  req.user = testUser; // inject identity directly
  next();
}, protectedRouter);
\`\`\`

Prefer A for auth-critical paths — it tests middleware + handler together. Use B when you're testing business logic and auth is already covered elsewhere. Always test BOTH the authorized and unauthorized cases — a route that only checks 'does it work with a token' misses the 401 path entirely.`,
        ),
        question(
          "q-mint",
          "auth-test",
          "Best way to test a JWT-protected route?",
          {
            mint: "Sign a real token with the app's secret and send it in the Authorization header",
            bypass: "Always bypass auth middleware in tests",
            none: "Don't test protected routes",
          },
          "mint",
          "Minting a real token tests the full path — middleware verifies it exactly like production. Bypass only for logic-focused tests.",
          { difficulty: 2 },
        ),
        question(
          "q-negative",
          "auth-test",
          "Besides the happy-path 200, what MUST you test on a protected route?",
          {
            neg: "The unauthorized case — missing/invalid token returns 401",
            speed: "That it responds quickly",
            body: "That the body is non-empty",
          },
          "neg",
          "The 401 path is half the contract — a route that forgets auth passes a happy-path-only test.",
        ),
      ],
    },
    {
      id: "vs-fetch",
      title: "Supertest vs fetch-based tests",
      simpler:
        "fetch tests need a running server — like test-driving a car that's parked at someone else's house. Supertest hot-wires the engine in your own garage.",
      blocks: [
        text(
          "vs-fetch-1",
          `The comparison:

| | Supertest | fetch/axios to a URL |
| --- | --- | --- |
| Server needed | No — app object, ephemeral port | Yes — must be running |
| Speed | Fast — in-process | Slower — real HTTP |
| Isolation | Per-test, no conflicts | Port conflicts, stale code risk |
| What's tested | App + middleware + routes + DB | The deployed/running server |

fetch-based tests have a place — **smoke tests against a deployed environment** (staging E2E) verify the real thing works end-to-end. But for the fast feedback loop on every commit, Supertest's in-process approach is the standard for Express APIs: it exercises your real middleware stack, real routes, real DB — without the operational overhead of a server lifecycle.`,
        ),
        question(
          "q-vs",
          "supertest-vs-fetch",
          "When is a fetch-based test appropriate?",
          {
            smoke: "Smoke/E2E tests against a deployed staging environment",
            unit: "Every unit test on every commit",
            never: "Never — Supertest replaces it entirely",
          },
          "smoke",
          "Deployed-environment smoke tests verify the real thing; Supertest handles the fast per-commit integration loop.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "request(app).method(path).send(body).expect(status) for every endpoint",
      "mongodb-memory-server for a real test DB with dropDatabase() in beforeEach",
      "Real JWTs for auth-path tests; bypass only for logic-focused tests",
      "Asserting on status AND body shape, not just 'no crash'",
    ],
    avoid: [
      "Starting a real server for tests — port conflicts and stale code",
      "Mocking the DB layer in API tests — you test the mocks, not the endpoint",
      "Testing only the 200 path — always cover 401/404/422",
      "Shared mutable DB state across tests",
    ],
  },

  explain: {
    prompt: "How do you test Express endpoints with Supertest?",
    modelAnswer:
      "Supertest takes your Express app object — not a URL — and drives it in-process on an ephemeral port, so no server lifecycle, port conflicts, or stale-code risk. Chain requests fluently: request(app).get('/api/posts').send(body).set('Authorization', 'Bearer ' + token).expect(200) — .expect() assertions on status, headers and body ARE the test assertions. For the database, use mongodb-memory-server to run real MongoDB in RAM: connect in beforeAll, dropDatabase() in beforeEach for known-empty state per test, disconnect in afterAll — real queries and validation without shared-state flakiness. Test protected routes by minting real JWTs with the app's secret (covers middleware + handler together), always including the 401 negative case; bypass auth only when testing business logic in isolation. Assert on status AND body shape — a 200 with wrong data is still broken. Reserve fetch-based tests for deployed-environment smoke tests; Supertest is the fast per-commit integration loop.",
  },

  reviewQuestions: [
    reviewQuestion("r-app", "app-not-url", "Supertest request() takes…", { app: "The Express app object", url: "A server URL", port: "A port number" }, "app", "It binds an ephemeral port in-process — no running server."),
    reviewQuestion("r-expect", "expect-asserts", ".expect(200) does what?", { assert: "Asserts status — throws on mismatch", send: "Sends status", wait: "Waits" }, "assert", "It's a built-in assertion in the chain."),
    reviewQuestion("r-db", "test-db", "API tests need…", { mem: "A real DB (mongodb-memory-server) — not mocks", mock: "Mocked DB only", none: "No DB" }, "mem", "Integration tests exercise real queries — memory server gives real semantics."),
    reviewQuestion("r-auth", "auth-test", "Test JWT-protected routes by…", { mint: "Minting a real token with the app secret", bypass: "Always bypassing auth", skip: "Skipping auth tests" }, "mint", "Real tokens test the full middleware+handler path."),
    reviewQuestion("r-clean", "test-db", "Keep API tests independent via…", { drop: "dropDatabase() in beforeEach", after: "afterAll cleanup only", unique: "Unique ids" }, "drop", "Per-test reset prevents order dependence."),
  ],

  summary: [
    "request(app) drives Express in-process — no server, no port conflicts",
    "Chain: method → path → send/set → expect(status/body)",
    ".expect() IS the assertion — always assert status AND body shape",
    "mongodb-memory-server + dropDatabase() in beforeEach for real, isolated DB tests",
    "Mint real JWTs for auth paths; always test the 401 case too",
    "Supertest for per-commit tests; fetch for deployed smoke tests",
  ],

  sources: [
    { label: "Supertest — GitHub", url: "https://github.com/ladjs/supertest" },
    { label: "Supertest — Docs", url: "https://visionmedia.github.io/supertest/" },
    { label: "mongodb-memory-server", url: "https://github.com/typegoose/mongodb-memory-server" },
  ],
};
