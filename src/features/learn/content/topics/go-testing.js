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
  topicId: "go-testing",
  title: "Testing in Go: table-driven tests, benchmarks, fuzzing",
  mystery:
    "One Go test function covers 40 cases in 15 lines — no framework, no mocks library, just a slice of structs and a for loop. And go test -fuzz found a crash your unit tests missed in 30 seconds. How does the testing package do so much with so little?",
  minutes: 30,
  lang: "go",
  requires: ["go-stdlib-design","go-errors"],

  shortAnswer:
    "Go's testing package is deliberately minimal: Test functions, t.Error/t.Fatal for assertions, table-driven tests for coverage, testing.B for benchmarks, testing.F for fuzzing, httptest for HTTP, and testdata/ for fixtures. testify adds nicer assertions but the stdlib covers most needs.",

  ideas: [
    { id: "test-funcs", text: "TestXxx(t *testing.T) functions run via go test; _test.go files, same package or _test package" },
    { id: "table-driven", text: "Table-driven tests iterate a slice of cases — one function covers dozens of scenarios" },
    { id: "benchmarks", text: "BenchmarkXxx(b *testing.B) measures ns/op — use b.N loop, -bench flag, avoid timing inside" },
    { id: "fuzzing", text: "FuzzXxx(f *testing.F) feeds random/corpus inputs — finds panics and edge cases automatically" },
    { id: "httptest", text: "httptest.NewRecorder + httptest.NewRequest test HTTP handlers without a real server" },
    { id: "synctest", text: "testing/synctest (Go 1.24+) tests time and goroutine interactions deterministically" },
  ],

  misconceptions: [
    {
      id: "need-assert",
      belief: "You need testify/assert for readable tests",
      correction: "Go's t.Errorf with clear messages works fine — testify adds sugar but isn't required. Many stdlib-only codebases exist.",
    },
    {
      id: "t-fatal-everywhere",
      belief: "Always use t.Fatal on any failure",
      correction: "t.Fatal stops the test immediately — use t.Error for non-fatal failures so all assertions run, t.Fatal only when continuing is meaningless.",
    },
    {
      id: "bench-wrong",
      belief: "Put timing inside benchmark functions",
      correction: "testing.B handles timing — you just loop b.N times. Manual timing inside measures the wrong thing.",
    },
    {
      id: "fuzz-slow",
      belief: "Fuzzing is only for security researchers",
      correction: "Fuzzing finds edge cases in any parser/decoder — go test -fuzz runs it locally in seconds. Any function taking bytes/strings benefits.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "Test functions and table-driven tests",
      simpler:
        "A test function is a checklist item — go test runs every TestXxx it finds. Table-driven tests are a checklist with 40 items instead of writing 40 separate checklists.",
      blocks: [
        text(
          "test-1",
          `**Basics**: files ending \`_test.go\`, functions \`TestXxx(t *testing.T)\`. Run with \`go test ./...\`. Assertions via \`t.Error\` (non-fatal, continues), \`t.Fatal\` (fatal, stops test), \`t.Helper\` (marks helper for correct line numbers).

**Table-driven**: the idiomatic Go pattern — a slice of test cases iterated in one function:

\`\`\`go
func TestAdd(t *testing.T) {
    tests := []struct {
        name string
        a, b, want int
    }{
        {"positive", 2, 3, 5},
        {"negative", -1, -2, -3},
        {"zero", 0, 0, 0},
    }
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            if got := Add(tt.a, tt.b); got != tt.want {
                t.Errorf("Add(%d,%d)=%d, want %d", tt.a, tt.b, got, tt.want)
            }
        })
    }
}
\`\`\`

**Tests as documentation**: well-named table cases document expected behavior — \`{"empty input returns error"}\` teaches the contract.

**t.Run subtests**: each case runs as a named subtest — \`go test -run TestAdd/positive\` runs just that case, failures show which subtest failed.`,
        ),
        code(
          "test-code",
          "go",
          `package main

import "testing"

func TestParse(t *testing.T) {
    tests := []struct {
        name    string
        input   string
        want    int
        wantErr bool
    }{
        {"valid", "42", 42, false},
        {"negative", "-7", -7, false},
        {"empty", "", 0, true},
        {"letters", "abc", 0, true},
    }
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            got, err := Parse(tt.input)
            if (err != nil) != tt.wantErr {
                t.Fatalf("Parse(%q) err=%v, wantErr=%v", tt.input, err, tt.wantErr)
            }
            if got != tt.want {
                t.Errorf("Parse(%q)=%d, want %d", tt.input, got, tt.want)
            }
        })
    }
}`,
          "One TestParse covers 4 cases via t.Run subtests",
        ),
        question(
          "table-q",
          "table-driven",
          "Why are table-driven tests the Go idiom?",
          {
            coverage: "One function covers many cases — less boilerplate, consistent structure, easy to extend",
            speed: "They're faster",
            required: "Go requires them",
          },
          "coverage",
          "A slice of cases + loop covers dozens of scenarios in ~15 lines. Adding a case is one struct literal — no new function needed.",
        ),
        question(
          "fatal-q",
          "test-funcs",
          "When should you use t.Fatal vs t.Error?",
          {
            continue: "t.Error for non-fatal (test can continue); t.Fatal only when continuing is meaningless",
            always: "Always t.Fatal",
            never: "Never t.Fatal",
          },
          "continue",
          "t.Error logs and continues — use for most assertions. t.Fatal stops immediately — use only when subsequent code would panic or be meaningless.",
        ),
      ],
    },
    {
      id: "advanced",
      title: "Benchmarks, fuzzing, and httptest",
      simpler:
        "Benchmarks are stopwatches for code — they tell you if your 'optimization' actually helped. Fuzzing is a robot that throws random inputs at your code looking for crashes. httptest tests HTTP without a real server.",
      blocks: [
        text(
          "adv-1",
          `**Benchmarks**: \`BenchmarkXxx(b *testing.B)\` — loop \`b.N\` times, testing.B handles timing:

\`\`\`go
func BenchmarkParse(b *testing.B) {
    for i := 0; i < b.N; i++ {
        Parse("42")
    }
}
\`\`\`

Run: \`go test -bench=. -benchmem\` — reports ns/op and allocations. Compare before/after changes, not against absolute numbers.

**Fuzzing**: \`FuzzXxx(f *testing.F)\` — seed corpus + random mutations:

\`\`\`go
func FuzzParse(f *testing.F) {
    f.Add("42")  // seed
    f.Fuzz(func(t *testing.T, s string) {
        Parse(s) // must not panic
    })
}
\`\`\`

Run: \`go test -fuzz=FuzzParse -fuzztime=30s\` — finds crashes, saves failing inputs to testdata/fuzz/.

**httptest**: test HTTP handlers without network:

\`\`\`go
req := httptest.NewRequest("GET", "/users/1", nil)
w := httptest.NewRecorder()
handler.ServeHTTP(w, req)
// check w.Code, w.Body
\`\`\`

**testdata/**: fixtures live here — \`os.ReadFile("testdata/input.json")\`. Go tooling ignores it for builds.

**testing/synctest** (Go 1.24+): deterministic testing of time/goroutines — \`synctest.Test\` runs in a bubble where time only advances when all goroutines block.`,
        ),
        code(
          "adv-code",
          "go",
          `package main

import (
    "net/http"
    "net/http/httptest"
    "testing"
)

func BenchmarkAdd(b *testing.B) {
    for i := 0; i < b.N; i++ {
        Add(1, 2)
    }
}

func FuzzParse(f *testing.F) {
    f.Add("123")
    f.Fuzz(func(t *testing.T, s string) {
        if _, err := Parse(s); err != nil {
            t.Skip() // expected errors OK
        }
    })
}

func TestHandler(t *testing.T) {
    req := httptest.NewRequest(http.MethodGet, "/hello", nil)
    w := httptest.NewRecorder()
    HelloHandler(w, req)
    if w.Code != 200 {
        t.Errorf("status=%d, want 200", w.Code)
    }
}`,
          "Benchmark, Fuzz, and httptest cover the advanced testing toolkit",
        ),
        question(
          "bench-q",
          "benchmarks",
          "What does b.N represent in a benchmark?",
          {
            iters: "Iteration count — testing.B adjusts it to get stable timing",
            fixed: "Fixed at 1000",
            time: "Milliseconds to run",
          },
          "iters",
          "b.N is the iteration count — the framework runs enough iterations for stable measurement. You loop b.N times; it handles the timing.",
        ),
        question(
          "fuzz-q",
          "fuzzing",
          "What does go test -fuzz actually do?",
          {
            mutate: "Generates mutated inputs from seed corpus — finds inputs that crash or panic",
            random: "Runs random tests",
            slow: "Runs tests slowly",
          },
          "mutate",
          "Fuzzing mutates seed inputs and watches for panics/crashes — it finds edge cases humans miss. Failing inputs save to testdata/fuzz/.",
        ),
        question(
          "httptest-q",
          "httptest",
          "httptest.NewRecorder() gives you…",
          {
            fake: "A fake ResponseWriter — captures status, headers, body without a real server",
            real: "A real HTTP server",
            mock: "A mock database",
          },
          "fake",
          "httptest.ResponseRecorder implements http.ResponseWriter — your handler writes to it, you inspect Code/Body/Headers. No network needed.",
        ),
        question(
          "synctest-q",
          "synctest",
          "testing/synctest solves what problem?",
          {
            time: "Testing time-dependent code deterministically — time only advances when goroutines block",
            speed: "Making tests faster",
            race: "Finding races",
          },
          "time",
          "synctest.Test runs in a bubble where the fake clock advances only when all goroutines are blocked — deterministic testing of timers, tickers, and goroutine coordination.",
        ),
        realCase(
          "fuzz-found-bug",
          "The parser that crashed on emoji",
          "A config parser handled ASCII fine in tests but crashed in production on a file containing an emoji in a comment.",
          "The service panicked on startup for one customer — took hours to reproduce.",
          "Unit tests covered ASCII cases; nobody tested multi-byte UTF-8 input.",
          "Added a fuzz test — go test -fuzz found the crash in 12 seconds and saved the failing input as a regression test.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Table-driven tests for any function with multiple input cases",
      "t.Run subtests for organizing related cases",
      "Benchmarks when optimizing hot paths",
      "Fuzzing for parsers, decoders, and anything taking untrusted input",
      "httptest for HTTP handler tests without network",
    ],
    avoid: [
      "t.Fatal for every assertion — stops the test, hides later failures",
      "Manual timing inside benchmarks — testing.B handles it",
      "testify for simple assertions — stdlib is sufficient",
    ],
  },

  explain: {
    prompt: "Explain table-driven tests and why they're the Go idiom.",
    modelAnswer:
      "Table-driven tests put all test cases in a slice of structs and iterate with a for loop. Each case is a struct literal — adding coverage is one line. t.Run creates named subtests so you can run individual cases and see exactly which failed. It's less boilerplate than separate test functions, consistent structure, and the test cases themselves document expected behavior.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-test",
      "test-funcs",
      "Go test functions must be named…",
      {
        testxxx: "TestXxx(t *testing.T) in _test.go files",
        any: "Any function",
        check: "CheckXxx",
      },
      "testxxx",
      "TestXxx with *testing.T parameter in _test.go files — go test discovers and runs them.",
    ),
    reviewQuestion(
      "rq-table",
      "table-driven",
      "Table-driven tests work by…",
      {
        slice: "Iterating a slice of test case structs in one function",
        framework: "Using a testing framework",
        generate: "Generating tests",
      },
      "slice",
      "A slice of structs + for loop + t.Run subtests — one function covers dozens of cases.",
    ),
    reviewQuestion(
      "rq-fatal",
      "test-funcs",
      "t.Fatal vs t.Error…",
      {
        fatalstops: "t.Fatal stops the test; t.Error logs and continues",
        same: "They're identical",
        fatalbetter: "t.Fatal is always better",
      },
      "fatalstops",
      "Fatal aborts immediately — use only when continuing is meaningless. Error continues so all assertions run.",
    ),
    reviewQuestion(
      "rq-bench",
      "benchmarks",
      "In a benchmark, you should…",
      {
        loopbn: "Loop b.N times — testing.B handles timing",
        timeit: "Time it yourself",
        fixed: "Run fixed iterations",
      },
      "loopbn",
      "b.N is the iteration count the framework adjusts for stable timing — just loop it, don't time manually.",
    ),
    reviewQuestion(
      "rq-fuzz",
      "fuzzing",
      "Fuzzing finds…",
      {
        edgecases: "Edge cases and crashes from mutated inputs — saves failures to testdata/",
        slow: "Slow code",
        memory: "Memory leaks",
      },
      "edgecases",
      "Fuzzing mutates seed inputs looking for panics — finds bugs unit tests miss, saves failing inputs as regression tests.",
    ),
    reviewQuestion(
      "rq-httptest",
      "httptest",
      "httptest.NewRecorder provides…",
      {
        fakewriter: "A fake ResponseWriter capturing status/body without a real server",
        server: "A real server",
        db: "A mock database",
      },
      "fakewriter",
      "ResponseRecorder implements http.ResponseWriter — test handlers without network.",
    ),
  ],

  summary: [
    "TestXxx(t *testing.T) in _test.go files; go test ./... runs them.",
    "Table-driven tests: slice of cases + for loop + t.Run — the Go idiom.",
    "t.Error continues, t.Fatal stops — use Fatal only when continuing is meaningless.",
    "BenchmarkXxx(b *testing.B) loops b.N times — testing.B handles timing.",
    "FuzzXxx(f *testing.F) mutates inputs to find crashes — saves to testdata/fuzz/.",
    "httptest.NewRecorder tests HTTP handlers without a real server.",
    "testdata/ holds fixtures; testing/synctest (Go 1.24+) tests time deterministically.",
    "Tests as documentation — well-named cases teach the contract.",
  ],

  sources: [
    { label: "go.dev — Testing package", url: "https://pkg.go.dev/testing" },
    { label: "go.dev — Test-driven development in Go", url: "https://go.dev/doc/tutorial/add-a-test" },
    { label: "go.dev — Fuzzing", url: "https://go.dev/doc/security/fuzz/" },
    { label: "go.dev — Benchmark functions", url: "https://go.dev/doc/tutorial/benchmark-function" },
    { label: "pkg.go.dev — net/http/httptest", url: "https://pkg.go.dev/net/http/httptest" },
    { label: "go.dev — testing/synctest (Go 1.24)", url: "https://go.dev/doc/go1.24#testing-synctest" },
    { label: "pkg.go.dev — testify/assert", url: "https://pkg.go.dev/github.com/stretchr/testify/assert" },
  ],
};
