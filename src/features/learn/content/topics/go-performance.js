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
  topicId: "go-performance",
  title: "Performance: pprof, escape analysis, and tracing",
  mystery:
    "Your 'optimized' endpoint allocates 2GB/hour — pprof shows exactly which line. And go tool trace reveals your goroutines spend 80% of time blocked on a mutex, not computing. How do you find performance problems before users do?",
  minutes: 15,
  lang: "go",
  requires: ["go-bench-fuzz", "go-sync-basics"],

  shortAnswer:
    "pprof profiles CPU, heap, goroutine, block, mutex — go tool pprof for analysis. Escape analysis (-gcflags='-m') shows which variables allocate on heap. go tool trace shows execution timeline — goroutine scheduling, GC, blocking.",

  ideas: [
    { id: "pprof-types", text: "pprof profiles: CPU (time), heap (allocations), goroutine (stacks), block/mutex (contention)" },
    { id: "pprof-usage", text: "go tool pprof — top, list, web for analysis; /debug/pprof/ endpoint for live" },
    { id: "escape-analysis", text: "go build -gcflags='-m' shows which vars escape to heap — optimization targets" },
    { id: "trace", text: "go tool trace shows execution timeline — goroutine scheduling, GC pauses, blocking" },
    { id: "profile-first", text: "Profile before optimizing — measure, find hot spots, then fix" },
    { id: "pprof-prod", text: "pprof in production via net/http/pprof — enable on demand, not always-on" },
  ],

  misconceptions: [
    {
      id: "optimize-first",
      belief: "Optimize first, measure later",
      correction: "Profile first — you don't know what's slow until you measure. Premature optimization wastes effort.",
    },
    {
      id: "pprof-always",
      belief: "pprof should run constantly in production",
      correction: "pprof adds overhead — enable on demand via endpoint or debug flags, not always-on.",
    },
    {
      id: "escape-all-bad",
      belief: "All heap escapes are bad",
      correction: "Some escapes are necessary (returned values, interfaces) — look for SURPRISING escapes in hot paths.",
    },
    {
      id: "trace-cpu",
      belief: "go tool trace shows CPU usage",
      correction: "Trace shows execution TIMELINE — when goroutines ran, blocked, GC'd. For CPU %, use pprof.",
    },
  ],

  sections: [
    {
      id: "pprof",
      title: "pprof: finding performance problems",
      simpler:
        "pprof is a fitness tracker for your Go program — CPU profile shows where time goes, heap shows what's eating memory, goroutine shows who's stuck waiting.",
      blocks: [
        text(
          "pprof-1",
          `**pprof profiles**:

- **CPU** — where execution time goes (sampling profiler)
- **Heap** — live allocations by call site — what's using memory
- **Goroutine** — all goroutine stacks — who's blocked where
- **Block/Mutex** — contention on channels/mutexes

**Getting profiles**:

\`\`\`bash
# From tests
go test -cpuprofile=cpu.out -memprofile=mem.out .

# From running app — enable pprof endpoint
import _ "net/http/pprof"
# http://localhost:6060/debug/pprof/heap
\`\`\`

**Analysis**:

\`\`\`bash
go tool pprof cpu.out
> top              # top functions by CPU
> list FuncName    # source-level breakdown
> web              # flame graph (needs graphviz)
> peek FuncName    # callers/callees
\`\`\`

**In production**: enable via endpoint or build tag — pprof has overhead, don't run always-on.`,
        ),
        code(
          "pprof-code",
          "go",
          `package main

import (
    "net/http"
    _ "net/http/pprof" // registers /debug/pprof/
)

func main() {
    // pprof at :6060 — enable on demand
    go http.ListenAndServe("localhost:6060", nil)

    // ... your app on :8080 ...
    http.ListenAndServe(":8080", mux)
}

// Or in tests:
// go test -cpuprofile cpu.out -bench=BenchmarkX .
// go tool pprof cpu.out`,
          "pprof endpoint gives live profiles; -cpuprofile for tests",
        ),
        question(
          "pprof-q",
          "pprof-types",
          "pprof's heap profile shows…",
          {
            alloc: "Live heap allocations by call site — memory consumers",
            cpu: "CPU usage",
            goroutines: "Goroutine count",
          },
          "alloc",
          "Heap profile shows current allocations with call sites — find what's eating memory. CPU shows time distribution.",
        ),
        question(
          "first-q",
          "profile-first",
          "Why profile before optimizing?",
          {
            measure: "You don't know what's slow until you measure — find real hot spots",
            guess: "Guessing is faster",
            required: "Required",
          },
          "measure",
          "Premature optimization wastes effort — profile first to find actual bottlenecks, then fix those.",
        ),
        realCase(
          "premature-opt",
          "The optimization that made it slower",
          "A team optimized a function they THOUGHT was slow — added caching, complexity.",
          "Performance got WORSE — the function wasn't the bottleneck.",
          "Optimized without profiling — guessed wrong about hot spot.",
          "Profiled with pprof — actual bottleneck was a DB query, not the function. Reverted, fixed the real issue.",
        ),
      ],
    },
    {
      id: "escape-trace",
      title: "Escape analysis and execution tracing",
      simpler:
        "Escape analysis is the compiler's report card — which variables had to move to heap (slower) vs stay on stack (fast). go tool trace is a heart monitor showing exactly when every goroutine ran, blocked, or GC'd.",
      blocks: [
        text(
          "esc-1",
          `**Escape analysis**: which variables escape to heap:

\`\`\`bash
go build -gcflags='-m' .
# or more detail:
go build -gcflags='-m -m' .
\`\`\`

Output: \`./main.go:42:6: moved to heap: x\` — variable x escapes.

**Why it matters**: stack allocation is fast (just pointer bump); heap allocation triggers GC. In hot paths, unexpected escapes = performance killer.

**Common escapes**: returning pointers, storing in interfaces, goroutine captures, slices/maps growth.

**go tool trace**: execution timeline:

\`\`\`bash
go test -trace=trace.out ./...
go tool trace trace.out  # visual timeline
\`\`\`

Shows: when goroutines ran, blocked on channels/mutexes, GC pauses, syscalls. For concurrency debugging — 'why is this slow?' answered visually.

**When to use**: pprof for WHAT is slow (CPU/memory); trace for WHEN/WHY (scheduling, blocking).`,
        ),
        code(
          "esc-code",
          "go",
          `package main

// Stack allocation — fast
func stackAlloc() int {
    x := 42 // stays on stack
    return x
}

// Heap escape — slower
func heapAlloc() *int {
    x := 42
    return &x // escapes — must survive return
}

// Interface escape — hidden cost
func ifaceAlloc() any {
    x := 42
    return x // escapes to heap for interface{}
}`,
          "Escape analysis shows which vars allocate on heap vs stack",
        ),
        question(
          "escape-q",
          "escape-analysis",
          "Escape analysis tells you…",
          {
            heap: "Which variables escape to heap allocation vs stay on stack",
            speed: "How fast code runs",
            memory: "Total memory",
          },
          "heap",
          "-gcflags='-m' shows escape decisions — vars that escape allocate on heap. Look for unexpected escapes in hot paths.",
        ),
        question(
          "trace-q",
          "trace",
          "go tool trace shows…",
          {
            timeline: "Execution timeline — when goroutines ran, blocked, GC pauses",
            cpu: "CPU usage",
            memory: "Memory usage",
          },
          "timeline",
          "Trace captures full execution timeline — goroutine scheduling, blocking, GC. Visual tool shows what happened when.",
        ),
        realCase(
          "escape-hotspot",
          "The interface that killed performance",
          "A hot loop stored ints in interface{} — every iteration allocated on heap.",
          "GC pressure caused 50ms pauses; throughput dropped 10x.",
          "Storing concrete types in interface{} forces heap escape — hidden allocation cost.",
          "Escape analysis (-gcflags='-m') revealed the escapes — refactored to avoid interface{} in hot path, 10x improvement.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Performance issues — pprof first, then optimize",
      "Memory problems — heap profile shows allocation sites",
      "Concurrency debugging — go tool trace for scheduling/blocking",
      "Optimization targets — escape analysis for heap allocations",
      "Production profiling — pprof on demand, not always-on",
    ],
    avoid: [
      "Optimizing without profiling — measure first",
      "pprof always-on — overhead, enable strategically",
      "Assuming all escapes are bad — some are necessary",
      "Trace for CPU% — use pprof for that, trace for timeline",
    ],
  },

  explain: {
    prompt: "Explain the difference between pprof and go tool trace.",
    modelAnswer:
      "pprof profiles WHAT is slow — CPU usage, heap allocations, goroutine states, lock contention. It samples and aggregates, giving you hot spots to optimize. go tool trace shows WHEN/WHY — the execution timeline of every goroutine: when they ran, blocked on channels/mutexes, triggered GC. Use pprof to find what's consuming resources; use trace to understand concurrency behavior and scheduling issues.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-pprof",
      "pprof-types",
      "pprof profiles include…",
      {
        cpuheap: "CPU, heap, goroutine, block, mutex — multiple types",
        cpu: "CPU only",
        memory: "Memory only",
      },
      "cpuheap",
      "pprof offers CPU, heap, goroutine stacks, block/mutex contention — comprehensive profiling.",
    ),
    reviewQuestion(
      "rq-escape",
      "escape-analysis",
      "Escape analysis (-gcflags='-m') shows…",
      {
        heapvars: "Which variables escape to heap vs stay on stack",
        speed: "Execution speed",
        memory: "Total memory",
      },
      "heapvars",
      "Shows escape decisions — vars that escape allocate on heap (GC pressure). Look for unexpected escapes.",
    ),
    reviewQuestion(
      "rq-trace",
      "trace",
      "go tool trace shows…",
      {
        timeline: "Execution timeline — goroutine scheduling, blocking, GC",
        cpu: "CPU usage",
        memory: "Memory usage",
      },
      "timeline",
      "Trace captures when goroutines ran/blocked/GC'd — visual timeline for concurrency debugging.",
    ),
    reviewQuestion(
      "rq-first",
      "profile-first",
      "Why profile before optimizing?",
      {
        measure: "Find real hot spots — don't guess",
        guess: "Guessing works",
        required: "Required by law",
      },
      "measure",
      "Premature optimization wastes effort — profile first to find actual bottlenecks.",
    ),
    reviewQuestion(
      "rq-prod",
      "pprof-prod",
      "pprof in production should be…",
      {
        demand: "Enabled on demand — endpoint or debug flags, not always-on",
        always: "Always on",
        never: "Never",
      },
      "demand",
      "pprof has overhead — enable via /debug/pprof/ endpoint when needed, not constantly.",
    ),
    reviewQuestion(
      "rq-vs",
      "trace",
      "pprof vs go tool trace…",
      {
        whatwhen: "pprof = WHAT is slow; trace = WHEN/WHY (timeline)",
        same: "Same thing",
        tracecpu: "Trace for CPU",
      },
      "whatwhen",
      "pprof profiles resources (CPU/memory); trace shows execution timeline (scheduling/blocking).",
    ),
  ],

  summary: [
    "pprof profiles CPU, heap, goroutine, block, mutex — go tool pprof for analysis.",
    "Profile before optimizing — find real hot spots, don't guess.",
    "pprof in production via net/http/pprof — enable on demand.",
    "Escape analysis (-gcflags='-m') shows heap allocations — optimization targets.",
    "go tool trace shows execution timeline — goroutine scheduling, GC, blocking.",
    "pprof = WHAT is slow; trace = WHEN/WHY it happened.",
    "Interface{} storage forces heap escape — hidden allocation cost.",
    "Some escapes are necessary — look for surprising ones in hot paths.",
  ],

  sources: [
    { label: "go.dev — Diagnosing performance problems", url: "https://go.dev/doc/diagnosing" },
    { label: "pkg.go.dev — net/http/pprof", url: "https://pkg.go.dev/net/http/pprof" },
    { label: "go.dev — Execution tracer", url: "https://go.dev/doc/go1.22#go-tool-trace" },
    { label: "go.dev — Compiler flags (-gcflags)", url: "https://pkg.go.dev/cmd/compile" },
    { label: "go.dev — Blog: profiling Go programs", url: "https://go.dev/blog/profiling-go-programs" },
  ],
};
