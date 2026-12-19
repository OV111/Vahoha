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
  topicId: "go-bench-fuzz",
  title: "Benchmarks, profiling, and fuzzing",
  mystery:
    "Your 'optimized' function is actually 3x slower — benchmarks caught it. And go test -fuzz found a crash your unit tests missed in 30 seconds by throwing random inputs at your parser. How do these testing superpowers work?",
  minutes: 20,
  lang: "go",
  requires: ["go-testing", "go-httptest"],

  shortAnswer:
    "BenchmarkXxx(b *testing.B) measures ns/op and allocations — testing.B handles timing. pprof profiles CPU/memory to find hot spots. FuzzXxx(f *testing.F) mutates inputs to find crashes — saves failures to testdata/fuzz/ for regression tests.",

  ideas: [
    { id: "benchmarks", text: "BenchmarkXxx(b *testing.B) — loop b.N times, testing.B handles timing, reports ns/op + allocs" },
    { id: "pprof", text: "pprof profiles CPU/heap/goroutines — go tool pprof for analysis" },
    { id: "fuzzing", text: "FuzzXxx(f *testing.F) — mutates seed inputs, finds crashes, saves to testdata/fuzz/" },
    { id: "bench-flags", text: "go test -bench=. -benchmem -cpuprofile -memprofile for benchmarking" },
    { id: "fuzz-corpus", text: "Fuzz corpus in testdata/fuzz/ — seed inputs + crash reproducers" },
    { id: "bench-compare", text: "Compare benchmarks before/after changes — not against absolute numbers" },
  ],

  misconceptions: [
    {
      id: "bench-time",
      belief: "Put timing inside benchmark functions",
      correction: "testing.B handles timing — you just loop b.N times. Manual timing measures the wrong thing.",
    },
    {
      id: "fuzz-security",
      belief: "Fuzzing is only for security researchers",
      correction: "Fuzzing finds edge cases in any parser/decoder — go test -fuzz runs locally in seconds.",
    },
    {
      id: "bench-once",
      belief: "Run benchmarks once for accurate results",
      correction: "Run multiple times — benchmarks vary. Use -count=N or compare medians.",
    },
    {
      id: "pprof-everywhere",
      belief: "pprof should run constantly in production",
      correction: "pprof adds overhead — enable on demand via endpoint or debug flags.",
    },
  ],

  sections: [
    {
      id: "benchmarks",
      title: "Benchmarks: measuring performance",
      simpler:
        "A benchmark is a stopwatch for code — it runs your function thousands of times and reports nanoseconds per operation plus memory allocations. You compare before/after, not against absolute numbers.",
      blocks: [
        text(
          "bench-1",
          `**BenchmarkXxx(b *testing.B)**: measures ns/op and allocations:

\`\`\`go
func BenchmarkParse(b *testing.B) {
    for i := 0; i < b.N; i++ {
        Parse("42") // b.N iterations — testing.B handles timing
    }
}
\`\`\`

Run: \`go test -bench=. -benchmem\`

Output:
\`\`\`
BenchmarkParse-8    1000000    1234 ns/op    2 allocs/op
\`\`\`

- ns/op — nanoseconds per operation
- allocs/op — memory allocations per op (with -benchmem)
- -8 — GOMAXPROCS (parallelism)

**b.N**: iteration count — testing.B adjusts for stable timing. You loop b.N times; it handles the rest.

**Compare, don't trust**: run before/after changes, compare medians — absolute numbers vary by machine/load.

**Avoid in benchmarks**: I/O, sleep, randomness — measure pure computation.`,
        ),
        code(
          "bench-code",
          "go",
          `package main

import "testing"

func BenchmarkAdd(b *testing.B) {
    for i := 0; i < b.N; i++ {
        Add(1, 2)
    }
}

func BenchmarkStringConcat(b *testing.B) {
    s := "hello"
    for i := 0; i < b.N; i++ {
        _ = s + " world" // allocates each time
    }
}

func BenchmarkStringBuilder(b *testing.B) {
    for i := 0; i < b.N; i++ {
        var sb strings.Builder
        sb.WriteString("hello")
        sb.WriteString(" world")
        _ = sb.String()
    }
}`,
          "BenchmarkXxx loops b.N times — reports ns/op and allocs/op",
        ),
        question(
          "bench-q",
          "benchmarks",
          "What does b.N represent in a benchmark?",
          {
            iters: "Iteration count — testing.B adjusts for stable timing",
            fixed: "Fixed at 1000",
            time: "Milliseconds",
          },
          "iters",
          "b.N is iterations — the framework runs enough for stable measurement. You loop b.N times; it handles timing.",
        ),
        question(
          "compare-q",
          "bench-compare",
          "How should you use benchmark results?",
          {
            compare: "Compare before/after changes — medians, not absolute numbers",
            absolute: "Trust absolute ns/op",
            once: "Run once",
          },
          "compare",
          "Benchmarks vary by machine/load — compare relative changes (before vs after) using medians, not absolute values.",
        ),
      ],
    },
    {
      id: "pprof-fuzz",
      title: "pprof profiling and fuzzing",
      simpler:
        "pprof is a fitness tracker — shows where CPU time and memory actually go. Fuzzing is a robot throwing random inputs at your code looking for crashes — it found bugs your tests missed.",
      blocks: [
        text(
          "pf-1",
          `**pprof** profiles CPU, memory, heap, goroutines:

\`\`\`bash
# From tests
go test -cpuprofile=cpu.out -memprofile=mem.out .

# Analyze
go tool pprof cpu.out
> top          # top functions by CPU
> list Func    # source-level breakdown
> web          # flame graph
\`\`\`

**Profiles**: cpu (where time goes), heap (live allocations), goroutine (all stacks), block/mutex (contention).

**In production**: \`import _ "net/http/pprof"\` exposes /debug/pprof/ — enable on demand, not always-on.

**Fuzzing**:

\`\`\`go
func FuzzParse(f *testing.F) {
    f.Add("42")  // seed corpus
    f.Fuzz(func(t *testing.T, s string) {
        Parse(s) // must not panic
    })
}
\`\`\`

Run: \`go test -fuzz=FuzzParse -fuzztime=30s\` — mutates inputs, finds crashes. Failing inputs save to testdata/fuzz/ as regression tests.

**Fuzzing finds**: panics, index-out-of-range, unexpected errors — edge cases humans miss. Any function taking bytes/strings benefits.`,
        ),
        code(
          "pf-code",
          "go",
          `package main

import (
    "net/http"
    _ "net/http/pprof"
    "testing"
)

func FuzzParse(f *testing.F) {
    f.Add("123")
    f.Add("-45.6")
    f.Fuzz(func(t *testing.T, s string) {
        if _, err := Parse(s); err != nil {
            t.Skip() // expected errors OK
        }
    })
}

func TestHandler(t *testing.T) {
    req := httptest.NewRequest(http.MethodGet, "/", nil)
    w := httptest.NewRecorder()
    Handler(w, req)
}`,
          "pprof profiles performance; fuzzing finds crashes from mutated inputs",
        ),
        question(
          "pprof-q",
          "pprof",
          "pprof's heap profile shows…",
          {
            alloc: "Live heap allocations by call site — what's using memory",
            cpu: "CPU usage",
            goroutines: "Goroutine count",
          },
          "alloc",
          "Heap profile shows current allocations with call sites — find memory consumers. CPU profile shows time distribution.",
        ),
        question(
          "fuzz-q",
          "fuzzing",
          "go test -fuzz does what?",
          {
            mutate: "Mutates seed inputs looking for crashes/panics — saves failures",
            random: "Random tests",
            slow: "Slow tests",
          },
          "mutate",
          "Fuzzing mutates seed corpus inputs — finds edge cases causing panics. Failing inputs save to testdata/fuzz/ for regression.",
        ),
        realCase(
          "fuzz-bug",
          "The parser that crashed on emoji",
          "A config parser handled ASCII in tests but crashed in production on emoji in comments.",
          "Service panicked on startup for one customer — took hours to reproduce.",
          "Unit tests covered ASCII; nobody tested multi-byte UTF-8.",
          "Added fuzz test — go test -fuzz found crash in 12s, saved failing input as regression test.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Optimizing hot paths — benchmarks before/after",
      "Finding memory/CPU issues — pprof profiles",
      "Testing parsers/decoders — fuzzing for edge cases",
      "Regression prevention — fuzz corpus in testdata/",
    ],
    avoid: [
      "Manual timing in benchmarks — testing.B handles it",
      "I/O/sleep in benchmarks — measure pure computation",
      "Trusting single benchmark runs — compare medians",
      "pprof always-on — enable on demand",
    ],
  },

  explain: {
    prompt: "Explain how Go fuzzing finds bugs that unit tests miss.",
    modelAnswer:
      "Fuzzing mutates seed inputs and watches for crashes — it explores edge cases humans don't think of (empty strings, huge inputs, weird UTF-8, boundary values). go test -fuzz runs it locally with coverage guidance. When it finds a crash, the failing input saves to testdata/fuzz/ as a permanent regression test. It's particularly effective for parsers, decoders, and anything taking untrusted input.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-bench",
      "benchmarks",
      "BenchmarkXxx(b *testing.B) works by…",
      {
        loopbn: "Looping b.N times — testing.B handles timing, reports ns/op",
        manual: "Manual timing",
        fixed: "Fixed iterations",
      },
      "loopbn",
      "b.N is iteration count — framework adjusts for stable timing. Reports ns/op and allocs/op.",
    ),
    reviewQuestion(
      "rq-pprof",
      "pprof",
      "pprof profiles include…",
      {
        cpuheap: "CPU, heap, goroutine, block, mutex — multiple types",
        cpu: "CPU only",
        memory: "Memory only",
      },
      "cpuheap",
      "pprof offers CPU, heap, goroutine stacks, block/mutex contention — /debug/pprof/ exposes all.",
    ),
    reviewQuestion(
      "rq-fuzz",
      "fuzzing",
      "Fuzzing finds…",
      {
        edgecases: "Edge cases and crashes from mutated inputs — saves to testdata/",
        slow: "Slow code",
        memory: "Memory leaks",
      },
      "edgecases",
      "Fuzzing mutates inputs looking for panics — finds bugs unit tests miss, saves failures as regression tests.",
    ),
    reviewQuestion(
      "rq-corpus",
      "fuzz-corpus",
      "Fuzz corpus is stored in…",
      {
        testdata: "testdata/fuzz/ — seed inputs + crash reproducers",
        tmp: "Temp directory",
        memory: "Memory only",
      },
      "testdata",
      "Fuzz corpus lives in testdata/fuzz/ — persistent seed inputs and crash reproducers for regression testing.",
    ),
    reviewQuestion(
      "rq-compare",
      "bench-compare",
      "Benchmark results should be…",
      {
        compared: "Compared before/after changes — medians, not absolute",
        absolute: "Absolute ns/op",
        once: "Single run",
      },
      "compared",
      "Benchmarks vary — compare relative changes using medians, not absolute numbers.",
    ),
    reviewQuestion(
      "rq-flags",
      "bench-flags",
      "go test -benchmem reports…",
      {
        allocs: "Memory allocations per operation",
        cpu: "CPU usage",
        time: "Wall time",
      },
      "allocs",
      "-benchmem adds allocs/op column — shows memory allocations per benchmark iteration.",
    ),
  ],

  summary: [
    "BenchmarkXxx(b *testing.B) loops b.N times — reports ns/op, allocs/op.",
    "go test -bench=. -benchmem -cpuprofile -memprofile for benchmarking.",
    "Compare benchmarks before/after — medians, not absolute numbers.",
    "Avoid I/O, sleep, randomness in benchmarks — measure pure computation.",
    "pprof profiles CPU/heap/goroutines — go tool pprof for analysis.",
    "pprof in production via net/http/pprof — enable on demand.",
    "FuzzXxx(f *testing.F) mutates inputs — finds crashes, saves to testdata/fuzz/.",
    "go test -fuzz=Fuzz -fuzztime=30s — local fuzzing for parsers/decoders.",
  ],

  sources: [
    { label: "go.dev — Benchmark functions", url: "https://go.dev/doc/tutorial/benchmark-function" },
    { label: "go.dev — Profiling Go programs", url: "https://go.dev/doc/diagnosing" },
    { label: "pkg.go.dev — testing package (Benchmark, Fuzz)", url: "https://pkg.go.dev/testing" },
    { label: "go.dev — Fuzzing", url: "https://go.dev/doc/security/fuzz/" },
    { label: "pkg.go.dev — net/http/pprof", url: "https://pkg.go.dev/net/http/pprof" },
  ],
};
