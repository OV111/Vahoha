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
  topicId: "go-maps",
  title: "Maps: hash tables and concurrency",
  mystery:
    "m := map[string]int{}; go func() { m[\"a\"] = 1 }(); go func() { m[\"b\"] = 2 }() — sometimes this panics with 'concurrent map writes', sometimes it silently corrupts. Reads seem safe though. Why are maps so fragile under goroutines?",
  minutes: 15,
  lang: "go",
  requires: ["go-basics", "go-slices"],

  shortAnswer:
    "Go maps are hash tables with O(1) average access — keys must be comparable, iteration order is random. Concurrent reads are safe, but ANY concurrent write (or read+write) can panic or corrupt. Protect with sync.Mutex or use sync.Map for specific read-heavy workloads.",

  ideas: [
    { id: "hash-impl", text: "Maps are hash tables — O(1) average get/set, unordered iteration, keys must be comparable" },
    { id: "comparable-keys", text: "Map keys must be comparable (==) — slices/maps can't be keys, arrays/structs of comparables can" },
    { id: "map-concurrency", text: "Concurrent reads OK; any concurrent write panics — 'concurrent map writes' or silent corruption" },
    { id: "map-mutex", text: "sync.Mutex protects map access — Lock around all reads AND writes" },
    { id: "sync-map", text: "sync.Map for read-heavy/write-rarely — optimized for concurrent access without explicit locks" },
    { id: "map-nil", text: "nil map reads OK (return zero), writes panic — make() required for writing" },
  ],

  misconceptions: [
    {
      id: "ordered-map",
      belief: "Go maps preserve insertion order",
      correction: "Iteration order is RANDOM — Go deliberately randomizes it. For ordered data, use a slice of keys or sort on iteration.",
    },
    {
      id: "reads-safe",
      belief: "Concurrent reads from a map are safe even during writes",
      correction: "Only concurrent READS are safe. ANY write concurrent with another read or write can panic — 'concurrent map read and map write'.",
    },
    {
      id: "nil-map-write",
      belief: "nil maps work like empty maps",
      correction: "Reading from nil map returns zero values, but WRITING panics — must make() first.",
    },
    {
      id: "syncmap-always",
      belief: "sync.Map is always better for concurrent maps",
      correction: "sync.Map is slower for general use — optimized for read-heavy, write-rarely, stable keys. Regular map+mutex is often better.",
    },
  ],

  sections: [
    {
      id: "impl",
      title: "How Go maps work",
      simpler:
        "A map is a library card catalog — the hash function computes which drawer (bucket) a key belongs in, so lookup is instant regardless of catalog size.",
      blocks: [
        text(
          "impl-1",
          `**Hash table**: keys hash to buckets — average O(1) get/set/delete. Worst case O(n) if many collisions, but Go's implementation handles it well.

**Key requirements**: keys must be **comparable** (support ==/!=) — strings, ints, pointers, structs/arrays of comparables. Slices, maps, funcs can't be keys.

**Value lookup**: \`v, ok := m[key]\` — ok=false if absent (also zero value returned). \`delete(m, key)\` removes. \`len(m)\` counts.

**Iteration**: \`for k, v := range m\` — RANDOM order, deliberately randomized each iteration to prevent depending on order.

**Growth**: maps grow automatically — no resize needed. Start small: \`make(map[K]V, hint)\` for known size.

**nil map**: \`var m map[string]int\` — reads return zero values, writes PANIC. \`make(map[string]int)\` creates usable map.`,
        ),
        code(
          "impl-code",
          "go",
          `package main

import "fmt"

func main() {
    m := make(map[string]int, 10) // hint capacity
    m["a"] = 1
    m["b"] = 2

    v, ok := m["a"]  // v=1, ok=true
    v2, ok2 := m["z"] // v2=0, ok2=false

    delete(m, "a")
    fmt.Println(len(m)) // 1

    for k, v := range m {
        fmt.Println(k, v) // random order!
    }
}`,
          "O(1) access, comparable keys, random iteration order",
        ),
        question(
          "hash-q",
          "hash-impl",
          "What makes map lookup O(1) on average?",
          {
            hash: "Hash function computes bucket directly — no scanning",
            sorted: "Keys are sorted",
            tree: "Binary search tree",
          },
          "hash",
          "Hash tables compute the bucket from the key hash — direct access without iterating. O(1) average, O(n) worst case on collisions.",
        ),
        question(
          "keys-q",
          "comparable-keys",
          "Which can be a map key?",
          {
            struct: "Struct of comparables — {Name string, Age int}",
            slice: "[]int — no, slices aren't comparable",
            map: "Another map — no",
          },
          "struct",
          "Keys must be comparable (== works). Slices/maps/funcs can't be keys (not comparable); structs/arrays of comparables can.",
        ),
      ],
    },
    {
      id: "concurrency",
      title: "Map concurrency: reads vs writes",
      simpler:
        "Map reads are like multiple people reading a book simultaneously — fine. Any write while others read is like someone tearing out pages — chaos. Go detects it and panics.",
      blocks: [
        text(
          "conc-1",
          `**The rule**: concurrent READS are safe. ANY concurrent write — write+write OR read+write — can panic or corrupt.

\`\`\`go
// SAFE: multiple goroutines reading
var m = map[string]int{"a": 1}
go func() { fmt.Println(m["a"]) }() // reads only
go func() { fmt.Println(m["b"]) }() // reads only

// UNSAFE: concurrent writes or read+write
m["c"] = 3 // while another goroutine reads → PANIC or corruption
\`\`\`

**Failure modes**:
- \`fatal error: concurrent map writes\` — detected, crashes
- \`fatal error: concurrent map read and map write\` — detected
- Silent corruption — rare but possible (torn buckets)

**Protection**: \`sync.Mutex\` around ALL access (reads AND writes):

\`\`\`go
var mu sync.Mutex
mu.Lock()
v := m[key] // read also needs lock!
mu.Unlock()
\`\`\`

**sync.Map**: specialized concurrent map — \`Load\`, \`Store\`, \`LoadOrStore\`, \`Range\`. Optimized for read-heavy, write-rarely, stable key sets. Slower than map+mutex for general use.`,
        ),
        code(
          "conc-code",
          "go",
          `package main

import (
    "fmt"
    "sync"
)

var (
    cache = map[string]int{}
    mu    sync.Mutex
)

func get(key string) int {
    mu.Lock()
    defer mu.Unlock()
    return cache[key] // read ALSO needs lock
}

func set(key string, val int) {
    mu.Lock()
    defer mu.Unlock()
    cache[key] = val
}

func main() {
    var wg sync.WaitGroup
    for i := 0; i < 100; i++ {
        wg.Add(2)
        go func(i int) { defer wg.Done(); set(fmt.Sprint(i), i) }(i)
        go func(i int) { defer wg.Done(); get(fmt.Sprint(i)) }(i)
    }
    wg.Wait()
}`,
          "ALL map access needs mutex — reads AND writes, not just writes",
        ),
        question(
          "conc-q",
          "map-concurrency",
          "Concurrent map reads with NO writes are…",
          {
            safe: "Safe — reads don't modify, no synchronization needed",
            unsafe: "Unsafe — need locks",
            panic: "Panics",
          },
          "safe",
          "Multiple concurrent reads are safe — Go maps handle it. The danger is ANY write concurrent with reads or other writes.",
        ),
        question(
          "lock-q",
          "map-mutex",
          "When accessing a shared map with mutex, you lock…",
          {
            all: "ALL access — reads AND writes (reads can race with writes)",
            writes: "Only writes",
            reads: "Only reads",
          },
          "all",
          "Reads must also lock — a read concurrent with a write can panic. Lock every map access when shared across goroutines.",
        ),
        question(
          "syncmap-q",
          "sync-map",
          "sync.Map is best for…",
          {
            readonly: "Read-heavy, write-rarely workloads with stable keys — no explicit locking",
            general: "All map use",
            writes: "Write-heavy workloads",
          },
          "readonly",
          "sync.Map optimizes for many reads, few writes, stable keys — like caches. For general use or write-heavy, map+mutex is faster.",
        ),
        realCase(
          "map-panic",
          "The cache that crashed under load",
          "A session cache used a plain map — worked in testing, crashed in production under concurrent requests.",
          "fatal error: concurrent map writes — service crashed repeatedly during traffic spikes.",
          "Multiple goroutines wrote to the map without synchronization — reads raced with writes.",
          "Wrapped ALL map access (reads AND writes) in sync.Mutex — no more panics. Later evaluated sync.Map for the read-heavy pattern.",
        ),
      ],
    },
    {
      id: "nil-empty",
      title: "nil maps and practical patterns",
      simpler:
        "A nil map is a map that was declared but never created — reading gives zero values, writing crashes. Always make() before writing.",
      blocks: [
        text(
          "nil-1",
          `**nil map**: \`var m map[string]int\` — declared but not created:

\`\`\`go
var m map[string]int
fmt.Println(m["a"])  // 0 — read OK (zero value)
m["a"] = 1           // PANIC — assignment to nil map!
\`\`\`

**make()**: \`m := make(map[string]int)\` or \`make(map[string]int, hint)\` — creates usable map. The hint preallocates for expected size.

**delete on missing key**: safe — no error, no panic.

**len(nil map)**: 0 — works fine.

**Map of slices**: \`map[string][]int\` — common pattern, append to slice values carefully (must reassign: \`m[k] = append(m[k], v)\`).

**Map as set**: \`map[T]struct{}\` — empty struct uses zero memory, idiomatic set implementation.`,
        ),
        code(
          "nil-code",
          "go",
          `package main

import "fmt"

func main() {
    var m map[string]int // nil
    fmt.Println(len(m))  // 0 — OK
    fmt.Println(m["x"])  // 0 — OK, zero value
    // m["x"] = 1        // PANIC!

    m = make(map[string]int) // now usable
    m["x"] = 1

    // Set pattern — zero memory values
    set := map[string]struct{}{}
    set["a"] = struct{}{}
    _, exists := set["a"] // true
    delete(set, "a")
}`,
          "nil map reads OK, writes panic — make() required; struct{} for sets",
        ),
        question(
          "nilmap-q",
          "map-nil",
          "var m map[string]int; m[\"a\"] = 1 does what?",
          {
            panic: "Panics — assignment to nil map",
            works: "Works fine",
            error: "Returns error",
          },
          "panic",
          "Writing to nil map panics — must make() first. Reads are safe (return zero values).",
        ),
        question(
          "set-q",
          "map-nil",
          "map[string]struct{} is used as…",
          {
            set: "A set — struct{} values use zero memory",
            list: "A list",
            cache: "A cache",
          },
          "set",
          "map[T]struct{} is the idiomatic set — presence of key = membership, struct{} value takes no space.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Key-value lookups — O(1) average access",
      "Sets — map[T]struct{} for membership testing",
      "Concurrent read-only access — safe without locks",
      "Shared mutable maps — mutex or sync.Map",
    ],
    avoid: [
      "Relying on iteration order — it's random by design",
      "Writing to nil maps — make() first",
      "Unprotected concurrent writes — panic or corruption",
      "sync.Map for general use — map+mutex often faster",
    ],
  },

  explain: {
    prompt: "Explain the concurrent map access rules in Go.",
    modelAnswer:
      "Concurrent reads from a map are safe — Go's implementation handles them. ANY write concurrent with another read or write can panic ('concurrent map writes' or 'concurrent map read and map write') or silently corrupt. The safe pattern is sync.Mutex around ALL access including reads. sync.Map is a specialized alternative for read-heavy, write-rarely, stable-key workloads.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-hash",
      "hash-impl",
      "Map lookup is O(1) because…",
      {
        hash: "Hash function computes bucket directly — no iteration",
        sorted: "Keys are sorted",
        array: "Linear array scan",
      },
      "hash",
      "Hash tables compute the bucket from key hash — direct access, O(1) average.",
    ),
    reviewQuestion(
      "rq-keys",
      "comparable-keys",
      "Valid map keys must be…",
      {
        comparable: "Comparable (== works) — slices/maps/funcs excluded",
        any: "Any type",
        string: "Only strings",
      },
      "comparable",
      "Keys need ==/!= — strings, ints, pointers, structs of comparables OK; slices/maps/funcs not.",
    ),
    reviewQuestion(
      "rq-order",
      "hash-impl",
      "Map iteration order is…",
      {
        random: "Random — deliberately randomized each iteration",
        sorted: "Sorted",
        insertion: "Insertion order",
      },
      "random",
      "Go randomizes map iteration to prevent order dependencies — sort keys if you need order.",
    ),
    reviewQuestion(
      "rq-conc",
      "map-concurrency",
      "Concurrent map reads with no writes are…",
      {
        safe: "Safe — reads don't need synchronization",
        unsafe: "Unsafe — need locks",
        panic: "Panics",
      },
      "safe",
      "Multiple readers are safe; ANY concurrent write (with read or write) can panic.",
    ),
    reviewQuestion(
      "rq-mutex",
      "map-mutex",
      "With mutex-protected shared map, lock…",
      {
        all: "All access — reads AND writes",
        writes: "Only writes",
        reads: "Only reads",
      },
      "all",
      "Reads can race with writes — lock every map access when shared across goroutines.",
    ),
    reviewQuestion(
      "rq-syncmap",
      "sync-map",
      "sync.Map is best for…",
      {
        readonly: "Read-heavy, write-rarely, stable keys",
        general: "All cases",
        writes: "Write-heavy",
      },
      "readonly",
      "sync.Map optimizes read-heavy/write-rare workloads — map+mutex is better for general use.",
    ),
  ],

  summary: [
    "Maps are hash tables — O(1) average access, keys must be comparable.",
    "Iteration order is random — deliberately randomized, sort if needed.",
    "Concurrent reads safe; ANY concurrent write can panic — lock ALL access.",
    "sync.Mutex around every map operation when shared across goroutines.",
    "sync.Map for read-heavy/write-rarely/stable-keys — not general use.",
    "nil map: reads OK, writes panic — make() required.",
    "map[T]struct{} is the idiomatic set — zero-memory values.",
    "Map of slices: m[k] = append(m[k], v) — must reassign.",
  ],

  sources: [
    { label: "go.dev — Map types", url: "https://go.dev/ref/spec#Map_types" },
    { label: "go.dev — Effective Go: maps", url: "https://go.dev/doc/effective_go#maps" },
    { label: "pkg.go.dev — sync.Map", url: "https://pkg.go.dev/sync#Map" },
    { label: "go.dev — Blog: maps in Go", url: "https://go.dev/blog/maps" },
    { label: "go.dev — Go blog: understanding real-world Go concurrency bugs", url: "https://go.dev/blog/race" },
  ],
};
