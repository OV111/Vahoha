// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-typed-mocks",
  title: "Typed mocks and test factories",
  mystery: "A test mocked the UserService with `{ findById: jest.fn() }` — missing `create`, `update`, `delete`. TypeScript didn't complain because jest.fn() returns any. The test passed while the real code called userService.create() — undefined at runtime. What type makes partial mocks safe?",
  minutes: 45,
  lang: "ts",
  requires: ["ts-testing", "ts-utility-types", "ts-generic-apis"],

  shortAnswer:
    "Untyped mocks (jest.fn(), vi.fn()) return any — they silently accept wrong signatures. Partial<T> makes every method optional for mocking subsets; vi.mocked()/jest.mocked() preserve the original function's type while tracking calls. Typed test factories build valid objects with overrides — `makeUser({ name: 'x' })` returns a complete User with sensible defaults. MSW (Mock Service Worker) intercepts network at the browser/service-worker level for realistic API mocking.",

  ideas: [
    { id: "mocked-helper", text: "vi.mocked(fn)/jest.mocked(fn) wraps a function keeping its type while adding mock tracking" },
    { id: "partial-mock", text: "Partial<T> makes all properties optional — for mocking subsets of large interfaces" },
    { id: "mocked-of", text: "Mocked<T> / MockedFunction<T> types preserve signatures while adding mock methods" },
    { id: "factory", text: "Test factories (makeUser, createOrder) return complete objects with defaults + overrides" },
    { id: "msw", text: "Mock Service Worker intercepts fetch at network level — mocks HTTP, not functions" },
  ],

  misconceptions: [
    {
      id: "any-mock",
      belief: "jest.fn() returning any is fine — tests are throwaway",
      correction: "any mocks accept any arguments and return any — they can't catch signature mismatches between test and implementation. vi.mocked preserves the real signature so wrong calls fail type-checking.",
    },
    {
      id: "partial-everything",
      belief: "Always use Partial<T> for mocks",
      correction: "Partial makes everything optional — the mock might be missing methods the code under test actually calls. Use full mocks when possible; Partial only for genuinely partial dependencies.",
    },
    {
      id: "msw-vs-vi", belief: "MSW and vi.mock do the same thing",
      correction: "vi.mock replaces a module's functions; MSW intercepts actual HTTP requests. MSW tests the real fetch/axios code path; vi.mock bypasses it entirely.",
    },
  ],

  sections: [
    {
      id: "mocked-helper",
      title: "vi.mocked and typed mocks",
      simpler:
        "vi.mocked is a name tag for mock functions: it keeps the original function's signature (so wrong calls fail) while adding spy tracking (so you can assert calls). jest.fn() alone is an untracked any.",
      blocks: [
        text(
          "mocked-1",
          `\`vi.fn()\` / \`jest.fn()\` create mock functions — but they return \`any\` unless typed:

\`\`\`ts
const mockFetch = vi.fn();  // Mock<(...args:any[])=>any> — accepts anything
mockFetch("wrong", 123);    // compiles! returns any
\`\`\`

**\`vi.mocked()\`** wraps an existing function keeping its type:

\`\`\`ts
import { vi } from "vitest";
import { fetchUser } from "./api";

const mockFetchUser = vi.mocked(fetchUser);
mockFetchUser.mockResolvedValue({ id: 1, name: "Bo" } as User);

// type-safe: wrong args fail, wrong return fails
mockFetchUser.mockResolvedValue({ wrong: true });  // Error: not a User
mockFetchUser(123);                                 // Error: expects number id
\`\`\`

**\`vi.mock()\`** hoists module replacement — the factory must return typed mocks:

\`\`\`ts
vi.mock("./api", () => ({
  fetchUser: vi.fn().mockResolvedValue({ id: 1, name: "Bo" }),
}));
// import { fetchUser } from "./api" — now it's the mock
\`\`\`

**jest.mocked()** is the Jest equivalent — same idea, same type preservation.`,
        ),
        {
          id: "mocked-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `import { vi, describe, it, expect } from "vitest";
import { UserService } from "./UserService";

// typed mock preserving the real signature
const mockService = vi.mocked(UserService, { deep: true });

it("calls findById with correct args", async () => {
  mockService.findById.mockResolvedValue({ id: 1, name: "Bo" });

  await getUserProfile(1);  // code under test

  expect(mockService.findById).toHaveBeenCalledWith(1);  // typed args
  // wrong: expect(mockService.findById).toHaveBeenCalledWith("1"); // type error
});`,
        },
        question(
          "q-mocked",
          "mocked-helper",
          "vi.mocked(fn) differs from vi.fn() how?",
          {
            type: "Preserves fn's signature while adding mock tracking — wrong calls fail type-checking",
            same: "They are identical",
            faster: "It's faster",
          },
          "type",
          "vi.fn() is untyped any; vi.mocked keeps the real signature so test and implementation can't drift apart.",
        ),
        question(
          "q-deep",
          "mocked-helper",
          "vi.mocked(obj, { deep: true }) does what?",
          {
            deep: "Recursively mocks all methods on the object — every function becomes a mock",
            shallow: "Only mocks top-level",
            clone: "Clones the object",
          },
          "deep",
          "deep:true traverses nested objects/classes mocking every function — for service objects with multiple methods.",
          { difficulty: 2 },
        ),
        realCase(
          "mocked-case",
          "The mock that accepted garbage",
          "A test used jest.fn() for an API client. The mock accepted any arguments — including wrong types — and returned undefined.",
          "The code under test called api.getUser('123') with a string instead of number — the mock happily returned undefined, the test passed, production broke.",
          "Untyped mocks can't catch signature mismatches between test doubles and real implementations.",
          "vi.mocked(apiClient) preserved the real signature — api.getUser('123') became a compile error in the test, caught before runtime.",
        ),
      ],
    },
    {
      id: "partial-factory",
      title: "Partial mocks and test factories",
      simpler:
        "Partial<T> says 'I only need some of this object's methods' — the rest can be absent. Test factories are assembly lines for valid objects: sensible defaults with the ability to override just what the test cares about.",
      blocks: [
        text(
          "partial-1",
          `**Partial mocks** for dependencies where you only need some methods:

\`\`\`ts
interface UserRepo {
  findById(id: number): Promise<User | null>;
  create(data: CreateUser): Promise<User>;
  update(id: number, data: Partial<User>): Promise<User>;
  delete(id: number): Promise<void>;
}

// mock only what this test needs:
const repo: Partial<UserRepo> = {
  findById: vi.fn().mockResolvedValue({ id: 1, name: "Bo" }),
  // create/update/delete absent — Partial makes them optional
};
\`\`\`

**Test factories** build complete objects with overrides:

\`\`\`ts
function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    name: "Test User",
    email: "test@example.com",
    role: "user",
    createdAt: new Date("2024-01-01"),
    ...overrides,  // test-specific changes last
  };
}

// usage:
it("greets admin differently", () => {
  const admin = makeUser({ role: "admin", name: "Root" });
  expect(greet(admin)).toContain("Welcome back, Root");
});
\`\`\`

The factory guarantees **every required field has a valid default** — tests only specify what they're actually testing. No more \`{ id: 1, name: "x" }\` missing fields that happen to work until the code reads them.`,
        ),
        {
          id: "partial-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// typed partial mock — only needed methods
function mockRepo(overrides: Partial<UserRepo> = {}): Partial<UserRepo> {
  return {
    findById: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue(makeUser()),
    ...overrides,
  };
}

it("returns user when found", async () => {
  const repo = mockRepo({
    findById: vi.fn().mockResolvedValue(makeUser({ id: 42 })),
  });
  const result = await getUser(repo as UserRepo, 42);
  expect(result?.name).toBe("Test User");
});

// factory with nested defaults:
function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "ord_1",
    userId: 1,
    items: [makeOrderItem()],
    status: "pending",
    total: 99.99,
    ...overrides,
  };
}`,
        },
        question(
          "q-partial-mock",
          "partial-mock",
          "When is Partial<T> appropriate for mocks?",
          {
            subset: "When the code under test only calls a subset of the interface's methods",
            always: "Always — it's the standard",
            never: "Never — mock everything",
          },
          "subset",
          "Partial makes methods optional — safe only when the tested code doesn't call the missing ones. Full mocks are safer when possible.",
          { difficulty: 2 },
        ),
        question(
          "q-factory",
          "factory",
          "What does a test factory like makeUser(overrides) solve?",
          {
            defaults: "Every required field gets a valid default; overrides only change what the test cares about",
            speed: "It's faster to write",
            mock: "It mocks the object",
          },
          "defaults",
          "Factories eliminate 'missing field that happens to work' bugs — the object is always complete and valid.",
        ),
        realCase(
          "partial-case",
          "The partial mock that hid a missing method",
          "A service depended on UserRepo with 4 methods. A test mocked only findById using Partial<UserRepo> — but the code path also called update() for logging.",
          "The test passed because update was never reached in that path; a different test that DID reach it failed with 'update is not a function' — confusing because the mock 'worked' elsewhere.",
          "Partial mock silently omitted a method the code could call; the missing method only surfaced on untested paths.",
          "Using a full mock (all methods as vi.fn()) or explicitly listing expected calls made the dependency contract visible — missing methods failed at mock creation, not mid-test.",
        ),
      ],
    },
    {
      id: "msw",
      title: "Mock Service Worker for API mocking",
      simpler:
        "vi.mock replaces functions in your code; MSW intercepts actual HTTP requests at the network level. Your fetch/axios code runs for real — only the network response is faked.",
      blocks: [
        text(
          "msw-1",
          `**Mock Service Worker (MSW)** intercepts HTTP requests — not function calls:

\`\`\`ts
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";  // or msw/browser for frontend

const server = setupServer(
  http.get("/api/users/:id", ({ params }) => {
    return HttpResponse.json({ id: params.id, name: "Mock User" });
  }),
  http.post("/api/users", async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ id: 1, ...body }, { status: 201 });
  }),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
\`\`\`

Your code calls \`fetch("/api/users/1")\` normally — MSW intercepts at the network layer and returns the mocked response. The real fetch, headers, JSON parsing all execute.

**vs vi.mock**:

| | vi.mock | MSW |
|---|---|---|
| Level | Function/module | HTTP request |
| Tests | Mocked functions | Real fetch code path |
| Setup | Per-module factory | Global request handlers |
| Best for | Unit tests, isolated logic | Integration tests, API contracts |

**Typed handlers**: MSW handlers can be typed with your API schema — the mocked response is checked against the same Zod/type contract as real responses.`,
        ),
        {
          id: "msw-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// src/test/msw.ts — shared handlers
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const handlers = [
  http.get("*/api/users/:id", ({ params }) => {
    const user = mockUsers.find(u => u.id === Number(params.id));
    if (!user) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json(user);
  }),
  http.post("*/api/users", async ({ request }) => {
    const body = await request.json() as CreateUser;
    return HttpResponse.json(makeUser(body), { status: 201 });
  }),
];

export const server = setupServer(...handlers);

// per-test override:
// server.use(http.get("*/api/users/1", () => HttpResponse.json(specialUser)));`,
        },
        question(
          "q-msw-level",
          "msw",
          "MSW intercepts at what level?",
          {
            network: "HTTP/network level — real fetch code runs, only responses are mocked",
            function: "Function calls like vi.mock",
            module: "Module imports",
          },
          "network",
          "MSW sits between your code and the network — fetch/axios execute normally, MSW fakes the response.",
        ),
        question(
          "q-msw-vs-vimock",
          "msw",
          "When prefer MSW over vi.mock?",
          {
            integration: "Integration tests where you want the real fetch/HTTP code path tested",
            unit: "Unit tests for pure logic",
            always: "Always — it's better",
          },
          "integration",
          "vi.mock for unit isolation; MSW for testing the real request/response flow including headers, status codes, JSON parsing.",
          { difficulty: 2 },
        ),
        realCase(
          "msw-case",
          "The fetch mock that missed a header bug",
          "Tests used vi.mock to replace the api client's fetch function. A bug where auth headers weren't sent passed all tests.",
          "Production API calls returned 401 — the mock never checked headers because it replaced the whole fetch call.",
          "vi.mock bypassed the real HTTP layer entirely — headers, content-type, credentials were never exercised.",
          "MSW intercepted at network level — the real fetch ran with real headers; tests caught the missing auth header immediately.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "vi.mocked(fn) or jest.mocked(fn) to preserve signatures while adding mock tracking",
      "vi.mocked(obj, { deep: true }) for service objects with multiple methods",
      "Partial<T> for mocks where the tested code only calls a subset of methods",
      "Test factories (makeUser, createOrder) for complete objects with valid defaults + overrides",
      "MSW for integration tests mocking HTTP at network level",
    ],
    avoid: [
      "jest.fn()/vi.fn() without types — they return any and accept wrong args",
      "Partial<T> when the code might call unmocked methods — use full mocks",
      "Manually constructing test objects field-by-field — factories prevent missing-field bugs",
      "vi.mock for testing HTTP behavior — it bypasses the real request path; use MSW",
      "Mocking at the wrong level — mock external boundaries, not internal logic",
    ],
  },

  explain: {
    prompt: "Explain typed mocks (vi.mocked, Partial<T>), test factories, and MSW — when each fits and what problems they solve.",
    modelAnswer:
      "vi.fn()/jest.fn() create untyped mocks returning any — they accept wrong arguments silently. vi.mocked(fn) wraps a real function preserving its signature while adding call tracking, so test doubles can't drift from implementations; { deep: true } recursively mocks object methods. Partial<T> makes all properties optional for mocking subsets of large interfaces — safe only when tested code doesn't call missing methods. Test factories like makeUser(overrides) return complete objects with valid defaults, so tests specify only what they care about — eliminating 'missing field that happens to work' bugs. MSW (Mock Service Worker) intercepts HTTP at the network level: real fetch/axios code runs with real headers and JSON parsing, only responses are faked — ideal for integration tests and API contract testing where vi.mock would bypass the entire request path. Use vi.mock for unit isolation, MSW for testing real HTTP behavior.",
  },

  reviewQuestions: [
    reviewQuestion("r-mocked", "mocked-helper", "vi.mocked(fn) preserves...", { signature: "fn's signature while adding mock tracking", any: "Returns any", speed: "Speed" }, "signature", "Typed mocks catch signature mismatches."),
    reviewQuestion("r-deep", "mocked-helper", "vi.mocked(obj, { deep: true })...", { recursive: "Recursively mocks all methods", shallow: "Top-level only", clone: "Clones" }, "recursive", "Deep mocks every function on the object."),
    reviewQuestion("r-partial", "partial-mock", "Partial<T> for mocks is safe when...", { subset: "Tested code only calls a subset of methods", always: "Always", never: "Never" }, "subset", "Missing methods fail if called — only safe for partial deps."),
    reviewQuestion("r-factory", "factory", "Test factories solve...", { defaults: "Complete objects with valid defaults + targeted overrides", speed: "Speed", mock: "Mocking" }, "defaults", "No missing-field bugs; tests specify only what matters."),
    reviewQuestion("r-msw", "msw", "MSW intercepts at...", { network: "HTTP/network level — real fetch runs", function: "Function calls", module: "Modules" }, "network", "Real request path; only responses are faked."),
    reviewQuestion("r-msw-vs", "msw", "Prefer MSW over vi.mock for...", { integration: "Integration tests needing real HTTP path", unit: "Unit tests", always: "Always" }, "integration", "vi.mock for units; MSW for real request/response flow."),
  ],

  summary: [
    "vi.mocked preserves signatures; vi.fn() returns untyped any",
    "Partial<T> for subset mocks — risky if untested methods get called",
    "Test factories give complete objects with defaults + overrides",
    "MSW intercepts HTTP at network level — real fetch path tested",
    "vi.mock for unit isolation; MSW for integration/API contracts",
    "Mock external boundaries, not internal logic",
  ],

  sources: [
    { label: "Vitest: Mocking functions (vi.mocked)", url: "https://vitest.dev/api/vi.html#vi-mocked" },
    { label: "Vitest: Mocking modules (vi.mock)", url: "https://vitest.dev/api/vi.html#vi-mock" },
    { label: "MSW documentation", url: "https://mswjs.io/docs/" },
    { label: "TypeScript docs: Utility Types (Partial)", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html" },
  ],
};
