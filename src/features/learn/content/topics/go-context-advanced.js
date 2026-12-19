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
  topicId: "go-context-advanced",
  title: "Context propagation and values",
  mystery:
    "You pass context through 5 function calls — each takes ctx as first param. It feels tedious until a client disconnects and the entire chain aborts cleanly. And context.WithValue lets you smuggle a trace ID through without changing every signature. When is each appropriate?",
  minutes: 15,
  lang: "go",
  requires: ["go-context", "go-stdlib-design"],

  shortAnswer:
    "Context propagation means passing ctx as first param through every call — cancellation/deadlines flow automatically. context.WithValue carries request-scoped metadata (trace IDs, auth tokens) but should be used sparingly — it's not for function parameters.",

  ideas: [
    { id: "ctx-propagation", text: "Pass ctx first through every call — cancellation propagates through entire chain" },
    { id: "ctx-values", text: "WithValue carries request-scoped metadata — trace IDs, auth tokens — use sparingly" },
    { id: "ctx-value-rules", text: "Value keys should be custom types (not strings) — avoid collisions" },
    { id: "ctx-no-struct", text: "Never store ctx in structs — pass explicitly, lifetime is request-scoped" },
    { id: "ctx-http", text: "r.Context() in handlers — canceled on client disconnect, propagate to all calls" },
    { id: "ctx-chain", text: "WithCancel/WithTimeout wrap parent — child inherits parent's cancellation" },
  ],

  misconceptions: [
    {
      id: "ctx-everything",
      belief: "Pass context to every function even if it doesn't need it",
      correction: "Only functions that do I/O, block, or spawn goroutines need ctx — pure computation doesn't.",
    },
    {
      id: "ctx-struct",
      belief: "Store context in struct fields for convenience",
      correction: "Context is request-scoped — storing makes lifetime unclear. Pass as first param.",
    },
    {
      id: "string-keys",
      belief: "Use string keys for context values",
      correction: "Use custom types for keys — string keys collide ('user_id' in two packages = same key).",
    },
    {
      id: "ctx-for-params",
      belief: "context.WithValue is for function parameters",
      correction: "WithValue is for request-scoped metadata crossing API boundaries — not for regular params.",
    },
  ],

  sections: [
    {
      id: "propagation",
      title: "Context propagation through call chains",
      simpler:
        "Context is a red cord tied to your wrist — every function you call gets the same cord. If someone at the top pulls it (client disconnect), everyone downstream feels it.",
      blocks: [
        text(
          "prop-1",
          `**Propagation pattern**: ctx as first param through EVERY call:

\`\`\`go
func Handler(w http.ResponseWriter, r *http.Request) {
    ctx := r.Context() // request-scoped — canceled on disconnect
    user, err := getUser(ctx, id)     // propagates
    orders, err := getOrders(ctx, user.ID) // propagates
}

func getUser(ctx context.Context, id string) (*User, error) {
    return db.QueryRowContext(ctx, "SELECT...") // DB gets ctx
}
\`\`\`

**Why first param**: convention makes the dependency explicit — you see at a glance which functions need context.

**When ctx cancels**: client disconnects → r.Context() done → all downstream calls (DB, HTTP, goroutines) see ctx.Done() and abort.

**What needs ctx**: functions doing I/O, blocking, spawning goroutines, or calling other ctx-aware functions. Pure computation doesn't.

**Chain rule**: child contexts (WithTimeout) inherit parent cancellation — cancel parent, children die too.`,
        ),
        code(
          "prop-code",
          "go",
          `package main

import (
    "context"
    "fmt"
    "net/http"
    "time"
)

func fetchUser(ctx context.Context, id string) (*User, error) {
    // Pass ctx to DB — it aborts on cancel
    return db.GetUser(ctx, id)
}

func fetchOrders(ctx context.Context, userID string) ([]Order, error) {
    return db.GetOrders(ctx, userID)
}

func Handler(w http.ResponseWriter, r *http.Request) {
    ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
    defer cancel()

    user, err := fetchUser(ctx, r.PathValue("id"))
    if err != nil { ... }

    orders, err := fetchOrders(ctx, user.ID) // same ctx — shares deadline
    if err != nil { ... }
}`,
          "ctx flows through every call — one cancellation aborts the whole chain",
        ),
        question(
          "prop-q",
          "ctx-propagation",
          "Why pass ctx as the FIRST parameter?",
          {
            convention: "Convention — makes the dependency explicit at a glance",
            required: "Go requires it",
            speed: "It's faster",
          },
          "convention",
          "First param is convention — you immediately see which functions need context. It's request-scoped metadata that must flow through.",
        ),
        question(
          "needs-q",
          "ctx-propagation",
          "Which functions NEED context?",
          {
            io: "I/O, blocking, goroutine-spawning, or calling other ctx-aware functions",
            all: "Every function",
            none: "None",
          },
          "io",
          "Only functions that block, do I/O, or spawn work need ctx — pure computation (sorting, math) doesn't.",
        ),
      ],
    },
    {
      id: "values",
      title: "context.WithValue: metadata, not parameters",
      simpler:
        "context.WithValue is a sticky note you attach to the request — 'this request has trace_id=abc'. It travels through the chain without changing signatures, but it's for metadata, not function arguments.",
      blocks: [
        text(
          "val-1",
          `**context.WithValue** carries request-scoped metadata:

\`\`\`go
type ctxKey string
type userKey struct{}

ctx = context.WithValue(ctx, userKey{}, user)
ctx = context.WithValue(ctx, ctxKey("trace_id"), traceID)
\`\`\`

**Good uses**: trace IDs, auth tokens, request-scoped config — metadata that crosses API boundaries without changing signatures.

**Bad uses**: function parameters (that's what params are for), optional dependencies, anything the function could just take as an argument.

**Key types**: use custom types, NOT strings — \`type userKey struct{}\` prevents collisions between packages.

**Retrieval**: \`user, ok := ctx.Value(userKey{}).(*User)\` — type assert, ok=false if absent.

**Chain**: WithValue wraps parent — values accumulate down the chain.`,
        ),
        code(
          "val-code",
          "go",
          `package main

import (
    "context"
    "fmt"
)

type userIDKey struct{}

func withUser(ctx context.Context, id string) context.Context {
    return context.WithValue(ctx, userIDKey{}, id)
}

func getUserID(ctx context.Context) string {
    id, _ := ctx.Value(userIDKey{}).(string)
    return id
}

func main() {
    ctx := context.Background()
    ctx = withUser(ctx, "user_123")
    fmt.Println(getUserID(ctx)) // "user_123"
}`,
          "WithValue carries metadata — custom key types prevent collisions",
        ),
        compare(
          "value-vs-param",
          `// BAD: function param via context
func Process(ctx context.Context) {
    timeout := ctx.Value("timeout").(time.Duration) // hidden dependency!
}`,
          `// GOOD: explicit param
func Process(ctx context.Context, timeout time.Duration) {
    // timeout is visible in signature
}`,
          "context.WithValue for request-scoped metadata crossing boundaries — not for function params. Params should be explicit.",
        ),
        question(
          "value-q",
          "ctx-values",
          "context.WithValue is appropriate for…",
          {
            metadata: "Request-scoped metadata — trace IDs, auth tokens crossing boundaries",
            params: "Function parameters",
            config: "App config",
          },
          "metadata",
          "WithValue for metadata that must cross API boundaries without signature changes — not for regular params.",
        ),
        question(
          "key-q",
          "ctx-value-rules",
          "Why use custom types for context keys instead of strings?",
          {
            collision: "String keys collide across packages — 'user_id' in two packages = same key",
            type: "Type safety",
            speed: "Faster",
          },
          "collision",
          "Custom types (type userKey struct{}) prevent collisions — two packages can't accidentally share a key.",
        ),
        realCase(
          "ctx-misuse",
          "The hidden dependency that broke tests",
          "A function took timeout via context.WithValue — tests couldn't figure out why it timed out differently.",
          "Debugging took days — timeout was hidden in context, not visible in signature.",
          "Function parameter smuggled through context — invisible dependency.",
          "Moved timeout to explicit parameter — signature shows it, tests set it directly. Context only for trace_id metadata.",
        ),
      ],
    },
    {
      id: "http-ctx",
      title: "HTTP request context",
      simpler:
        "r.Context() is the request's lifeline — when the client disconnects, it dies. Propagate it to every DB call, HTTP request, and goroutine so abandoned work stops immediately.",
      blocks: [
        text(
          "http-1",
          `**r.Context()**: request-scoped context — canceled when:
- Client disconnects
- Handler returns (for background work)
- Server shuts down

\`\`\`go
func Handler(w http.ResponseWriter, r *http.Request) {
    ctx := r.Context() // DON'T store — use immediately

    // Propagate to everything
    user, err := db.GetUser(ctx, id)        // DB aborts on disconnect
    resp, err := http.Get(url) // WRONG — doesn't take ctx!
    resp, err := client.Do(req.WithContext(ctx)) // RIGHT
}
\`\`\`

**Background work**: if you spawn goroutines, they DON'T inherit r.Context() after handler returns — use context.WithoutCancel (Go 1.21+) or detach explicitly.

**context.WithoutCancel**: keeps values but removes cancellation — for work that should outlive request (logging, metrics) but still needs trace IDs.

**Timeout**: wrap r.Context() with WithTimeout for handler-level deadline.`,
        ),
        code(
          "http-code",
          "go",
          `package main

import (
    "context"
    "net/http"
)

func Handler(w http.ResponseWriter, r *http.Request) {
    ctx := r.Context()

    // Add timeout to request context
    ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
    defer cancel()

    // All downstream calls get ctx — abort on disconnect/timeout
    result, err := processRequest(ctx, r)
    if err != nil {
        http.Error(w, "timeout", http.StatusGatewayTimeout)
        return
    }
    w.Write(result)
}

// Background work — survives handler return
func logAsync(ctx context.Context, msg string) {
    bgCtx := context.WithoutCancel(ctx) // keeps values, no cancel
    go func() {
        // logging continues even after request done
        log(bgCtx, msg)
    }()
}`,
          "r.Context() propagates cancellation; WithoutCancel for background work",
        ),
        question(
          "http-q",
          "ctx-http",
          "r.Context() is canceled when…",
          {
            disconnect: "Client disconnects, handler returns, or server shuts down",
            never: "Never",
            timeout: "Only on timeout",
          },
          "disconnect",
          "Request context cancels on client disconnect, handler return, or shutdown — propagate to abort abandoned work.",
        ),
        question(
          "withoutcancel-q",
          "ctx-http",
          "context.WithoutCancel is for…",
          {
            background: "Background work that outlives request but needs values (trace IDs)",
            cancel: "Canceling",
            timeout: "Timeouts",
          },
          "background",
          "WithoutCancel keeps context values but removes cancellation — for work that should outlive the request (logging, metrics).",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Request-scoped operations — propagate r.Context() to all calls",
      "Cancellation — client disconnect aborts entire chain",
      "Timeouts — WithTimeout for handler deadlines",
      "Metadata crossing boundaries — WithValue for trace IDs (sparingly)",
      "Background work — WithoutCancel to keep values, drop cancellation",
    ],
    avoid: [
      "Storing ctx in structs — pass as first param",
      "context.WithValue for function params — use explicit params",
      "String keys for values — use custom types",
      "Assuming goroutines inherit r.Context() — they don't after handler returns",
    ],
  },

  explain: {
    prompt: "Explain context propagation and when to use context.WithValue.",
    modelAnswer:
      "Context propagation means passing ctx as first param through every call — cancellation and deadlines flow automatically through the chain. When a client disconnects, r.Context() cancels and all downstream operations (DB, HTTP, goroutines) abort. context.WithValue carries request-scoped metadata (trace IDs, auth tokens) across API boundaries without changing signatures — but use sparingly, it's not for function parameters. Use custom types for keys to prevent collisions.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-prop",
      "ctx-propagation",
      "Context propagation means…",
      {
        first: "Pass ctx as first param through every call — cancellation flows automatically",
        struct: "Store in struct",
        global: "Global variable",
      },
      "first",
      "ctx first param through chain — one cancellation aborts all downstream work.",
    ),
    reviewQuestion(
      "rq-needs",
      "ctx-propagation",
      "Functions that need context are…",
      {
        io: "I/O, blocking, goroutine-spawning, or calling ctx-aware functions",
        all: "Every function",
        pure: "Only pure functions",
      },
      "io",
      "Only functions that block, do I/O, or spawn work need ctx — pure computation doesn't.",
    ),
    reviewQuestion(
      "rq-value",
      "ctx-values",
      "context.WithValue is for…",
      {
        metadata: "Request-scoped metadata (trace IDs) crossing boundaries — not params",
        params: "Function parameters",
        config: "Config",
      },
      "metadata",
      "WithValue for metadata crossing API boundaries — not for regular function params (use explicit params).",
    ),
    reviewQuestion(
      "rq-keys",
      "ctx-value-rules",
      "Context value keys should be…",
      {
        custom: "Custom types — prevents collisions across packages",
        string: "Strings",
        int: "Integers",
      },
      "custom",
      "Custom types (type userKey struct{}) prevent collisions — string keys collide across packages.",
    ),
    reviewQuestion(
      "rq-rcancel",
      "ctx-http",
      "r.Context() cancels when…",
      {
        disconnect: "Client disconnects, handler returns, or server shuts down",
        never: "Never",
        timeout: "Only timeout",
      },
      "disconnect",
      "Request context cancels on disconnect/return/shutdown — propagate to abort abandoned work.",
    ),
    reviewQuestion(
      "rq-withoutcancel",
      "ctx-http",
      "context.WithoutCancel is for…",
      {
        background: "Background work keeping values but dropping cancellation",
        cancel: "Canceling",
        timeout: "Timeouts",
      },
      "background",
      "WithoutCancel keeps values (trace IDs) but removes cancellation — for work outliving the request.",
    ),
  ],

  summary: [
    "Pass ctx as first param through every call — cancellation propagates automatically.",
    "Only I/O, blocking, or goroutine-spawning functions need ctx — not pure computation.",
    "context.WithValue for request-scoped metadata (trace IDs) — not function params.",
    "Use custom types for context keys — strings collide across packages.",
    "r.Context() cancels on disconnect/return/shutdown — propagate everywhere.",
    "context.WithoutCancel keeps values, drops cancellation — for background work.",
    "WithTimeout wraps r.Context() for handler deadlines.",
    "Child contexts inherit parent cancellation — cancel parent, children die.",
  ],

  sources: [
    { label: "go.dev — context package", url: "https://pkg.go.dev/context" },
    { label: "go.dev — Blog: context", url: "https://go.dev/blog/context" },
    { label: "go.dev — Go 1.21 WithoutCancel", url: "https://go.dev/doc/go1.21#context" },
    { label: "go.dev — Effective Go: context", url: "https://go.dev/doc/effective_go#context" },
  ],
};
