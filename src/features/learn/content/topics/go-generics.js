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
  topicId: "go-generics",
  title: "Generics, iterators, context, and advanced sync",
  mystery:
    "Go resisted generics for a decade — 'we don't need them' was the official line. Then Go 1.18 shipped type parameters and the community split. Meanwhile range-over-func (Go 1.23) lets you write for x := range seq — something that looked impossible. What changed, and why were they so cautious?",
  minutes: 30,
  lang: "go",
  requires: ["go-stdlib", "go-concurrency", "go-sync-primitives"],

  shortAnswer:
    "Go 1.18 added type parameters for generic functions/types with constraints (comparable, ~int|~string). Go 1.23 added iter.Seq for range-over-func iteration. context.Context propagates cancellation; sync.Once, sync.Pool, sync.Map, and functional options solve common patterns.",

  ideas: [
    { id: "type-params", text: "Type parameters [T any] make functions/types work with multiple types — constraints limit what's allowed" },
    { id: "constraints", text: "Constraints like comparable, ~int|~string restrict type params — interface satisfaction" },
    { id: "iter-seq", text: "iter.Seq[T] is func(yield func(T) bool) — range-over-func lets you iterate custom sequences" },
    { id: "context-prop", text: "context.Context propagates cancellation/deadlines through call chains — first param, never in structs" },
    { id: "sync-advanced", text: "sync.Once runs once ever, sync.Pool reuses objects, sync.Map is a concurrent map — specialized sync tools" },
    { id: "func-options", text: "Functional options pattern: variadic option funcs configure structs without breaking API" },
  ],

  misconceptions: [
    {
      id: "generics-everything",
      belief: "Generics replace all interfaces and type assertions",
      correction: "Generics are for when the same logic works on many types. Interfaces still handle polymorphism; generics add compile-time type safety for algorithms.",
    },
    {
      id: "ctx-in-struct",
      belief: "Store context.Context in structs for convenience",
      correction: "Context should be passed as first param, not stored — storing it makes lifetime/cancellation unclear and is an anti-pattern.",
    },
    {
      id: "once-for-init",
      belief: "sync.Once is for any one-time initialization",
      correction: "Once is for expensive init that must happen exactly once across goroutines — lazy singletons, config loading. Not for general 'run once' logic.",
    },
    {
      id: "pool-always",
      belief: "sync.Pool is always faster than allocating",
      correction: "Pool reduces GC pressure for short-lived objects but adds complexity — measure first. For most cases, normal allocation is fine.",
    },
  ],

  sections: [
    {
      id: "generics",
      title: "Generics: type parameters and constraints",
      simpler:
        "Generics are like a universal remote — one function that works with any type you specify, checked at compile time instead of runtime.",
      blocks: [
        text(
          "gen-1",
          `**Type parameters** (Go 1.18+): functions and types can declare type parameters:

\`\`\`go
func Max[T constraints.Ordered](a, b T) T {
    if a > b { return a }
    return b
}

Max(1, 2)        // int
Max("a", "b")    // string — same function!
\`\`\`

**Constraints** limit what types are allowed — \`constraints.Ordered\` (numbers + strings), \`comparable\` (==/!=), or custom unions like \`~int|~string\`. The \`~\` includes types with that underlying type.

**When to use**: generic algorithms (maps, filters, min/max), generic data structures (List[T], Set[T]). **When not**: simple cases work fine with interfaces — generics add complexity, don't use them everywhere.

**Type inference**: often you don't specify [T] — the compiler infers from arguments. \`Max(1,2)\` infers T=int.`,
        ),
        code(
          "gen-code",
          "go",
          `package main

import "constraints"

func Map[T, R any](slice []T, fn func(T) R) []R {
    result := make([]R, len(slice))
    for i, v := range slice {
        result[i] = fn(v)
    }
    return result
}

func main() {
    nums := []int{1, 2, 3}
    doubled := Map(nums, func(n int) int { return n * 2 })
    // doubled: []int{2,4,6} — types inferred
}`,
          "Generics let Map work on any slice type with any transform",
        ),
        question(
          "gen-q",
          "type-params",
          "What problem do Go generics solve that interfaces couldn't?",
          {
            compiletime: "Compile-time type safety for algorithms — Max[int] vs Max[interface{}] with runtime assertions",
            speed: "They're faster",
            required: "Interfaces don't work",
          },
          "compiletime",
          "Generics give you type-safe algorithms — the compiler knows T's type, no interface{} boxing or runtime type assertions needed.",
        ),
        question(
          "constraint-q",
          "constraints",
          "What does ~int|~string as a constraint mean?",
          {
            tilde: "Types whose underlying type is int or string — includes named types like type Age int",
            exact: "Only exactly int or string",
            either: "Either int or string at runtime",
          },
          "tilde",
          "The ~ tilde includes all types with that underlying type — type Age int satisfies ~int. Without ~, only the exact type matches.",
        ),
      ],
    },
    {
      id: "iterators",
      title: "Iterators: iter.Seq and range-over-func",
      simpler:
        "An iterator is a function that hands you items one at a time — like a vending machine that gives you chips until you say stop, instead of dumping the whole bag.",
      blocks: [
        text(
          "iter-1",
          `**iter.Seq[T]** (Go 1.23+): \`func(yield func(T) bool)\` — a function that calls yield for each element. Return false from yield to stop early.

\`\`\`go
func Countdown(n int) iter.Seq[int] {
    return func(yield func(int) bool) {
        for i := n; i > 0; i-- {
            if !yield(i) { return } // stopped early
        }
    }
}

for i := range Countdown(5) { // range-over-func!
    fmt.Println(i) // 5 4 3 2 1
}
\`\`\`

**Why it matters**: custom iteration without implementing the full Iterator interface — functions ARE iterators. Works with \`slices.Collect\`, \`maps.All\`, stdlib functions accepting iter.Seq.

**iter.Seq2[K,V]**: for key-value pairs — \`func(yield func(K, V) bool)\`.

**Pull vs push**: iter.Seq is push-based (iterator pushes to yield) — simpler than pull-based iterators but can't be paused/resumed mid-element.`,
        ),
        code(
          "iter-code",
          "go",
          `package main

import (
    "fmt"
    "iter"
)

func Filter[T any](seq iter.Seq[T], pred func(T) bool) iter.Seq[T] {
    return func(yield func(T) bool) {
        for v := range seq {
            if pred(v) && !yield(v) {
                return
            }
        }
    }
}

func main() {
    evens := Filter(slices.Values([]int{1,2,3,4,5}),
        func(n int) bool { return n%2 == 0 })
    for v := range evens {
        fmt.Println(v) // 2 4
    }
}`,
          "iter.Seq functions compose — Filter wraps any sequence",
        ),
        question(
          "iter-q",
          "iter-seq",
          "What is iter.Seq[T]?",
          {
            seqfunc: "func(yield func(T) bool) — a function that yields each element; returning false stops iteration",
            interface: "An interface with Next() method",
            channel: "A channel of T",
          },
          "seqfunc",
          "iter.Seq is a function type — the iterator calls yield for each element. range-over-func (Go 1.23) lets you iterate it directly with for-range.",
        ),
        question(
          "iter-q2",
          "iter-seq",
          "How do you stop iterating a custom sequence early?",
          {
            returnfalse: "Return false from yield — the iterator sees it and stops",
            break: "break exits the range loop",
            panic: "Panic to stop",
          },
          "returnfalse",
          "yield returns bool — return false signals 'stop'. The iterator checks !yield(v) and returns early. break in range-over-func also works.",
        ),
      ],
    },
    {
      id: "context-sync",
      title: "Context propagation and advanced sync",
      simpler:
        "context.Context is a 'stop' button passed down the call chain. sync.Once is a 'do this exactly once' flag. sync.Pool is a recycled object bin. sync.Map is a map that doesn't need locks.",
      blocks: [
        text(
          "ctx-sync-1",
          `**Context propagation**: pass ctx as first param through every call — when parent cancels, children know:

\`\`\`go
func HandleRequest(w http.ResponseWriter, r *http.Request) {
    ctx := r.Context() // request-scoped — canceled on disconnect
    result, err := fetchUser(ctx, userID) // propagates cancellation
}

func fetchUser(ctx context.Context, id string) (*User, error) {
    select {
    case <-ctx.Done():
        return nil, ctx.Err()
    case u := <-db.Query(ctx, id):
        return u, nil
    }
}
\`\`\`

**sync.Once**: runs a function exactly once across all goroutines — lazy init:

\`\`\`go
var once sync.Once
var config *Config

func GetConfig() *Config {
    once.Do(func() { config = loadConfig() })
    return config
}
\`\`\`

**sync.Pool**: reuse temporary objects to reduce GC pressure — for high-throughput buffers:

\`\`\`go
var bufPool = sync.Pool{New: func() any { return new(bytes.Buffer) }}
buf := bufPool.Get().(*bytes.Buffer)
defer bufPool.Put(buf) // return for reuse
\`\`\`

**sync.Map**: concurrent map optimized for read-heavy, write-rarely workloads — keys stable, values updated. Prefer regular map+mutex unless profiling shows contention.

**Functional options**: variadic option funcs for flexible constructors:

\`\`\`go
type Server struct { addr string; timeout time.Duration }
type Option func(*Server)
func WithTimeout(d time.Duration) Option {
    return func(s *Server) { s.timeout = d }
}
func NewServer(addr string, opts ...Option) *Server {
    s := &Server{addr: addr, timeout: 30*time.Second}
    for _, opt := range opts { opt(s) }
    return s
}
// NewServer(":8080", WithTimeout(5*time.Second))
\`\`\``,
        ),
        code(
          "ctx-code",
          "go",
          `package main

import (
    "context"
    "fmt"
    "sync"
    "time"
)

var once sync.Once
var instance *Service

type Service struct{ name string }

func GetService() *Service {
    once.Do(func() {
        instance = &Service{name: "singleton"}
    })
    return instance
}

func main() {
    ctx, cancel := context.WithTimeout(context.Background(), 100*time.Millisecond)
    defer cancel()
    <-ctx.Done()
    fmt.Println(ctx.Err()) // context deadline exceeded
}`,
          "Context cancels through call chains; Once guarantees single init",
        ),
        question(
          "ctx-q",
          "context-prop",
          "Why pass context as the first parameter?",
          {
            convention: "Convention — it's request-scoped metadata that must flow through every call",
            required: "Go requires it",
            speed: "It's faster",
          },
          "convention",
          "Context carries cancellation/deadlines/values — passing it first makes the dependency explicit and ensures it propagates through the entire call chain.",
        ),
        question(
          "once-q",
          "sync-advanced",
          "sync.Once guarantees…",
          {
            once: "The function runs exactly once across all goroutines — thread-safe lazy init",
            fast: "Fast initialization",
            parallel: "Parallel execution",
          },
          "once",
          "Once.Do runs f exactly once — other callers block until it completes. For lazy singletons, config loading, expensive setup.",
        ),
        question(
          "pool-q",
          "sync-advanced",
          "When is sync.Pool useful?",
          {
            gc: "High-throughput short-lived objects — reduces GC pressure by reusing allocations",
            always: "Always — it's always faster",
            memory: "Reducing memory usage",
          },
          "gc",
          "Pool recycles objects between uses — for buffers/processors created and discarded rapidly. Measure first; normal allocation is fine for most cases.",
        ),
        question(
          "options-q",
          "func-options",
          "The functional options pattern solves what problem?",
          {
            flexible: "Flexible configuration without breaking API — variadic options, defaults, no constructor explosion",
            speed: "Faster construction",
            memory: "Less memory",
          },
          "flexible",
          "Options let callers configure selectively — NewServer(addr, WithTimeout(5s)) — without a constructor for every combination or breaking changes when adding options.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Generic algorithms on multiple types — generics",
      "Custom iteration — iter.Seq and range-over-func (Go 1.23+)",
      "Request-scoped cancellation — context.Context through call chains",
      "Lazy one-time init — sync.Once",
      "Reducing GC pressure — sync.Pool for hot paths",
      "Flexible configuration — functional options pattern",
    ],
    avoid: [
      "Generics for simple cases — interfaces suffice",
      "Storing context in structs — pass as first param",
      "sync.Map without profiling — regular map+mutex is often better",
      "sync.Pool without measurement — adds complexity",
    ],
  },

  explain: {
    prompt: "Explain the functional options pattern and when to use it.",
    modelAnswer:
      "Functional options are variadic functions that configure a struct — NewServer(addr, WithTimeout(5s), WithTLS(cert)). Each option is a func(*Server) that sets one field. This gives flexible configuration without constructor explosion (NewServerWithTimeoutAndTLS...) or breaking API changes when adding options. Use it for constructors with multiple optional settings — servers, clients, builders.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-generics",
      "type-params",
      "Go generics provide…",
      {
        typesafe: "Compile-time type-safe algorithms — [T any] works on multiple types",
        dynamic: "Runtime type selection",
        fast: "Faster execution",
      },
      "typesafe",
      "Type parameters let functions/types work on any type with compile-time safety — no interface{} boxing or runtime assertions.",
    ),
    reviewQuestion(
      "rq-iter",
      "iter-seq",
      "iter.Seq[T] is…",
      {
        seqfunc: "func(yield func(T) bool) — yields elements; range-over-func iterates it",
        channel: "A channel",
        interface: "An interface with Next()",
      },
      "seqfunc",
      "iter.Seq is a function type — the iterator calls yield per element; for-range works directly (Go 1.23+).",
    ),
    reviewQuestion(
      "rq-context",
      "context-prop",
      "context.Context should be…",
      {
        first: "Passed as first param through call chains — never stored in structs",
        stored: "Stored in structs",
        global: "Global variable",
      },
      "first",
      "Context is request-scoped — pass explicitly as first param so cancellation propagates through every call.",
    ),
    reviewQuestion(
      "rq-once",
      "sync-advanced",
      "sync.Once is for…",
      {
        lazyinit: "Lazy one-time initialization across goroutines — runs exactly once",
        parallel: "Parallel execution",
        fast: "Speeding up init",
      },
      "lazyinit",
      "Once.Do runs f exactly once — thread-safe lazy singletons and expensive setup.",
    ),
    reviewQuestion(
      "rq-pool",
      "sync-advanced",
      "sync.Pool reduces…",
      {
        gc: "GC pressure — reuses short-lived objects in high-throughput paths",
        memory: "Memory usage",
        speed: "Execution speed",
      },
      "gc",
      "Pool recycles allocations — useful for buffers/processors created and discarded rapidly. Measure before using.",
    ),
    reviewQuestion(
      "rq-options",
      "func-options",
      "Functional options pattern…",
      {
        flexible: "Variadic option funcs configure structs — flexible API without breaking changes",
        required: "Required for all constructors",
        fast: "Faster construction",
      },
      "flexible",
      "Options give selective configuration — NewServer(addr, WithTimeout(5s)) — no constructor explosion or API breaks.",
    ),
  ],

  summary: [
    "Generics (Go 1.18+): type parameters [T any] with constraints — compile-time type safety for algorithms.",
    "Constraints: comparable, constraints.Ordered, ~int|~string — ~ includes underlying types.",
    "iter.Seq[T] (Go 1.23+): func(yield func(T) bool) — range-over-func iterates custom sequences.",
    "Type inference often eliminates explicit [T] — Max(1,2) infers int.",
    "context.Context: first param, propagates cancellation — never store in structs.",
    "sync.Once: exactly-once lazy init; sync.Pool: object reuse for GC pressure.",
    "sync.Map: concurrent map for read-heavy/write-rarely — profile before using.",
    "Functional options: variadic option funcs — flexible config without API breaks.",
  ],

  sources: [
    { label: "go.dev — Generics tutorial", url: "https://go.dev/doc/tutorial/generics" },
    { label: "go.dev — Type parameters proposal", url: "https://go.googlesource.com/proposal/+/refs/heads/master/design/43651-type-parameters.md" },
    { label: "go.dev — range-over-func (Go 1.23)", url: "https://go.dev/doc/go1.23#range-over-func" },
    { label: "pkg.go.dev — iter package", url: "https://pkg.go.dev/iter" },
    { label: "go.dev — context package", url: "https://pkg.go.dev/context" },
    { label: "pkg.go.dev — sync package", url: "https://pkg.go.dev/sync" },
    { label: "go.dev — Dave Cheney: functional options", url: "https://dave.cheney.net/2014/10/17/functional-options-for-friendly-apis" },
    { label: "go.dev — sync.Pool docs", url: "https://pkg.go.dev/sync#Pool" },
  ],
};
