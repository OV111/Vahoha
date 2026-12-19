import { text, question, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "go-httptest",
  title: "httptest and testing/synctest",
  mystery:
    "You can test an HTTP handler without starting a server, without ports, without network — httptest.NewRecorder captures everything. And testing/synctest (Go 1.24) makes time-dependent tests deterministic — a 5-second timeout test runs in milliseconds. How?",
  minutes: 15,
  lang: "go",
  requires: ["go-testing", "go-net-http"],

  shortAnswer:
    "httptest.NewRecorder + httptest.NewRequest test HTTP handlers without a real server — captures status, headers, body. testing/synctest (Go 1.24+) runs tests in a bubble where time only advances when all goroutines block — deterministic testing of timers and concurrency.",

  ideas: [
    { id: "httptest", text: "httptest.NewRecorder captures ResponseWriter; NewRequest creates *Request — no real server" },
    { id: "httptest-server", text: "httptest.NewServer starts real HTTP server on random port — for client testing" },
    { id: "synctest", text: "testing/synctest (Go 1.24+): fake clock advances only when all goroutines block — deterministic" },
    { id: "synctest-use", text: "synctest.Test runs goroutines in isolated bubble — time.Sleep, tickers work instantly" },
    { id: "test-server", text: "httptest.Server gives real URL — test actual HTTP client behavior" },
    { id: "no-network", text: "httptest avoids network — faster, no port conflicts, CI-friendly" },
  ],

  misconceptions: [
    {
      id: "real-server",
      belief: "You need a real server to test HTTP handlers",
      correction: "httptest.NewRecorder tests handlers directly — no server, no ports, no network. Faster and more reliable.",
    },
    {
      id: "synctest-fast",
      belief: "synctest makes tests faster by skipping waits",
      correction: "synctest uses a fake clock — time advances instantly when goroutines block. Tests are deterministic AND fast.",
    },
    {
      id: "httptest-only",
      belief: "httptest only works for handlers",
      correction: "httptest.NewServer starts a REAL server — use for testing HTTP clients against real endpoints.",
    },
    {
      id: "synctest-prod",
      belief: "synctest is for production code",
      correction: "synctest is test-only — it replaces the clock in test binaries. Production uses real time.",
    },
  ],

  sections: [
    {
      id: "httptest",
      title: "httptest: testing HTTP without a server",
      simpler:
        "httptest.NewRecorder is a fake response tray — your handler writes to it like a real response, but you inspect it afterward. No server, no ports, no network.",
      blocks: [
        text(
          "http-1",
          `**httptest.NewRecorder()**: fake ResponseWriter — captures status, headers, body:

\`\`\`go
req := httptest.NewRequest("GET", "/users/1", nil)
w := httptest.NewRecorder()
handler.ServeHTTP(w, req)

// Inspect results
w.Code      // status code
w.Body.String() // response body
w.Header()  // response headers
w.Result()  // *http.Response
\`\`\`

**httptest.NewRequest**: creates *http.Request — method, URL, body, headers.

**No real server**: handler runs in-process — faster, no port conflicts, works in CI.

**httptest.NewServer**: starts REAL HTTP server on random port — for testing clients:

\`\`\`go
server := httptest.NewServer(http.HandlerFunc(handler))
defer server.Close()
client := server.Client()
resp, _ := client.Get(server.URL + "/path")
\`\`\`

Use NewRecorder for handler tests; NewServer for client/integration tests.`,
        ),
        code(
          "http-code",
          "go",
          `package main

import (
    "net/http"
    "net/http/httptest"
    "testing"
)

func TestGetUser(t *testing.T) {
    // Arrange
    req := httptest.NewRequest(http.MethodGet, "/users/123", nil)
    w := httptest.NewRecorder()

    // Act
    GetUserHandler(w, req)

    // Assert
    if w.Code != 200 {
        t.Errorf("status=%d, want 200", w.Code)
    }
    if !strings.Contains(w.Body.String(), "123") {
        t.Error("body missing user id")
    }
}`,
          "httptest.NewRecorder captures handler output — no server needed",
        ),
        question(
          "recorder-q",
          "httptest",
          "httptest.NewRecorder() provides…",
          {
            fakewriter: "A fake ResponseWriter — captures status, headers, body",
            server: "A real server",
            db: "A mock database",
          },
          "fakewriter",
          "ResponseRecorder implements http.ResponseWriter — handler writes to it, you inspect Code/Body/Headers. No network.",
        ),
        question(
          "server-q",
          "test-server",
          "httptest.NewServer is used for…",
          {
            client: "Testing HTTP clients — real server on random port",
            handler: "Handler unit tests",
            mock: "Mocking",
          },
          "client",
          "NewServer starts a real HTTP server — use for testing clients against real endpoints. NewRecorder for handler unit tests.",
        ),
      ],
    },
    {
      id: "synctest",
      title: "testing/synctest: deterministic time",
      simpler:
        "synctest is a time machine for tests — the clock only moves when ALL goroutines are blocked waiting. A 5-second timeout test completes in microseconds, deterministically.",
      blocks: [
        text(
          "sync-1",
          `**testing/synctest** (Go 1.24+): runs tests in a bubble where time is fake.

\`\`\`go
func TestTimeout(t *testing.T) {
    synctest.Test(t, func(t *testing.T) {
        // Inside bubble — time only advances when goroutines block
        ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
        defer cancel()

        // This blocks until timeout — but fake clock makes it instant
        select {
        case <-ctx.Done():
            t.Log("timeout fired")
        case <-time.After(10 * time.Second):
            t.Error("wrong timeout")
        }
    })
}
\`\`\`

**How it works**: the bubble intercepts all goroutines — when every goroutine is blocked (channel, timer, sleep), the fake clock advances to the next event. Timeouts fire "instantly" in real time.

**Deterministic**: no flakiness from timing — goroutine scheduling is controlled.

**Use for**: testing timeouts, tickers, retries, rate limiters, any time-dependent logic.

**Limitations**: test-only (not production), all goroutines in bubble must cooperate, can't test real I/O timing.`,
        ),
        code(
          "sync-code",
          "go",
          `package main

import (
    "context"
    "testing"
    "testing/synctest"
    "time"
)

func TestRetry(t *testing.T) {
    synctest.Test(t, func(t *testing.T) {
        ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
        defer cancel()

        // Retry with backoff — fake clock makes waits instant
        for attempt := 0; attempt < 3; attempt++ {
            select {
            case <-ctx.Done():
                t.Fatal("timed out")
            case <-time.After(time.Duration(attempt) * time.Second):
                // "waited" — but instantly in fake time
            }
        }
        t.Log("retries completed")
    })
}`,
          "synctest.Test bubble — fake clock advances when goroutines block",
        ),
        question(
          "synctest-q",
          "synctest",
          "testing/synctest makes time tests…",
          {
            deterministic: "Deterministic — fake clock advances when all goroutines block",
            faster: "Just faster",
            skip: "Skips time",
          },
          "deterministic",
          "synctest uses fake clock — advances only when all goroutines block. Timeouts fire instantly in real time, deterministically.",
        ),
        question(
          "bubble-q",
          "synctest-use",
          "In synctest.Test, when does fake time advance?",
          {
            block: "When ALL goroutines in the bubble are blocked — channel, timer, sleep",
            always: "Constantly",
            never: "Never",
          },
          "block",
          "The bubble detects when every goroutine is waiting — then advances clock to next event. Deterministic scheduling.",
        ),
        realCase(
          "flaky-timeout",
          "The flaky test that passed at 3am",
          "A timeout test failed intermittently in CI — passed locally, failed under load.",
          "CI failures blocked deploys; team spent hours 'fixing' timing.",
          "Test relied on real time — goroutine scheduling varied under CI load.",
          "Wrapped in synctest.Test — fake clock makes timing deterministic regardless of system load.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "HTTP handler unit tests — httptest.NewRecorder, no server",
      "HTTP client tests — httptest.NewServer for real endpoints",
      "Time-dependent tests — synctest.Test for timeouts, tickers, retries",
      "CI environments — httptest avoids port conflicts",
    ],
    avoid: [
      "Real servers for handler tests — httptest.NewRecorder is faster",
      "Real time waits in tests — synctest for determinism",
      "synctest for production code — test-only",
      "Ignoring goroutines outside bubble — they may interfere",
    ],
  },

  explain: {
    prompt: "Explain how testing/synctest makes time-dependent tests deterministic.",
    modelAnswer:
      "synctest.Test runs code in a bubble with a fake clock. All goroutines in the bubble are tracked — when every goroutine is blocked (channel receive, timer, sleep), the fake clock advances to the next scheduled event. A 5-second timeout fires 'instantly' in real time because no real waiting occurs. This makes timing deterministic — no flakiness from system load or scheduling variations.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-httptest",
      "httptest",
      "httptest.NewRecorder provides…",
      {
        fakewriter: "Fake ResponseWriter — captures status/headers/body, no server",
        server: "Real server",
        db: "Mock DB",
      },
      "fakewriter",
      "ResponseRecorder implements http.ResponseWriter — test handlers in-process, no network.",
    ),
    reviewQuestion(
      "rq-server",
      "test-server",
      "httptest.NewServer is for…",
      {
        client: "Testing HTTP clients — real server on random port",
        handler: "Handler unit tests",
        mock: "Mocking",
      },
      "client",
      "NewServer starts real HTTP server — use for client tests. NewRecorder for handler unit tests.",
    ),
    reviewQuestion(
      "rq-synctest",
      "synctest",
      "testing/synctest provides…",
      {
        faketime: "Fake clock — advances when all goroutines block, deterministic",
        faster: "Just faster tests",
        skip: "Skip time",
      },
      "faketime",
      "Fake clock advances only when all goroutines blocked — timeouts fire instantly, deterministically.",
    ),
    reviewQuestion(
      "rq-bubble",
      "synctest-use",
      "synctest bubble advances time when…",
      {
        allblock: "All goroutines in bubble are blocked",
        always: "Constantly",
        never: "Never",
      },
      "allblock",
      "The bubble detects universal blocking — then advances clock to next event. Deterministic scheduling.",
    ),
    reviewQuestion(
      "rq-version",
      "synctest",
      "testing/synctest was added in…",
      {
        go124: "Go 1.24",
        go122: "Go 1.22",
        go120: "Go 1.20",
      },
      "go124",
      "testing/synctest is Go 1.24+ — experimental, check release notes for stability.",
    ),
    reviewQuestion(
      "rq-nonet",
      "no-network",
      "httptest avoids network by…",
      {
        inprocess: "Running handlers in-process — no ports, faster, CI-friendly",
        mock: "Mocking network",
        local: "Localhost only",
      },
      "inprocess",
      "NewRecorder runs handler directly — no server, no ports, no network. Faster and more reliable.",
    ),
  ],

  summary: [
    "httptest.NewRecorder: fake ResponseWriter — test handlers without server.",
    "httptest.NewRequest: creates *http.Request for handler tests.",
    "httptest.NewServer: real server on random port — for client tests.",
    "testing/synctest (Go 1.24+): fake clock — deterministic time tests.",
    "synctest.Test bubble: time advances when all goroutines block.",
    "synctest for timeouts, tickers, retries — no flaky timing.",
    "httptest avoids network — faster, no port conflicts, CI-friendly.",
  ],

  sources: [
    { label: "pkg.go.dev — net/http/httptest", url: "https://pkg.go.dev/net/http/httptest" },
    { label: "go.dev — Go 1.24 testing/synctest", url: "https://go.dev/doc/go1.24#testing-synctest" },
    { label: "pkg.go.dev — testing/synctest", url: "https://pkg.go.dev/testing/synctest" },
    { label: "go.dev — Test-driven development", url: "https://go.dev/doc/tutorial/add-a-test" },
  ],
};
