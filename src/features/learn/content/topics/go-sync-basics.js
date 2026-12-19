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
  topicId: "go-sync-basics",
  title: "sync basics: Mutex, WaitGroup, and the race detector",
  mystery:
    "Two goroutines increment the same counter 1 million times each. The result is 1,437,221 — not 2,000,000. No errors, no panics, just silently wrong. What happened, and how does one flag catch every occurrence?",
  minutes: 20,
  lang: "go",
  requires: ["go-concurrency"],

  shortAnswer:
    "sync.Mutex serializes access to shared state; sync.WaitGroup coordinates 'wait for N goroutines'. The race detector (go test -race) instruments the binary to catch unsynchronized concurrent access at runtime — it found that counter bug because two goroutines read-modify-write the same memory without a lock.",

  ideas: [
    { id: "race-condition", text: "A race condition is unsynchronized concurrent access where the result depends on timing — silent wrong answers" },
    { id: "mutex", text: "sync.Mutex serializes access — Lock/Unlock around shared state" },
    { id: "waitgroup", text: "sync.WaitGroup waits for a known set of goroutines — Add before go, Done when finished, Wait blocks" },
    { id: "race-detector", text: "go test -race runs with the race detector — catches data races at runtime" },
    { id: "deadlock", text: "Deadlocks happen when goroutines wait on each other forever — mutexes and channels both can cause them" },
    { id: "prefer-channels", text: "Channels coordinate by communicating; mutexes protect shared state — choose per situation" },
  ],

  misconceptions: [
    {
      id: "atomic-enough",
      belief: "Go's atomicity means increments are safe",
      correction: "i++ is read-modify-write — two goroutines can interleave and lose updates. 'Atomic' in Go refers to specific operations, not general safety.",
    },
    {
      id: "mutex-copy",
      belief: "You can copy a Mutex by value",
      correction: "Copying a Mutex copies its locked state — always use *Mutex or embed sync.Mutex and never copy the struct containing it.",
    },
    {
      id: "race-no-race",
      belief: "If it doesn't crash, there's no race",
      correction: "Races produce silent corruption — wrong counts, corrupted maps. go test -race is the only reliable detector.",
    },
    {
      id: "waitgroup-inside",
      belief: "wg.Wait() inside a worker goroutine works",
      correction: "Wait must be called from outside the goroutines being waited on — waiting inside deadlocks.",
    },
  ],

  sections: [
    {
      id: "races",
      title: "What a race condition actually is",
      simpler:
        "Two people editing the same spreadsheet cell at once — each reads the old value, adds their change, writes back. One edit vanishes, and neither knows.",
      blocks: [
        text(
          "race-1",
          `A **data race**: two goroutines access the same memory, at least one writes, and there's no synchronization — the result depends on scheduling.

\`i++\` looks atomic but is three steps: read i, add 1, write i. Interleave two goroutines and both read the same value — one increment is lost.

**Silent corruption**: races don't crash. Maps get corrupted entries, counters lose updates, flags read torn values. The bug appears only under load or specific timing — often in production, never in tests.

**The detector**: \`go test -race\` compiles with instrumentation that tracks happens-before relationships. When two unsynchronized accesses collide, it reports the exact goroutines and stack traces — the only reliable way to find races.`,
        ),
        code(
          "race-code",
          "go",
          `package main

import (
    "fmt"
    "sync"
)

func main() {
    var counter int
    var wg sync.WaitGroup
    for i := 0; i < 2; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            for j := 0; j < 100000; j++ {
                counter++ // RACE — read-modify-write, unsynchronized
            }
        }()
    }
    wg.Wait()
    fmt.Println(counter) // ~142312, not 200000
}`,
          "counter++ is not atomic — two goroutines interleave read/add/write",
        ),
        question(
          "race-q",
          "race-condition",
          "Why does counter++ lose updates under goroutines?",
          {
            interleave: "It's read-add-write — goroutines interleave and overwrite each other's results",
            atomic: "++ isn't supported in Go",
            overflow: "The counter overflows",
          },
          "interleave",
          "i++ compiles to load, add, store. Two goroutines can both load the same value, both add, and store — one increment lost. No atomicity without synchronization.",
        ),
        question(
          "race-q2",
          "race-detector",
          "How do you reliably find data races?",
          {
            flag: "go test -race — the detector instruments and reports unsynchronized access",
            review: "Read the code carefully",
            crash: "Wait for production crashes",
          },
          "flag",
          "Races are timing-dependent and silent. The race detector instruments memory access to track happens-before — it's the only reliable finder.",
        ),
      ],
    },
    {
      id: "mutex-wg",
      title: "Mutex and WaitGroup",
      simpler:
        "A mutex is a bathroom key — one person at a time. A WaitGroup is a headcount — 'wait until all 5 guests have arrived'.",
      blocks: [
        text(
          "sync-1",
          `**sync.Mutex**: \`Lock()\` acquires exclusive access, \`Unlock()\` releases. Protect shared state:

\`\`\`go
var mu sync.Mutex
var counter int

go func() {
    mu.Lock()
    counter++
    mu.Unlock()
}()
\`\`\`

Use \`defer mu.Unlock()\` so panics don't leave it locked. For read-heavy workloads, \`sync.RWMutex\` allows concurrent readers with exclusive writers.

**sync.WaitGroup**: coordinate 'wait for N goroutines':

\`\`\`go
var wg sync.WaitGroup
for i := 0; i < 10; i++ {
    wg.Add(1)          // before starting
    go func() {
        defer wg.Done() // when finished
        work()
    }()
}
wg.Wait()              // blocks until count is 0
\`\`\`

**Rules**: Add before go (not inside), Done exactly once per Add, Wait from outside the workers.`,
        ),
        code(
          "sync-code",
          "go",
          `package main

import (
    "fmt"
    "sync"
)

func main() {
    var mu sync.Mutex
    var counter int
    var wg sync.WaitGroup

    for i := 0; i < 2; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            for j := 0; j < 100000; j++ {
                mu.Lock()
                counter++
                mu.Unlock()
            }
        }()
    }
    wg.Wait()
    fmt.Println(counter) // 200000 — correct
}`,
          "Mutex serializes the increments; WaitGroup waits for both goroutines",
        ),
        compare(
          "mutex-vs-channel",
          `var mu sync.Mutex
mu.Lock()
shared++      // protect shared state
mu.Unlock()`,
          `ch := make(chan int, 1)
ch <- shared + 1  // send through channel
shared = <-ch     // awkward but works`,
          "Mutexes protect shared state directly; channels coordinate by communicating. For simple counters mutexes are clearer; for pipelines channels are idiomatic.",
        ),
        question(
          "mutex-q",
          "mutex",
          "Why defer mu.Unlock() instead of calling it at the end?",
          {
            panic: "If the code panics, Unlock still runs — a locked mutex deadlocks everyone",
            style: "It's just cleaner",
            speed: "It's faster",
          },
          "panic",
          "defer guarantees Unlock on panic — otherwise the mutex stays locked and every other goroutine blocks forever (deadlock).",
        ),
        question(
          "wg-q",
          "waitgroup",
          "Where should wg.Add(1) be called?",
          {
            before: "Before go func() — Add inside the goroutine races with Wait",
            inside: "Inside the goroutine",
            after: "After the work",
          },
          "before",
          "Add must happen before the goroutine starts and before Wait can return. Calling Add inside races — Wait may see counter at 0 and return early.",
        ),
        realCase(
          "mutex-forget",
          "The checkout counter that undercounted",
          "A payment service counted completed transactions in a shared int — multiple goroutines incremented it during batch processing.",
          "The daily total was consistently ~15% low; reconciliation flagged thousands in missing transactions.",
          "counter++ without a mutex — read-modify-write races lost increments under load.",
          "Wrapped the increment in sync.Mutex and ran the service with -race in CI — counter now exact and any future race fails the build.",
        ),
      ],
    },
    {
      id: "detector",
      title: "The race detector in practice",
      simpler:
        "The race detector is a smoke alarm for concurrency bugs — it doesn't prevent fires, it tells you exactly where the smoke is.",
      blocks: [
        text(
          "detector-1",
          `\`go test -race\` recompiles your test binary with race instrumentation:

- Tracks every memory access and every goroutine's happens-before edges
- Reports when two goroutines access the same address without synchronization, at least one writing
- Shows both stack traces — you see exactly which goroutines collided

**What it catches**: unsynchronized map writes, counter races, struct field races, channel misuse that manifests as races.

**What it doesn't**: deadlocks (different tool — timeout + goroutine dumps), logic races that don't share memory, races in code paths tests don't hit.

**Cost**: 5-10x slower, more memory — run it in CI and targeted tests, not as your only test mode.

**Beyond tests**: \`go run -race .\` or build with \`-race\` for binaries — catches races in actual execution paths.`,
        ),
        code(
          "detector-code",
          "go",
          `// detector_test.go
package main

import (
    "sync"
    "testing"
)

func TestCounter(t *testing.T) {
    var counter int
    var wg sync.WaitGroup
    for i := 0; i < 10; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            counter++ // RACE DETECTED here
        }()
    }
    wg.Wait()
}`,
          "go test -race reports: WARNING: DATA RACE with both goroutine stacks",
        ),
        question(
          "detector-q",
          "race-detector",
          "Why does -race slow tests down 5-10x?",
          {
            instrument: "It instruments every memory access to track happens-before edges",
            serial: "It runs tests serially",
            sleep: "It adds artificial delays",
          },
          "instrument",
          "The detector wraps every memory access with tracking metadata — the overhead is the price of finding races automatically.",
        ),
        question(
          "detector-q2",
          "deadlock",
          "The race detector found nothing but production hangs — what's it missing?",
          {
            deadlock: "Deadlocks — use timeouts and goroutine dumps to find those",
            broken: "The detector is broken",
            impossible: "Deadlocks can't happen in Go",
          },
          "deadlock",
          "Race detector catches data races, not deadlocks. For hangs, use context timeouts and runtime.Stack dumps to see where goroutines are blocked.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Protecting shared state across goroutines",
      "Waiting for a known set of concurrent tasks",
      "Verifying concurrent code is race-free in CI",
    ],
    avoid: [
      "As a substitute for channels — prefer communication for coordination",
      "Copying structs containing Mutexes",
    ],
  },

  explain: {
    prompt: "Explain the difference between sync.Mutex and sync.WaitGroup.",
    modelAnswer:
      "Mutex protects shared state — Lock before accessing, Unlock after, serializing access to prevent races. WaitGroup coordinates goroutine completion — Add before starting, Done when finished, Wait blocks until all are done. Mutex is about 'don't touch this at the same time'; WaitGroup is about 'wait until everyone's finished'.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-race",
      "race-condition",
      "A data race is…",
      {
        unsync: "Unsynchronized concurrent access where at least one writes — result depends on timing",
        crash: "Any concurrent access that crashes",
        deadlock: "Two goroutines waiting forever",
      },
      "unsync",
      "Race = shared memory + concurrent access + no sync + at least one write = silent corruption.",
    ),
    reviewQuestion(
      "rq-mutex",
      "mutex",
      "The correct mutex pattern is…",
      {
        defer: "mu.Lock(); defer mu.Unlock() — guarantees unlock even on panic",
        end: "mu.Lock() ... mu.Unlock() at the end",
        once: "Lock once at startup",
      },
      "defer",
      "defer mu.Unlock() releases on panic — manual Unlock at the end deadlocks if the code panics.",
    ),
    reviewQuestion(
      "rq-wg",
      "waitgroup",
      "WaitGroup usage order is…",
      {
        addfirst: "Add(1) before go func, Done() inside, Wait() outside",
        inside: "Add inside the goroutine",
        waitinside: "Wait inside each worker",
      },
      "addfirst",
      "Add before starting the goroutine, Done when it finishes, Wait from the coordinator — never wait inside workers.",
    ),
    reviewQuestion(
      "rq-detector",
      "race-detector",
      "go test -race catches…",
      {
        races: "Data races — unsynchronized memory access between goroutines",
        deadlocks: "Deadlocks",
        panics: "All panics",
      },
      "races",
      "The race detector instruments memory access for happens-before tracking — it finds races, not deadlocks.",
    ),
    reviewQuestion(
      "rq-copy",
      "mutex",
      "You should never copy a struct containing a Mutex because…",
      {
        state: "The copy duplicates the locked state — two 'mutexes' that don't actually synchronize",
        slow: "It's slower",
        illegal: "It's a compile error",
      },
      "state",
      "Copying a Mutex copies its internal state — the copy doesn't protect anything and go vet flags it.",
    ),
    reviewQuestion(
      "rq-ci",
      "race-detector",
      "Where should -race run?",
      {
        ci: "CI and targeted tests — 5-10x slower, not for every run",
        never: "Never — it's broken",
        always: "Every test run always",
      },
      "ci",
      "The detector is expensive — run it in CI and on concurrency-heavy tests, not as your only mode.",
    ),
  ],

  summary: [
    "Data races are unsynchronized concurrent access — silent wrong answers, not crashes.",
    "i++ is read-modify-write — not atomic without synchronization.",
    "sync.Mutex serializes shared state; defer Unlock() for panic safety.",
    "sync.WaitGroup waits for N goroutines — Add before go, Done inside, Wait outside.",
    "go test -race instruments memory access to find races — 5-10x slower, run in CI.",
    "Race detector finds races, not deadlocks — use timeouts for hangs.",
    "Never copy a struct containing a Mutex.",
    "Prefer channels for coordination, mutexes for protecting shared state.",
  ],

  sources: [
    { label: "go.dev — Data race detector", url: "https://go.dev/doc/articles/race_detector" },
    { label: "pkg.go.dev — sync package", url: "https://pkg.go.dev/sync" },
    { label: "go.dev — Effective Go: concurrency", url: "https://go.dev/doc/effective_go#concurrency" },
    { label: "go.dev — Diagnosing performance problems", url: "https://go.dev/doc/diagnosing" },
    { label: "go.dev — Tour of Go: sync.Mutex", url: "https://go.dev/tour/methods/22" },
  ],
};
