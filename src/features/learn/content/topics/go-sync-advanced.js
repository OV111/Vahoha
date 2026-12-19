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
  topicId: "go-sync-advanced",
  title: "Advanced sync: Once, Pool, and Map",
  mystery:
    "sync.Once runs a function exactly once across ALL goroutines — perfect for lazy singletons. sync.Pool recycles objects to reduce GC pressure. sync.Map is a map that doesn't need locks. Each solves a specific problem — but using them wrong makes things slower, not faster.",
  minutes: 15,
  lang: "go",
  requires: ["go-sync-basics","go-scheduler"],

  shortAnswer:
    "sync.Once guarantees exactly-once execution across goroutines — lazy init. sync.Pool recycles short-lived objects to reduce GC pressure in hot paths. sync.Map is a concurrent map optimized for read-heavy/write-rarely workloads — often slower than map+mutex for general use.",

  ideas: [
    { id: "sync-once", text: "sync.Once runs f exactly once across all goroutines — lazy singletons, config loading" },
    { id: "sync-pool", text: "sync.Pool recycles objects — reduces GC pressure for short-lived allocations" },
    { id: "sync-map", text: "sync.Map: concurrent map — read-heavy/write-rarely/stable keys optimization" },
    { id: "once-blocking", text: "Once.Do blocks other callers until f completes — thread-safe lazy init" },
    { id: "pool-measure", text: "Pool helps only in hot paths — measure first, adds complexity" },
    { id: "map-vs-mutex", text: "sync.Map vs map+mutex — sync.Map wins only for specific access patterns" },
  ],

  misconceptions: [
    {
      id: "once-anything",
      belief: "sync.Once is for any one-time operation",
      correction: "Once is for expensive initialization that must happen exactly once — lazy singletons, config. Not general 'run once' logic.",
    },
    {
      id: "pool-always",
      belief: "sync.Pool is always faster than allocating",
      correction: "Pool reduces GC pressure but adds complexity — for most cases, normal allocation is fine. Measure first.",
    },
    {
      id: "syncmap-better",
      belief: "sync.Map is always better for concurrent maps",
      correction: "sync.Map is slower for general use — optimized for read-heavy, write-rarely, stable keys. map+mutex often faster.",
    },
    {
      id: "once-copy",
      belief: "You can copy sync.Once by value",
      correction: "Once contains state — copying breaks the guarantee. Use pointer or embed carefully.",
    },
  ],

  sections: [
    {
      id: "once",
      title: "sync.Once: exactly-once initialization",
      simpler:
        "sync.Once is a 'do this exactly once' flag — the first goroutine to call Do runs the function, all others wait. Perfect for lazy singletons and expensive setup.",
      blocks: [
        text(
          "once-1",
          `**sync.Once**: runs a function exactly once across all goroutines:

\`\`\`go
var once sync.Once
var config *Config

func GetConfig() *Config {
    once.Do(func() {
        config = loadConfig() // expensive — runs once
    })
    return config
}
\`\`\`

**How it works**: first caller runs f, others BLOCK until f completes — then all get the result. Thread-safe lazy init.

**Common uses**:
- Lazy singleton initialization
- One-time config loading
- Expensive setup that must happen once
- Registering handlers/plugins

**vs sync.Mutex**: Once is simpler for 'run once' — no manual lock/unlock. But Once can't be reset — for reinitializable, use mutex+flag.

**Copy warning**: don't copy Once after use — contains internal state.`,
        ),
        code(
          "once-code",
          "go",
          `package main

import (
    "fmt"
    "sync"
)

var (
    once   sync.Once
    db     *DB
    dbErr  error
)

type DB struct{ name string }

func GetDB() (*DB, error) {
    once.Do(func() {
        db, dbErr = connectDB() // runs once, even under concurrency
    })
    return db, dbErr
}

func main() {
    var wg sync.WaitGroup
    for i := 0; i < 10; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            d, _ := GetDB() // all get same instance
            fmt.Println(d.name)
        }()
    }
    wg.Wait()
}`,
          "Once.Do runs f exactly once — other goroutines block until done",
        ),
        question(
          "once-q",
          "sync-once",
          "sync.Once guarantees…",
          {
            once: "Function runs exactly once across all goroutines — thread-safe lazy init",
            fast: "Fast init",
            parallel: "Parallel execution",
          },
          "once",
          "Once.Do runs f exactly once — first caller executes, others block until done. Perfect for lazy singletons.",
        ),
        question(
          "once-q2",
          "once-blocking",
          "What happens when multiple goroutines call once.Do simultaneously?",
          {
            block: "First runs f, others BLOCK until f completes — then all proceed",
            race: "Race condition",
            skip: "Others skip",
          },
          "block",
          "Once.Do blocks concurrent callers — only one runs f, others wait. After f completes, all return.",
        ),
      ],
    },
    {
      id: "pool-map",
      title: "sync.Pool and sync.Map",
      simpler:
        "sync.Pool is a recycling bin — objects go in, get reused instead of garbage collected. sync.Map is a map that doesn't need locks — but only wins for specific access patterns.",
      blocks: [
        text(
          "pool-1",
          `**sync.Pool**: recycles temporary objects to reduce GC pressure:

\`\`\`go
var bufPool = sync.Pool{
    New: func() any { return new(bytes.Buffer) },
}

func process(data []byte) {
    buf := bufPool.Get().(*bytes.Buffer) // get or create
    buf.Reset()                           // clear for reuse
    defer bufPool.Put(buf)                // return for reuse
    // ... use buf ...
}
\`\`\`

**When useful**: high-throughput short-lived objects — buffers, temporary structs, request-scoped processors. Reduces allocations → less GC pressure.

**When NOT**: most cases — normal allocation is fine. Pool adds complexity (Get/Put, type assertion, Reset). Measure first.

**sync.Map**: concurrent map optimized for read-heavy, write-rarely, stable keys:

\`\`\`go
var cache sync.Map // no mutex needed

cache.Store("key", value)
v, ok := cache.Load("key")
cache.LoadOrStore("key", value) // atomic get-or-set
\`\`\`

**vs map+mutex**: sync.Map is SLOWER for general use — optimized only for specific patterns (many reads, few writes, stable keys). For most concurrent maps, mutex is faster.`,
        ),
        code(
          "pool-code",
          "go",
          `package main

import (
    "bytes"
    "fmt"
    "sync"
)

var bufPool = sync.Pool{
    New: func() any { return new(bytes.Buffer) },
}

func process(data string) string {
    buf := bufPool.Get().(*bytes.Buffer)
    defer bufPool.Put(buf)
    buf.Reset()
    buf.WriteString(data)
    buf.WriteString(" processed")
    return buf.String()
}

func main() {
    fmt.Println(process("hello")) // "hello processed"
}`,
          "Pool recycles buffers — Get/Put pattern for hot paths",
        ),
        question(
          "pool-q",
          "sync-pool",
          "sync.Pool is useful for…",
          {
            gc: "High-throughput short-lived objects — reduces GC pressure",
            always: "Always faster",
            memory: "Less memory",
          },
          "gc",
          "Pool recycles objects between uses — for buffers/processors created and discarded rapidly. Measure first.",
        ),
        question(
          "syncmap-q",
          "map-vs-mutex",
          "sync.Map is best for…",
          {
            readonly: "Read-heavy, write-rarely, stable keys — no explicit locking",
            general: "All concurrent maps",
            writes: "Write-heavy",
          },
          "readonly",
          "sync.Map optimizes specific patterns — many reads, few writes, stable keys. For general use, map+mutex is faster.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Lazy one-time init — sync.Once for singletons, config",
      "High-throughput object reuse — sync.Pool for buffers in hot paths",
      "Read-heavy concurrent maps — sync.Map for caches with stable keys",
      "Measure before using Pool/Map — they add complexity",
    ],
    avoid: [
      "sync.Once for general 'run once' — it's for expensive init",
      "sync.Pool without measurement — normal allocation often fine",
      "sync.Map for general concurrent maps — map+mutex often faster",
      "Copying Once/Pool/Map after use — contains internal state",
    ],
  },

  explain: {
    prompt: "Explain when to use sync.Once, sync.Pool, and sync.Map.",
    modelAnswer:
      "sync.Once for exactly-once lazy initialization — singletons, config loading, expensive setup. sync.Pool for recycling short-lived objects in high-throughput paths — reduces GC pressure but measure first. sync.Map for concurrent maps with read-heavy/write-rarely/stable-key patterns — often slower than map+mutex for general use. Each solves a specific problem; using them wrong adds complexity without benefit.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-once",
      "sync-once",
      "sync.Once is for…",
      {
        lazyinit: "Exactly-once lazy init — singletons, config, expensive setup",
        parallel: "Parallel execution",
        fast: "Speed",
      },
      "lazyinit",
      "Once.Do runs f exactly once across goroutines — thread-safe lazy initialization.",
    ),
    reviewQuestion(
      "rq-pool",
      "sync-pool",
      "sync.Pool reduces…",
      {
        gc: "GC pressure — recycles short-lived objects in hot paths",
        memory: "Memory usage",
        speed: "Speed",
      },
      "gc",
      "Pool recycles allocations — useful for buffers/processors created and discarded rapidly. Measure first.",
    ),
    reviewQuestion(
      "rq-syncmap",
      "map-vs-mutex",
      "sync.Map is optimized for…",
      {
        readonly: "Read-heavy, write-rarely, stable keys",
        general: "All cases",
        writes: "Write-heavy",
      },
      "readonly",
      "sync.Map wins only for specific patterns — many reads, few writes, stable keys. map+mutex often faster.",
    ),
    reviewQuestion(
      "rq-onceblock",
      "once-blocking",
      "Concurrent once.Do calls…",
      {
        block: "First runs f, others block until done — then all proceed",
        race: "Race",
        skip: "Skip",
      },
      "block",
      "Once.Do blocks concurrent callers — one executes, others wait for completion.",
    ),
    reviewQuestion(
      "rq-pooluse",
      "sync-pool",
      "sync.Pool is useful when…",
      {
        hot: "High-throughput short-lived objects — buffers, temp structs",
        always: "Always",
        never: "Never",
      },
      "hot",
      "Pool helps hot paths with rapid allocation/discard — measure before adding complexity.",
    ),
    reviewQuestion(
      "rq-copy",
      "sync-once",
      "You should not copy sync.Once because…",
      {
        state: "It contains internal state — copying breaks the guarantee",
        slow: "Slow",
        illegal: "Illegal",
      },
      "state",
      "Once has internal state — copying after use breaks exactly-once guarantee.",
    ),
  ],

  summary: [
    "sync.Once: exactly-once lazy init — singletons, config, expensive setup.",
    "Once.Do blocks concurrent callers — first runs, others wait.",
    "sync.Pool: recycles short-lived objects — reduces GC in hot paths.",
    "Measure before Pool — normal allocation often fine.",
    "sync.Map: concurrent map for read-heavy/write-rarely/stable keys.",
    "map+mutex often faster than sync.Map for general use.",
    "Don't copy Once/Pool/Map after use — internal state.",
    "Each solves specific problem — wrong use adds complexity.",
  ],

  sources: [
    { label: "pkg.go.dev — sync.Once", url: "https://pkg.go.dev/sync#Once" },
    { label: "pkg.go.dev — sync.Pool", url: "https://pkg.go.dev/sync#Pool" },
    { label: "pkg.go.dev — sync.Map", url: "https://pkg.go.dev/sync#Map" },
    { label: "go.dev — Effective Go: concurrency", url: "https://go.dev/doc/effective_go#concurrency" },
    { label: "go.dev — Blog: sync.Pool", url: "https://go.dev/blog/sync-pool" },
  ],
};
