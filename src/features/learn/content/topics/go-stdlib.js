import { text, question, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "go-stdlib",
  title: "The standard library: net/http, context, and friends",
  mystery:
    "A Go HTTP server that handles 50k requests with zero dependencies — no Express, no framework. Just stdlib. How does a language ship a production web server in the box?",
  minutes: 30,
  lang: "go",
  requires: ["go-interfaces", "go-errors"],

  shortAnswer:
    "Go's standard library is famously comprehensive: net/http gives you a production HTTP server/client in the box, context handles cancellation and deadlines, time, log/slog, bufio, io, and go:embed cover most infrastructure needs without external dependencies.",

  ideas: [
    { id: "batteries", text: "Go ships batteries included — net/http, context, time, encoding/json, testing all in stdlib" },
    { id: "http", text: "net/http serves and calls HTTP — Handler interface, ServeMux routing, http.Client with timeouts" },
    { id: "context", text: "context.Context carries cancellation and deadlines; time handles durations, parsing, timers" },
    { id: "slog", text: "log/slog is structured logging — levels, attributes, JSON output, handlers" },
    { id: "io-bufio", text: "io provides Reader/Writer interfaces; bufio adds buffering for efficiency" },
    { id: "go-embed", text: "go:embed embeds files into the binary at compile time" },
  ],

  misconceptions: [
    {
      id: "need-framework",
      belief: "You need a web framework like Gin or Echo for Go HTTP",
      correction: "net/http is production-ready — many services run on stdlib alone. Frameworks add routing sugar but the core is the same.",
    },
    {
      id: "ctx-anything",
      belief: "Put anything in context values — it's a general-purpose bag",
      correction: "Context values are for request-scoped metadata (trace IDs, auth tokens), not function parameters. Overuse hides dependencies.",
    },
    {
      id: "default-client",
      belief: "http.DefaultClient is fine for production",
      correction: "DefaultClient has no timeout — a hung server blocks forever. Always set Timeout or use a custom Transport.",
    },
    {
      id: "embed-runtime",
      belief: "go:embed loads files at runtime",
      correction: "Files are embedded at COMPILE time — changing the file requires rebuilding. The binary is self-contained.",
    },
  ],

  sections: [
    {
      id: "http",
      title: "net/http: servers and clients",
      simpler:
        "net/http is a restaurant host and waiter in one — ServeMux routes incoming requests to handlers, and http.Client makes outgoing requests with timeouts and TLS.",
      blocks: [
        text(
          "http-1",
          `**Server side**: \`http.Handler\` is the interface (\`ServeHTTP(w, r)\`); \`http.ServeMux\` routes patterns to handlers. Go 1.22+ ServeMux supports methods and wildcards: \`"GET /users/{id}"\`.

\`\`\`go
mux := http.NewServeMux()
mux.HandleFunc("GET /users/{id}", getUser) // pattern + handler
http.ListenAndServe(":8080", mux)
\`\`\`

**Client side**: \`http.Client\` with custom \`Transport\` (connection pooling, TLS) and \`Timeout\`. Never use DefaultClient in production — no timeout means hung requests forever.

**Handler interface**: any type with \`ServeHTTP(ResponseWriter, *Request)\` — middleware is just wrapping handlers.`,
        ),
        code(
          "http-code",
          "go",
          `package main

import (
    "fmt"
    "net/http"
    "time"
)

func main() {
    mux := http.NewServeMux()
    mux.HandleFunc("GET /hello/{name}", func(w http.ResponseWriter, r *http.Request) {
        name := r.PathValue("name") // Go 1.22+ pattern value
        fmt.Fprintf(w, "Hello, %s!", name)
    })

    client := &http.Client{Timeout: 5 * time.Second}
    resp, err := client.Get("http://localhost:8080/hello/world")
    // resp.StatusCode, resp.Body (must Close!)
}`,
          "ServeMux routes patterns; http.Client needs explicit timeouts",
        ),
        question(
          "http-q",
          "http",
          "Why shouldn't you use http.DefaultClient in production?",
          {
            timeout: "It has no timeout — hung requests block forever",
            slow: "It's slower than custom clients",
            insecure: "It doesn't support TLS",
          },
          "timeout",
          "DefaultClient has Timeout=0 (no timeout). A slow or hung server blocks your goroutine indefinitely — always set a timeout.",
        ),
        question(
          "mux-q",
          "http",
          "In Go 1.22+, mux.HandleFunc(\"GET /users/{id}\", h) — what does {id} capture?",
          {
            wildcard: "A path wildcard — r.PathValue(\"id\") returns the matched segment",
            regex: "A regex group",
            query: "A query parameter",
          },
          "wildcard",
          "Go 1.22 ServeMux supports method patterns and {wildcard} segments — r.PathValue retrieves them.",
        ),
      ],
    },
    {
      id: "context-time",
      title: "context and time",
      simpler:
        "context.Context is a 'I'm done' signal passed down the call chain — when the parent cancels, every child knows to stop. time handles all the clock work.",
      blocks: [
        text(
          "ctx-1",
          `**context.Context** propagates cancellation, deadlines, and request-scoped values:

\`\`\`go
ctx, cancel := context.WithTimeout(parent, 5*time.Second)
defer cancel() // always call — releases resources
\`\`\`

- \`context.Background()\` — root, no deadline (use at entry points)
- \`context.WithCancel\` — manual cancellation
- \`context.WithTimeout/WithDeadline\` — auto-cancel after duration
- \`context.WithValue\` — request-scoped metadata (trace IDs), use sparingly

Pass ctx as first param; check \`ctx.Err()\` or \`ctx.Done()\` in long operations. **First rule**: never store ctx in structs — pass it explicitly.

**time package**: \`time.Duration\` (nanoseconds — use \`5*time.Second\`), \`time.Now()\`, \`time.Parse/Format\` (layout-based: \`"2006-01-02"\`), \`time.After/Sleep/Ticker\` for timers, \`time.Since\` for elapsed.`,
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
        return ctx.Err() // deadline exceeded or canceled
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
          "context",
          "Why is defer cancel() required even with WithTimeout?",
          {
            leak: "Without it, the timer/context leaks until the deadline — resources held unnecessarily",
            required: "It's a syntax requirement",
            faster: "It makes cancellation faster",
          },
          "leak",
          "cancel() releases the context's resources immediately. Without it, the timer runs until expiry — for many requests, that's a resource leak.",
        ),
        question(
          "time-q",
          "context",
          "time.Sleep(5) sleeps for…",
          {
            nanosec: "5 nanoseconds — Duration is int64 nanoseconds",
            sec: "5 seconds",
            millis: "5 milliseconds",
          },
          "nanosec",
          "time.Duration is nanoseconds — time.Sleep(5) is 5ns. Always use units: 5*time.Second, 100*time.Millisecond.",
        ),
      ],
    },
    {
      id: "logging-io",
      title: "slog, bufio, io, and go:embed",
      simpler:
        "slog is a structured logger that outputs JSON your log aggregator understands. bufio is a faster mailbox. io is the universal read/write interface. go:embed bakes files into the binary.",
      blocks: [
        text(
          "io-1",
          `**log/slog** (Go 1.21+): structured logging with levels and attributes:

\`\`\`go
slog.Info("request handled",
    "method", r.Method,
    "path", r.URL.Path,
    "duration_ms", elapsed.Milliseconds(),
    "status", status,
)
\`\`\`

Default is text; \`slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))\` for JSON. Levels: Debug, Info, Warn, Error. Attributes are key-value pairs — queryable in log aggregation.

**io package**: \`io.Reader\`/\`io.Writer\` are the universal interfaces — everything reads/writes through them. Utilities: \`io.Copy\` (streams without loading all), \`io.ReadAll\`, \`io.MultiReader/Writer\`.

**bufio**: buffered I/O — \`bufio.NewReader/Writer\` batch small reads/writes into larger chunks, dramatically faster for files/network. Always \`Flush()\` writers.

**go:embed**: \`//go:embed template.html\` + \`//go:embed static/*\` embeds files/dirs into string/[]byte/FS variables at compile time — single binary deployment.`,
        ),
        code(
          "io-code",
          "go",
          `package main

import (
    "bufio"
    "embed"
    "fmt"
    "io"
    "os"
)

//go:embed hello.txt
var hello string

func main() {
    // embed: compile-time file contents
    fmt.Print(hello)

    // io.Copy streams without loading all into memory
    f, _ := os.Open("bigfile.txt")
    io.Copy(os.Stdout, f) // or bufio for efficiency

    // bufio batches writes
    w := bufio.NewWriter(os.Stdout)
    fmt.Fprintln(w, "buffered")
    w.Flush() // must flush!
}`,
          "go:embed bakes files in; bufio batches I/O; io.Copy streams efficiently",
        ),
        question(
          "slog-q",
          "slog",
          "What's the advantage of slog over log.Printf?",
          {
            structured: "Structured key-value attributes — queryable in log aggregation vs unstructured strings",
            faster: "It's faster",
            colors: "It adds colors",
          },
          "structured",
          "slog outputs key-value pairs (JSON or text) — your log aggregator can filter/query by field, unlike printf's flat strings.",
        ),
        question(
          "embed-q",
          "go-embed",
          "go:embed embeds files at…",
          {
            compile: "Compile time — the binary contains the files, no runtime reads",
            runtime: "Runtime — reads from disk",
            startup: "Startup — loads once",
          },
          "compile",
          "//go:embed is compile-time — files are baked into the binary. Change requires rebuild, but deployment is a single self-contained binary.",
        ),
        question(
          "bufio-q",
          "io-bufio",
          "Why use bufio.Writer instead of writing directly?",
          {
            batch: "It batches small writes into larger chunks — fewer syscalls, much faster",
            thread: "It's thread-safe",
            memory: "It uses less memory",
          },
          "batch",
          "bufio accumulates writes in a buffer and flushes in chunks — thousands of tiny writes become a few large ones. Always Flush() when done.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Building HTTP services — net/http + ServeMux is production-ready",
      "Propagating cancellation through call chains — context.Context",
      "Structured logging for production — log/slog",
      "Embedding assets into single binaries — go:embed",
    ],
    avoid: [
      "http.DefaultClient without timeout",
      "context.WithValue for function parameters — request-scoped metadata only",
      "Loading entire files into memory when io.Copy streaming works",
    ],
  },

  explain: {
    prompt: "Explain how context.Context propagates cancellation and why it matters.",
    modelAnswer:
      "context.Context carries a cancellation signal and deadline down the call chain. When a parent cancels (client disconnect, timeout), every child operation checking ctx.Done() knows to abort. It's how Go handles 'stop what you're doing' without goroutine leaks — the HTTP server cancels the request context when the client disconnects, and your handlers/DB calls propagate that signal.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-stdlib",
      "batteries",
      "Go's 'batteries included' means…",
      {
        stdlib: "net/http, context, testing, encoding/json all ship in the standard library",
        deps: "You must install everything",
        few: "Minimal standard library",
      },
      "stdlib",
      "Go's stdlib covers HTTP, JSON, testing, concurrency, time — most services need few external deps.",
    ),
    reviewQuestion(
      "rq-http",
      "http",
      "http.DefaultClient is dangerous because…",
      {
        timeout: "No timeout — hung requests block forever",
        tls: "No TLS support",
        slow: "It's slower",
      },
      "timeout",
      "DefaultClient.Timeout is 0 — always set a timeout or use a custom Transport.",
    ),
    reviewQuestion(
      "rq-ctx",
      "context",
      "context.WithTimeout returns…",
      {
        ctxcancel: "A context that auto-cancels after the duration + a cancel func you must defer",
        justctx: "Just a context",
        timer: "A timer",
      },
      "ctxcancel",
      "Returns (ctx, cancel) — defer cancel() to release resources immediately rather than waiting for expiry.",
    ),
    reviewQuestion(
      "rq-slog",
      "slog",
      "slog's key advantage over log.Printf…",
      {
        structured: "Structured attributes — queryable fields vs flat strings",
        faster: "Speed",
        colors: "Colors",
      },
      "structured",
      "slog emits key-value pairs (JSON/text) — log aggregators can filter and query by field.",
    ),
    reviewQuestion(
      "rq-embed",
      "go-embed",
      "go:embed works at…",
      {
        compile: "Compile time — files baked into binary",
        runtime: "Runtime",
        startup: "Startup only",
      },
      "compile",
      "//go:embed is compile-time — self-contained binaries, but changes need rebuild.",
    ),
    reviewQuestion(
      "rq-bufio",
      "io-bufio",
      "bufio.Writer's benefit…",
      {
        batch: "Batches small writes into larger chunks — fewer syscalls",
        safe: "Thread safety",
        memory: "Less memory",
      },
      "batch",
      "Buffering turns thousands of tiny writes into few large ones — must Flush() when done.",
    ),
  ],

  summary: [
    "net/http is production-ready — ServeMux + Handler interface, no framework needed.",
    "Go 1.22+ ServeMux supports methods and {wildcards} — r.PathValue retrieves them.",
    "http.DefaultClient has no timeout — always configure one.",
    "context.Context propagates cancellation — first param, defer cancel(), check ctx.Done().",
    "time.Duration is nanoseconds — always use units (5*time.Second).",
    "log/slog gives structured logging — key-value attributes, JSON handler for production.",
    "io.Reader/Writer are universal; bufio batches I/O; io.Copy streams without loading all.",
    "go:embed bakes files into the binary at compile time — single-file deployment.",
  ],

  sources: [
    { label: "go.dev — net/http package", url: "https://pkg.go.dev/net/http" },
    { label: "go.dev — context package", url: "https://pkg.go.dev/context" },
    { label: "go.dev — log/slog package", url: "https://pkg.go.dev/log/slog" },
    { label: "go.dev — go:embed directive", url: "https://pkg.go.dev/embed" },
    { label: "go.dev — bufio package", url: "https://pkg.go.dev/bufio" },
    { label: "go.dev — io package", url: "https://pkg.go.dev/io" },
    { label: "go.dev — time package", url: "https://pkg.go.dev/time" },
    { label: "go.dev — ServeMux enhancements (Go 1.22)", url: "https://go.dev/doc/go1.22#enhanced-routing" },
  ],
};
