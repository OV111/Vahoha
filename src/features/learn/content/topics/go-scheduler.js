import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "go-scheduler",
  title: "The Go scheduler: M:N threading and GOMAXPROCS",
  mystery:
    "You spawn 100,000 goroutines and the program doesn't skip a beat — each would need ~2MB as an OS thread (200GB total!). Go runs them all on 8 threads. How does the scheduler juggle them without OS involvement?",
  minutes: 15,
  lang: "go",
  requires: ["go-basics", "go-concurrency"],

  shortAnswer:
    "Go uses an M:N scheduler — M goroutines multiplexed onto N OS threads (N = GOMAXPROCS). Goroutines have ~2KB stacks that grow on demand; the runtime preempts and reschedules them cheaply. Since Go 1.25, GOMAXPROCS respects container CPU limits automatically.",

  ideas: [
    { id: "mn-model", text: "M:N scheduler — M goroutines multiplexed onto N OS threads, scheduled by the runtime" },
    { id: "cheap-goroutines", text: "Goroutines cost ~2KB stack (grows on demand) vs ~1-8MB for OS threads" },
    { id: "preemption", text: "The runtime preempts goroutines — no manual yield needed since Go 1.14 async preemption" },
    { id: "gomaxprocs", text: "GOMAXPROCS = number of OS threads running Go code — defaults to CPU count" },
    { id: "container-aware", text: "Go 1.25+: GOMAXPROCS respects cgroup CPU limits automatically" },
    { id: "scheduler-trace", text: "GODEBUG=schedtrace=1000 or runtime/trace shows scheduling decisions" },
  ],

  misconceptions: [
    {
      id: "thread-per-goroutine",
      belief: "Each goroutine is an OS thread",
      correction: "Goroutines multiplex onto few OS threads — the runtime schedules them. Thousands run on GOMAXPROCS threads.",
    },
    {
      id: "gomaxprocs-manual",
      belief: "You must set GOMAXPROCS manually in containers",
      correction: "Since Go 1.25, GOMAXPROCS respects container CPU limits automatically — rarely need to set it.",
    },
    {
      id: "parallel-always",
      belief: "More goroutines = more parallelism",
      correction: "GOMAXPROCS limits parallel OS-thread execution — goroutines beyond that interleave cooperatively. For CPU-bound work, more goroutines don't help past core count.",
    },
    {
      id: "blocking-threads",
      belief: "A blocking syscall blocks all goroutines",
      correction: "The runtime detaches the thread for blocking syscalls — other goroutines continue on other threads.",
    },
  ],

  sections: [
    {
      id: "model",
      title: "M:N scheduling explained",
      simpler:
        "The Go scheduler is an airport gate agent — hundreds of passengers (goroutines) share a few gates (OS threads). When one passenger's flight is delayed, the agent moves them to another gate instantly.",
      blocks: [
        text(
          "model-1",
          `**M:N model**: M goroutines multiplexed onto N OS threads. N = GOMAXPROCS (default = NumCPU). The runtime scheduler assigns goroutines to threads, preempts them, and moves them between threads.

**Why it's cheap**: goroutine stacks start at ~2KB (vs ~1-8MB OS threads) and grow on demand up to 1GB max. Creating a goroutine is just allocating a small stack + enqueueing — microseconds, not milliseconds.

**Cooperative → preemptive**: Go 1.14 added asynchronous preemption — the runtime can interrupt goroutines without them calling runtime.Gosched(). Before that, tight loops could starve others.

**Blocking syscalls**: when a goroutine blocks on I/O, the runtime may detach the M from the P and let another goroutine use the thread — syscalls don't stall the scheduler.

**P (processor)**: logical resource holding the run queue — GOMAXPROCS Ps exist, each bound to an M thread at a time.`,
        ),
        code(
          "model-code",
          "go",
          `package main

import (
    "fmt"
    "runtime"
    "time"
)

func main() {
    fmt.Println("GOMAXPROCS:", runtime.GOMAXPROCS(0))
    fmt.Println("NumCPU:", runtime.NumCPU())

    // 100k goroutines — trivial for Go
    done := make(chan bool)
    for i := 0; i < 100000; i++ {
        go func() {
            time.Sleep(time.Millisecond)
            done <- true
        }()
    }
    for i := 0; i < 100000; i++ { <-done }
    fmt.Println("100k goroutines completed")
}`,
          "100k goroutines on GOMAXPROCS threads — M:N makes it cheap",
        ),
        question(
          "mn-q",
          "mn-model",
          "In Go's M:N scheduler, what are M and N?",
          {
            mn: "M goroutines multiplexed onto N OS threads",
            threads: "M OS threads, N goroutines",
            cpu: "M CPUs, N goroutines",
          },
          "mn",
          "M:N = many goroutines (M) share few OS threads (N). The runtime multiplexes them — that's why goroutines are cheap.",
        ),
        question(
          "cheap-q",
          "cheap-goroutines",
          "Why can Go spawn 100k goroutines where threads would fail?",
          {
            stack: "~2KB stacks vs ~MB for threads + multiplexing onto few OS threads",
            fast: "Goroutines are faster",
            limit: "OS allows more",
          },
          "stack",
          "Goroutine stacks start at ~2KB and grow on demand; they multiplex onto GOMAXPROCS OS threads — not one thread each.",
        ),
      ],
    },
    {
      id: "gomaxprocs",
      title: "GOMAXPROCS and container awareness",
      simpler:
        "GOMAXPROCS is the number of checkout lanes open — more lanes = more parallel customers, but only up to the number of cashiers (CPUs) you have.",
      blocks: [
        text(
          "proc-1",
          `**GOMAXPROCS** controls how many OS threads execute Go code simultaneously — defaults to runtime.NumCPU().

**For CPU-bound work**: GOMAXPROCS = physical cores is optimal — more threads than cores causes context switching overhead.

**For I/O-bound work**: goroutines block on I/O, runtime detaches threads — GOMAXPROCS matters less; you can have thousands of goroutines on few threads.

**runtime.GOMAXPROCS(n)**: change at runtime — affects new scheduling decisions.

\`\`\`go
old := runtime.GOMAXPROCS(4) // limit to 4 threads
defer runtime.GOMAXPROCS(old)
\`\`\`

**Container awareness (Go 1.25+)**: GOMAXPROCS now respects cgroup CPU limits — in a container limited to 2 CPUs, GOMAXPROCS=2 automatically. Before 1.25, it saw the host's cores and over-scheduled.

**When to set manually**: rare — testing specific thread counts, or pre-1.25 containers.\n\n**GODEBUG options**: \`GODEBUG=schedtrace=1000\` logs scheduler events; \`runtime/trace\` captures execution timeline.`,
        ),
        code(
          "proc-code",
          "go",
          `package main

import (
    "fmt"
    "runtime"
)

func main() {
    fmt.Println("NumCPU:", runtime.NumCPU())
    fmt.Println("GOMAXPROCS:", runtime.GOMAXPROCS(0))

    // In a 2-CPU container with Go 1.25+:
    // NumCPU might report host cores, but GOMAXPROCS respects limit
    // Before Go 1.25: had to set manually or use automaxprocs
}`,
          "Go 1.25+ GOMAXPROCS respects container limits — no manual tuning needed",
        ),
        question(
          "proc-q",
          "gomaxprocs",
          "What does GOMAXPROCS control?",
          {
            threads: "How many OS threads run Go code simultaneously",
            goroutines: "How many goroutines can exist",
            memory: "Memory usage",
          },
          "threads",
          "GOMAXPROCS = number of P (processors) = OS threads executing Go code. Defaults to NumCPU.",
        ),
        question(
          "container-q",
          "container-aware",
          "In Go 1.25+, GOMAXPROCS in containers…",
          {
            auto: "Respects cgroup CPU limits automatically — no manual setting needed",
            manual: "Still needs manual setting",
            host: "Uses all host CPUs",
          },
          "auto",
          "Go 1.25 added container-aware GOMAXPROCS — it reads cgroup limits and sets appropriately. Before, it over-scheduled in containers.",
        ),
        realCase(
          "container-overprovision",
          "The service that used all host CPUs",
          "A Go service in a 2-CPU container used GOMAXPROCS=host_cores (e.g., 64) — spawned 64 threads fighting for 2 CPUs.",
          "Massive context switching overhead; performance worse than a single-threaded version.",
          "Pre-Go 1.25 GOMAXPROCS didn't respect cgroup limits — saw host cores, over-scheduled.",
          "Upgraded to Go 1.25+ (automatic) or used uber-go/automaxprocs library — GOMAXPROCS now matches container limits.",
        ),
      ],
    },
    {
      id: "preemption",
      title: "Preemption and scheduler visibility",
      simpler:
        "Preemption is the scheduler tapping a goroutine on the shoulder — 'your time slice is up, switch.' Since Go 1.14 it can interrupt even tight loops without cooperation.",
      blocks: [
        text(
          "preempt-1",
          `**Preemption**: the scheduler interrupts goroutines to share threads fairly.

**Cooperative (pre-1.14)**: goroutines yielded at function calls — tight loops could starve others forever.

**Asynchronous (Go 1.14+)**: runtime sends signals to preempt — even \`for {}\` loops get interrupted. No more starvation.

**runtime.Gosched()**: manual yield — tells scheduler 'let others run'. Rarely needed with async preemption but useful in benchmarks.

**Scheduler visibility**:

\`\`\`bash
GODEBUG=schedtrace=1000 ./myapp  # log every 1000 scheduler events
\`\`\`

\`\`\`go
trace.Start(os.Stdout) // execution trace — goroutine timeline
\`\`\`

**go tool trace**: visualizes when goroutines ran, blocked, GC'd — for concurrency debugging.

**When goroutines block**: channel ops, mutex, I/O, sleep — scheduler runs others on that thread.`,
        ),
        code(
          "preempt-code",
          "go",
          `package main

import (
    "fmt"
    "runtime"
    "time"
)

func busyLoop() {
    for { // tight loop — preempted by runtime since Go 1.14
        runtime.Gosched() // optional manual yield
    }
}

func main() {
    go busyLoop()
    time.Sleep(100 * time.Millisecond)
    fmt.Println("main continues — goroutine was preempted")
}`,
          "Async preemption (Go 1.14+) interrupts even tight loops — no starvation",
        ),
        question(
          "preempt-q",
          "preemption",
          "Before Go 1.14, tight loops could starve other goroutines because…",
          {
            coop: "Preemption was cooperative — only at function calls, tight loops never yielded",
            slow: "Loops were too slow",
            bug: "It was a bug",
          },
          "coop",
          "Cooperative scheduling required function calls to yield — a tight loop with no calls never gave up the thread. Go 1.14 added async preemption.",
        ),
        question(
          "gosched-q",
          "preemption",
          "runtime.Gosched() does what?",
          {
            yield: "Yields the processor — lets other goroutines run",
            sleep: "Sleeps",
            exit: "Exits goroutine",
          },
          "yield",
          "Gosched() voluntarily yields — 'let someone else run'. Rarely needed with async preemption but useful in benchmarks/tight loops.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Understanding why goroutines are cheap — M:N multiplexing",
      "Tuning CPU-bound parallelism — GOMAXPROCS = cores",
      "Container deployments — Go 1.25+ auto-respects limits",
      "Debugging scheduling — GODEBUG=schedtrace, go tool trace",
    ],
    avoid: [
      "Setting GOMAXPROCS manually in modern Go — container-aware by default",
      "Expecting more parallelism than cores — goroutines interleave on limited threads",
      "runtime.Gosched() everywhere — async preemption handles it",
    ],
  },

  explain: {
    prompt: "Explain Go's M:N scheduling model and why goroutines are cheap.",
    modelAnswer:
      "Go multiplexes M goroutines onto N OS threads (N = GOMAXPROCS = CPU count). Goroutines have ~2KB stacks that grow on demand vs ~MB for OS threads. The runtime preempts goroutines (async since Go 1.14) and detaches threads for blocking I/O — so thousands of goroutines run efficiently on few threads. Since Go 1.25, GOMAXPROCS respects container CPU limits automatically.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-mn",
      "mn-model",
      "Go's M:N scheduler means…",
      {
        multiplex: "M goroutines multiplexed onto N OS threads",
        one: "One thread per goroutine",
        fixed: "Fixed thread count",
      },
      "multiplex",
      "Many goroutines share few OS threads — runtime schedules them, that's why they're cheap.",
    ),
    reviewQuestion(
      "rq-gomaxprocs",
      "gomaxprocs",
      "GOMAXPROCS controls…",
      {
        threads: "OS threads running Go code — defaults to NumCPU",
        goroutines: "Goroutine count",
        memory: "Memory",
      },
      "threads",
      "GOMAXPROCS = P count = OS threads executing Go code simultaneously.",
    ),
    reviewQuestion(
      "rq-125",
      "container-aware",
      "Go 1.25 container awareness means…",
      {
        auto: "GOMAXPROCS respects cgroup CPU limits automatically",
        manual: "Still manual",
        host: "Uses host CPUs",
      },
      "auto",
      "Go 1.25 reads cgroup limits — containers get appropriate GOMAXPROCS without manual tuning.",
    ),
    reviewQuestion(
      "rq-preempt",
      "preemption",
      "Async preemption (Go 1.14+) means…",
      {
        interrupt: "Runtime can interrupt goroutines — even tight loops, no starvation",
        manual: "Manual yielding required",
        slow: "Slower scheduling",
      },
      "interrupt",
      "Runtime preempts without cooperation — tight loops can't starve other goroutines.",
    ),
    reviewQuestion(
      "rq-stack",
      "cheap-goroutines",
      "Goroutine stacks are cheap because…",
      {
        grow: "Start ~2KB, grow on demand — vs ~MB fixed OS threads",
        fixed: "Fixed small size",
        shared: "Shared between goroutines",
      },
      "grow",
      "Stacks start tiny and grow — goroutines cost KB not MB, enabling mass concurrency.",
    ),
    reviewQuestion(
      "rq-blocking",
      "mn-model",
      "Blocking I/O affects the scheduler by…",
      {
        detach: "Runtime detaches thread — other goroutines continue on other threads",
        stall: "Stalls all goroutines",
        pause: "Pauses scheduler",
      },
      "detach",
      "Blocking syscalls detach the M from P — scheduler runs other goroutines, no global stall.",
    ),
  ],

  summary: [
    "M:N scheduler — M goroutines multiplexed onto N OS threads (N = GOMAXPROCS).",
    "Goroutines ~2KB stacks that grow — vs ~MB OS threads, enabling mass concurrency.",
    "Async preemption (Go 1.14+) — tight loops can't starve others.",
    "GOMAXPROCS = OS threads running Go code — defaults to NumCPU.",
    "Go 1.25+: GOMAXPROCS respects container CPU limits automatically.",
    "Blocking I/O detaches threads — other goroutines continue.",
    "runtime.Gosched() yields manually — rarely needed.",
    "GODEBUG=schedtrace and go tool trace for scheduler visibility.",
  ],

  sources: [
    { label: "go.dev — Go scheduler design doc", url: "https://golang.org/s/go11sched" },
    { label: "go.dev — Go 1.25 release notes (container GOMAXPROCS)", url: "https://go.dev/doc/go1.25" },
    { label: "pkg.go.dev — runtime.GOMAXPROCS", url: "https://pkg.go.dev/runtime#GOMAXPROCS" },
    { label: "go.dev — Diagnosing performance problems", url: "https://go.dev/doc/diagnosing" },
    { label: "go.dev — Go 1.14 async preemption", url: "https://go.dev/doc/go1.14" },
    { label: "go.dev — Execution tracer", url: "https://go.dev/doc/go1.22#go-tool-trace" },
  ],
};
