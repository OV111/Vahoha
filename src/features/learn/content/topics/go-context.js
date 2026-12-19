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
  topicId: "go-context",
  title: "context and time packages",
  mystery:
    "An HTTP handler calls a slow database — the client disconnects after 2 seconds, but your handler keeps querying for 30 more. Millions of abandoned requests pile up, exhausting connections. How does Go know to stop?",
  minutes: 15,
  lang: "go",
  requires: ["go-stdlib-design", "go-net-http"],

  shortAnswer:
    "context.Context propagates cancellation, deadlines, and request-scoped values through call chains — r.Context() cancels on client disconnect. time package handles durations, parsing, timers, and clocks. Always pass ctx first, defer cancel(), check ctx.Done().",

  ideas: [
    { id: "ctx-prop", text: "context.Context propagates cancellation/deadlines/values — first param through call chain" },
    { id: "ctx-types", text: "Background (root), WithCancel, WithTimeout/Deadline, WithValue (metadata)" },
    { id: "ctx-rules", text: "Never store ctx in structs; always defer cancel(); check ctx.Done()/Err()" },
    { id: "time-duration", text: "time.Duration is int64 nanoseconds — always use units (5*time.Second)" },
    { id: "time-parse", text: "time.Parse/Format use reference layout '2006-01-02 15:04:05'" },
    { id: "time-timers", text: "time.After/Sleep/Ticker/NewTimer for timers and periodic work" },
  ],

  misconceptions: [
    {
      id: "ctx-struct",
      belief: "Store context in structs for convenience",
      correction: "Context is request-scoped — pass as first param, never store. Storing makes lifetime/cancellation unclear.",
    },
    {
      id: "cancel-forget",
      belief: "cancel() is optional with WithTimeout",
      correction: "defer cancel() releases resources immediately — without it, timer runs until expiry (leak for many requests).",
    },
    {
      id: "sleep-ns",
      belief: "time.Sleep(5) sleeps 5 seconds",
      correction: "Duration is nanoseconds — Sleep(5) is 5ns. Use 5*time.Second.",
    },
    {
      id: "ctx-value-param",
      belief: "context.WithValue is for function parameters",
      correction: "WithValue is for request-scoped metadata (trace IDs, auth tokens) — not function args. Overuse hides dependencies.",
    },
  ],

  sections: [
    {
      id: "context",
      title: "context.Context: cancellation propagation",
      simpler:
        "context.Context is a 'stop' button passed down the call chain — when the parent says stop (client disconnect, timeout), every child knows to abort their work.",
      blocks: [
        text(
          "ctx-1",
          `**context.Context** carries cancellation, deadlines, and request-scoped values:

\`\`\`go
ctx, cancel := context.WithTimeout(parent, 5*time.Second)
defer cancel() // always — releases resources
\`\`\`

**Types**:
- \`context.Background()\` — root, no deadline (entry points only)
- \`context.WithCancel\` — manual cancellation
- \`context.WithTimeout/WithDeadline\` — auto-cancel after duration
- \`context.WithValue\` — metadata (trace IDs) — use sparingly

**HTTP integration**: \`r.Context()\` is canceled when client disconnects — propagate it to DB calls, HTTP requests, goroutines.

**Checking**: \`ctx.Done()\` channel closes on cancel; \`ctx.Err()\` returns why (Canceled/DeadlineExceeded).

**Rules**: first param, never store in structs, defer cancel(), pass to everything that accepts it.`,
        ),
        code(
          "ctx-code",
          "go",
          `package main

import (
    "context"
    "fmt"
    "time"
)

func fetch(ctx context.Context, url string) error {
    select {
    case <-ctx.Done():
        return ctx.Err() // canceled or deadline
    case result := <-doFetch(url):
        return result
    }
}

func main() {
    ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
    defer cancel()
    err := fetch(ctx, "https://api.example.com")
    fmt.Println(err) // context deadline exceeded if slow
}`,
          "ctx.Done() signals cancellation; WithTimeout auto-cancels",
        ),
        question(
          "ctx-q",
          "ctx-types",
          "Why is defer cancel() required with WithTimeout?",
          {
            leak: "Without it, timer/context leaks until expiry — resources held unnecessarily",
            required: "Syntax requirement",
            faster: "Faster cancellation",
          },
          "leak",
          "cancel() releases resources immediately — without it, the timer runs until expiry. For many requests, that's a resource leak.",
        ),
        question(
          "ctx-q2",
          "ctx-rules",
          "context.Context should be passed as…",
          {
            first: "First parameter — explicit dependency, propagates through chain",
            struct: "Stored in struct",
            global: "Global variable",
          },
          "first",
          "First param makes the dependency explicit — context flows through every call, ensuring cancellation propagates.",
        ),
      ],
    },
    {
      id: "time",
      title: "time package: durations, parsing, timers",
      simpler:
        "time is the master clock — Duration measures intervals, Parse/Format convert strings, After/Sleep/Ticker schedule work, Now/Since measure elapsed.",
      blocks: [
        text(
          "time-1",
          `**time.Duration** — int64 nanoseconds:

\`\`\`go
5 * time.Second      // 5s
100 * time.Millisecond // 100ms
time.Hour            // 1h
\`\`\`

Always use units — bare numbers are nanoseconds.

**Parsing/formatting**: reference layout \`"2006-01-02 15:04:05"\`:

\`\`\`go
t, _ := time.Parse(time.RFC3339, "2024-01-15T10:30:00Z")
t.Format("2006-01-02") // "2024-01-15"
\`\`\`

**Timers**:
- \`time.Sleep(d)\` — block for duration
- \`time.After(d)\` — channel fires after d (for select timeouts)
- \`time.NewTimer(d)\` — timer with Stop()
- \`time.NewTicker(d)\` — periodic (must Stop!)
- \`time.Since(t)\` — elapsed since t
- \`time.Now()\` — current time

**Monotonic vs wall**: time.Now() includes monotonic clock for accurate elapsed; Format strips it for display.`,
        ),
        code(
          "time-code",
          "go",
          `package main

import (
    "fmt"
    "time"
)

func main() {
    start := time.Now()
    time.Sleep(100 * time.Millisecond)
    fmt.Println(time.Since(start)) // ~100ms

    // Parse/format
    t, _ := time.Parse(time.RFC3339, "2024-01-15T10:30:00Z")
    fmt.Println(t.Format("2006-01-02")) // 2024-01-15

    // Ticker — periodic
    ticker := time.NewTicker(time.Second)
    defer ticker.Stop() // MUST stop — leaks otherwise
    for range ticker.C {
        fmt.Println("tick")
    }
}`,
          "Duration is ns — use units; Ticker needs Stop() to avoid leak",
        ),
        question(
          "duration-q",
          "time-duration",
          "time.Sleep(5) sleeps for…",
          {
            ns: "5 nanoseconds — Duration is int64 nanoseconds",
            sec: "5 seconds",
            ms: "5 milliseconds",
          },
          "ns",
          "time.Duration is nanoseconds — Sleep(5) is 5ns. Always use units: 5*time.Second.",
        ),
        question(
          "ticker-q",
          "time-timers",
          "time.NewTicker requires what cleanup?",
          {
            stop: "Stop() — ticker leaks goroutine otherwise",
            close: "Close()",
            nothing: "Nothing",
          },
          "stop",
          "Ticker runs forever until Stop() — forgetting it leaks the ticker goroutine. defer ticker.Stop().",
        ),
        realCase(
          "ticker-leak",
          "The goroutine that never stopped",
          "A service created a time.Ticker for metrics but never called Stop — every request spawned a permanent goroutine.",
          "Memory grew steadily; goroutine count climbed to thousands.",
          "Ticker without Stop() — runs forever, leaks goroutine per request.",
          "Added defer ticker.Stop() — ticker cleaned up when function returns.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Request-scoped operations — r.Context() propagation",
      "Timeouts and deadlines — WithTimeout/WithDeadline",
      "Cancellation — WithCancel for manual control",
      "Measuring elapsed time — time.Since",
      "Periodic work — time.Ticker (with Stop)",
      "Parsing/formatting — time.Parse/Format with RFC3339",
    ],
    avoid: [
      "Storing context in structs — pass as first param",
      "Skipping defer cancel() — resource leak",
      "time.Sleep(5) thinking it's 5s — nanoseconds!",
      "context.WithValue for function params — metadata only",
      "time.Ticker without Stop() — goroutine leak",
    ],
  },

  explain: {
    prompt: "Explain how context.Context prevents goroutine leaks on client disconnect.",
    modelAnswer:
      "When an HTTP client disconnects, r.Context() is canceled. If your handler passes this context to database queries, HTTP calls, and goroutines, they all receive the cancellation signal via ctx.Done() and abort their work. Without context propagation, abandoned requests keep consuming resources — connections, memory, CPU — until they complete naturally.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-ctx",
      "ctx-prop",
      "context.Context propagates…",
      {
        cancel: "Cancellation, deadlines, and request-scoped values through call chains",
        data: "Function parameters",
        config: "Configuration",
      },
      "cancel",
      "Context carries cancellation/deadlines/values — first param, propagates through every call.",
    ),
    reviewQuestion(
      "rq-cancel",
      "ctx-rules",
      "defer cancel() is required because…",
      {
        leak: "It releases resources immediately — without it, timer runs until expiry",
        syntax: "Syntax requires",
        speed: "Faster",
      },
      "leak",
      "cancel() frees context resources — without it, WithTimeout's timer runs until expiry (leak for many requests).",
    ),
    reviewQuestion(
      "rq-duration",
      "time-duration",
      "time.Duration is measured in…",
      {
        ns: "Nanoseconds — always use units like 5*time.Second",
        ms: "Milliseconds",
        sec: "Seconds",
      },
      "ns",
      "Duration is int64 nanoseconds — bare numbers are ns, always multiply by time units.",
    ),
    reviewQuestion(
      "rq-ticker",
      "time-timers",
      "time.Ticker requires…",
      {
        stop: "Stop() — otherwise leaks goroutine forever",
        close: "Close()",
        nothing: "Nothing",
      },
      "stop",
      "Ticker runs until Stop() — forgetting it leaks the ticker's goroutine permanently.",
    ),
    reviewQuestion(
      "rq-parse",
      "time-parse",
      "time.Parse uses what format?",
      {
        reference: "Reference layout '2006-01-02 15:04:05' — or constants like RFC3339",
        strftime: "Strftime %Y-%m-%d",
        iso: "ISO only",
      },
      "reference",
      "Go uses reference time layout — '2006-01-02' for dates, RFC3339 for timestamps.",
    ),
    reviewQuestion(
      "rq-ctxvalue",
      "ctx-rules",
      "context.WithValue is for…",
      {
        metadata: "Request-scoped metadata (trace IDs) — not function parameters",
        params: "Function parameters",
        config: "Config",
      },
      "metadata",
      "WithValue carries request-scoped metadata — overuse for params hides dependencies and is an anti-pattern.",
    ),
  ],

  summary: [
    "context.Context propagates cancellation/deadlines — first param through call chain.",
    "r.Context() cancels on client disconnect — propagate to DB/HTTP calls.",
    "WithTimeout/WithDeadline auto-cancel; WithCancel for manual; WithValue for metadata.",
    "Always defer cancel() — releases resources immediately.",
    "Never store ctx in structs — pass explicitly.",
    "time.Duration is nanoseconds — always use units (5*time.Second).",
    "time.Parse/Format use reference layout or RFC3339.",
    "time.Ticker needs Stop() — forgetting leaks goroutine.",
  ],

  sources: [
    { label: "go.dev — context package", url: "https://pkg.go.dev/context" },
    { label: "go.dev — context tutorial", url: "https://go.dev/blog/context" },
    { label: "pkg.go.dev — time package", url: "https://pkg.go.dev/time" },
    { label: "go.dev — Effective Go: time", url: "https://go.dev/doc/effective_go#time" },
    { label: "go.dev — Blog: pipelines and cancellation", url: "https://go.dev/blog/pipelines" },
  ],
};
