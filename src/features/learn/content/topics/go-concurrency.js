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
  topicId: "go-concurrency",
  title: "Goroutines and channels",
  mystery:
    "You spawn 10,000 goroutines to fetch URLs — each 'thread' costs 2KB, not 2MB. The program doesn't crash. Meanwhile a channel with no buffer deadlocks instantly when one side isn't ready. What makes Go's concurrency model both cheap and strict?",
  minutes: 25,
  lang: "go",
  requires: ["go-errors"],

  shortAnswer:
    "Goroutines are lightweight threads multiplexed onto OS threads by the Go runtime (M:N model) — thousands cost kilobytes, not megabytes. Channels are typed pipes for communication; unbuffered channels synchronize sender and receiver, buffered ones decouple them up to capacity.",

  ideas: [
    { id: "m-n-model", text: "Goroutines are multiplexed onto OS threads — cheap to spawn, scheduled by the runtime" },
    { id: "go-stmt", text: "go f() starts a goroutine; it runs concurrently and you can't get its return value directly" },
    { id: "channels", text: "Channels pass values between goroutines; unbuffered syncs, buffered queues" },
    { id: "chan-direction", text: "Channel types can be send-only (<-chan) or receive-only (chan<-) for API safety" },
    { id: "fan-patterns", text: "Fan-out distributes work; fan-in collects results — the core concurrency shapes" },
    { id: "worker-pool", text: "A fixed pool of workers consuming a job channel bounds concurrency and memory" },
  ],

  misconceptions: [
    {
      id: "thread-per-goroutine",
      belief: "Each goroutine is an OS thread — spawning thousands needs thousands of threads",
      correction: "Goroutines are multiplexed onto a few OS threads (M:N). Thousands of goroutines run on GOMAXPROCS threads — that's why they're cheap.",
    },
    {
      id: "go-returns",
      belief: "go f() returns f's result like a normal call",
      correction: "go f() returns immediately with no value — the goroutine runs concurrently. To get results, send them through a channel.",
    },
    {
      id: "buffered-always",
      belief: "Buffered channels are always better than unbuffered",
      correction: "Unbuffered channels synchronize sender/receiver — that's often the point (rendezvous). Buffered channels decouple but can hide deadlocks and grow memory.",
    },
    {
      id: "close-anytime",
      belief: "You can close a channel from any goroutine whenever",
      correction: "Only the SENDER should close, and only when done sending. Closing a channel with pending sends panics; receivers get zero values after close.",
    },
  ],

  sections: [
    {
      id: "model",
      title: "Goroutines: threads without the weight",
      simpler:
        "A goroutine is a waiter carrying a tray — the restaurant (runtime) seats thousands of waiters on a few tables (OS threads), moving them as orders come in.",
      blocks: [
        text(
          "model-1",
          `A **goroutine** is a lightweight concurrent function — started with \`go f()\`. It runs concurrently with everything else.

**The M:N model**: M goroutines multiplexed onto N OS threads (N = GOMAXPROCS, default = CPU count). The Go scheduler moves goroutines between threads — you write concurrent code, the runtime handles the threading.

**Cost**: ~2KB stack that grows on demand — thousands of goroutines are normal, millions are possible. Compare OS threads at ~1-8MB each.

**Getting results**: \`go f()\` returns nothing — the function's return value is discarded. To collect results, send them through a channel:

\`\`\`go
result := make(chan int)
go func() { result <- compute() }()
answer := <-result // wait for it
\`\`\``,
        ),
        code(
          "model-code",
          "go",
          `package main

import (
    "fmt"
    "time"
)

func main() {
    done := make(chan string)
    go func() {
        time.Sleep(100 * time.Millisecond)
        done <- "finished"
    }()
    fmt.Println(<-done) // "finished" — received from channel
}`,
          "go f() returns nothing — channels carry results back",
        ),
        question(
          "model-q",
          "m-n-model",
          "Why can Go run 100,000 goroutines where threads would collapse?",
          {
            multiplex: "Goroutines multiplex onto few OS threads — ~2KB stacks vs ~MB for threads",
            fast: "Goroutines are just faster functions",
            limit: "The OS allows more threads than documented",
          },
          "multiplex",
          "The M:N scheduler runs many goroutines on GOMAXPROCS threads — tiny stacks and runtime scheduling make mass concurrency cheap.",
        ),
        question(
          "go-q",
          "go-stmt",
          "result := go compute() — what does this do?",
          {
            invalid: "It's invalid — go returns no value; use a channel",
            works: "It assigns compute's result",
            waits: "It blocks until compute finishes",
          },
          "invalid",
          "go f() starts a goroutine and returns immediately with no value. To get results, the goroutine sends them through a channel.",
        ),
      ],
    },
    {
      id: "channels",
      title: "Channels: unbuffered vs buffered",
      simpler:
        "An unbuffered channel is a handshake — sender waits until receiver takes the value. A buffered channel is a mailbox — sender drops it and moves on until the box fills.",
      blocks: [
        text(
          "chan-1",
          `**Unbuffered** \`make(chan T)\`: send blocks until a receiver is ready, receive blocks until a send — a **rendezvous** that synchronizes the two goroutines.

**Buffered** \`make(chan T, N)\`: holds N values; sends block only when full, receives block only when empty. Decouples producer/consumer but can hide synchronization bugs and grow memory.

**Direction in types**: \`chan<- T\` is send-only, \`<-chan T\` is receive-only — declare them in function signatures so callees can't misuse the channel. A bidirectional chan T converts implicitly to either.

**close(ch)**: signals 'no more values'. Receivers get remaining values then zero value + ok=false. Only the sender closes.`,
        ),
        code(
          "chan-code",
          "go",
          `package main

import "fmt"

func producer(ch chan<- int) { // send-only — can't receive
    for i := 0; i < 3; i++ {
        ch <- i
    }
    close(ch) // sender closes when done
}

func main() {
    ch := make(chan int) // unbuffered — rendezvous
    go producer(ch)
    for v := range ch {  // receives until closed
        fmt.Println(v)  // 0 1 2
    }
}`,
          "Unbuffered channels synchronize; direction types restrict what functions can do",
        ),
        compare(
          "chan-compare",
          `ch := make(chan int)       // unbuffered
ch <- 1                       // blocks until someone receives
// sender and receiver move in lockstep`,
          `ch := make(chan int, 10)  // buffered
ch <- 1                       // returns immediately
// sender runs ahead until buffer fills`,
          "Unbuffered gives you synchronization for free; buffered gives throughput. Pick based on whether you need the handshake or the queue.",
        ),
        question(
          "chan-q",
          "channels",
          "ch := make(chan int); go func() { ch <- 1 }(); <-ch — does the send block?",
          {
            brief: "Briefly — until the receiver is ready, then both proceed",
            never: "Never — sends never block",
            forever: "Forever — deadlock",
          },
          "brief",
          "Unbuffered send blocks until a receiver takes the value — the rendezvous is the synchronization. Once <-ch runs, both proceed.",
        ),
        question(
          "dir-q",
          "chan-direction",
          "func worker(ch <-chan int) — what can worker do with ch?",
          {
            recv: "Only receive — <-chan is receive-only",
            send: "Send and receive",
            close: "Close it",
          },
          "recv",
          "Direction types restrict operations in signatures: <-chan T can only receive, chan<- T only send. Prevents misuse inside the function.",
        ),
      ],
    },
    {
      id: "patterns",
      title: "Fan-out, fan-in, and worker pools",
      simpler:
        "Fan-out is a restaurant host seating parties across tables; fan-in is the busboy collecting every plate back to the kitchen. Worker pools are a fixed number of tables — no more, no less.",
      blocks: [
        text(
          "patterns-1",
          `The two fundamental concurrency shapes:

**Fan-out**: one producer distributes work to N workers via a channel — parallelize independent tasks.

**Fan-in**: N producers send to one collector that merges results — aggregate parallel work.

\`\`\`go
jobs := make(chan Job)
results := make(chan Result)
for w := 0; w < 4; w++ {     // 4 workers — the pool
    go worker(jobs, results)
}
for _, j := range jobsList { jobs <- j }
close(jobs)                  // signal done
for range jobsList { <-results } // collect all
\`\`\`

**Worker pool**: fixed N workers consuming a shared jobs channel bounds concurrency — you control memory and resource use. More workers ≠ more speed past your bottleneck (DB connections, CPU).`,
        ),
        code(
          "patterns-code",
          "go",
          `package main

import "fmt"

func worker(id int, jobs <-chan int, out chan<- int) {
    for j := range jobs {        // exits when jobs closed+drained
        out <- j * id            // fan-in result
    }
}

func main() {
    jobs := make(chan int)
    out := make(chan int)
    for w := 1; w <= 3; w++ {
        go worker(w, jobs, out)
    }
    for j := 1; j <= 6; j++ { jobs <- j }
    close(jobs)
    for i := 0; i < 6; i++ { fmt.Print(<-out, " ") }
    // each job processed by whichever worker grabbed it first
}`,
          "Fan-out distributes via shared channel; workers exit when channel closes",
        ),
        question(
          "pool-q",
          "worker-pool",
          "Why bound concurrency with a worker pool instead of 'go per job'?",
          {
            bound: "Controls memory and resource use — thousands of goroutines each holding connections is a problem",
            speed: "It's always faster",
            limit: "Go limits goroutines anyway",
          },
          "bound",
          "Unbounded go-per-job can exhaust connections/memory. A fixed pool bounds concurrency — you choose the number based on your bottleneck.",
        ),
        question(
          "fan-q",
          "fan-patterns",
          "In fan-out/fan-in, who closes the jobs channel?",
          {
            producer: "The producer after sending all jobs — workers exit on close",
            workers: "Each worker when done",
            none: "Nobody — channels don't need closing",
          },
          "producer",
          "The producer closes jobs when done sending; workers' range loops exit after draining. Results channel closes after collecting all outputs.",
        ),
        realCase(
          "unbounded-goroutines",
          "The scraper that melted the database",
          "A crawler spawned a goroutine per URL — 2 million URLs meant 2 million goroutines each holding an HTTP connection.",
          "The database connection pool exhausted; the service OOMed and crashed.",
          "go-per-job is unbounded — goroutines are cheap but the resources they hold (connections, memory) are not.",
          "Replaced with a worker pool: 50 workers consuming a jobs channel. Same throughput, bounded memory, no meltdown.",
        ),
      ],
    },
    {
      id: "channels",
      title: "select: multiplexing channels",
      simpler:
        "select is a switch that waits on multiple channels at once — whichever is ready fires first. It's how goroutines juggle 'work arrived' vs 'time's up' vs 'shutdown signal'.",
      blocks: [
        text(
          "select-1",
          `\`select\` blocks until one of its cases can proceed — like a multi-channel receive:

\`\`\`go
select {
case job := <-jobs:
    process(job)
case <-time.After(5 * time.Second):
    return // timeout
case <-ctx.Done():
    return // cancellation
}
\`\`\`

If multiple cases are ready, one is chosen **randomly** — not priority order. A nil channel blocks forever in select (useful to disable a case). select with no ready cases and no default blocks until one fires; \`default:\` makes it non-blocking.`,
        ),
        code(
          "select-code",
          "go",
          `package main

import (
    "fmt"
    "time"
)

func main() {
    ch := make(chan int)
    go func() {
        time.Sleep(50 * time.Millisecond)
        ch <- 42
    }()

    select {
    case v := <-ch:
        fmt.Println("got", v)      // got 42
    case <-time.After(10 * time.Millisecond):
        fmt.Println("timeout")    // would fire if ch slower
    }
}`,
          "select waits on multiple channels; ready cases fire randomly",
        ),
        question(
          "select-q",
          "channels",
          "Two select cases are both ready — which runs?",
          {
            random: "One at random — Go doesn't prioritize select cases",
            first: "Always the first case",
            order: "The order they appear",
          },
          "random",
          "When multiple cases are ready, select chooses uniformly at random — there's no priority. Structure code so order doesn't matter.",
        ),
        question(
          "select-q2",
          "channels",
          "A nil channel in a select case…",
          {
            block: "Blocks forever — nil channels never become ready",
            fire: "Fires immediately",
            skip: "Is skipped entirely",
          },
          "block",
          "Operations on nil channels block forever — in select that means the case never fires, effectively disabling it (a useful trick).",
        ),
        realCase(
          "select-timeout",
          "The request that waited forever",
          "An HTTP client called a slow upstream with no timeout — goroutines piled up waiting on responses that never came.",
          "Memory grew; the service became unresponsive under load.",
          "No timeout or cancellation — the goroutine blocked on the response indefinitely.",
          "Added select with time.After for the timeout case and context cancellation for shutdown — requests now fail fast instead of hanging.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Parallelizing independent work (fan-out/fan-in)",
      "Building producer/consumer pipelines",
      "Adding timeouts and cancellation to blocking operations",
    ],
    avoid: [
      "Shared-state synchronization — that's mutexes/WaitGroups (go-sync-primitives)",
      "CPU-bound parallelism — goroutines help I/O, not raw compute",
    ],
  },

  explain: {
    prompt: "Explain unbuffered vs buffered channels and when each is appropriate.",
    modelAnswer:
      "Unbuffered channels synchronize sender and receiver — the send blocks until a receiver takes the value, giving you a rendezvous/handshake. Buffered channels queue up to N values, decoupling producer from consumer for throughput. Use unbuffered when you need synchronization or backpressure; buffered when you want to smooth bursts — but remember buffers can hide deadlocks and grow memory.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-mn",
      "m-n-model",
      "Goroutines multiplex onto OS threads at a ratio of…",
      {
        mn: "M goroutines on N threads (N = GOMAXPROCS)",
        one: "One thread per goroutine",
        fixed: "A fixed 1000 threads",
      },
      "mn",
      "The M:N scheduler runs many goroutines on few OS threads — that's why they're cheap.",
    ),
    reviewQuestion(
      "rq-go",
      "go-stmt",
      "go f() returns…",
      {
        nothing: "Immediately with no value — results go through channels",
        result: "f's return value",
        error: "An error if f fails",
      },
      "nothing",
      "go discards return values — the goroutine runs concurrently; send results via channel.",
    ),
    reviewQuestion(
      "rq-unbuffered",
      "channels",
      "Unbuffered channel send blocks until…",
      {
        recv: "A receiver is ready — rendezvous synchronization",
        buffer: "The buffer fills",
        timeout: "A timeout fires",
      },
      "recv",
      "Unbuffered = handshake: sender waits for receiver, receiver waits for sender.",
    ),
    reviewQuestion(
      "rq-direction",
      "chan-direction",
      "chan<- int in a signature means…",
      {
        send: "Send-only — the function can only send on it",
        recv: "Receive-only",
        both: "Bidirectional",
      },
      "send",
      "chan<- T is send-only; <-chan T is receive-only — API safety for channel parameters.",
    ),
    reviewQuestion(
      "rq-pool",
      "worker-pool",
      "A worker pool bounds…",
      {
        concurrency: "Concurrent goroutines — controlling memory and resources",
        speed: "Execution speed only",
        channels: "Channel buffer size",
      },
      "concurrency",
      "Fixed workers consuming a jobs channel caps concurrency — prevents resource exhaustion.",
    ),
    reviewQuestion(
      "rq-select",
      "channels",
      "select with multiple ready cases chooses…",
      {
        random: "At random — no priority ordering",
        first: "The first case listed",
        fast: "The fastest case",
      },
      "random",
      "Ready select cases fire uniformly at random — don't rely on ordering.",
    ),
  ],

  summary: [
    "Goroutines are lightweight (M:N on OS threads) — thousands are cheap.",
    "go f() returns nothing — send results through channels.",
    "Unbuffered channels synchronize (rendezvous); buffered queue up to capacity.",
    "chan<- and <-chan direction types make channel APIs safe.",
    "Fan-out distributes work; fan-in collects results; close(jobs) ends workers' range loops.",
    "Worker pools bound concurrency — control memory and resources.",
    "select multiplexes channels for timeouts, cancellation, and multi-source waits.",
    "Nil channels in select never fire — a trick to disable cases.",
  ],

  sources: [
    { label: "go.dev — Go concurrency patterns", url: "https://go.dev/blog/pipelines" },
    { label: "go.dev — Effective Go: concurrency", url: "https://go.dev/doc/effective_go#concurrency" },
    { label: "go.dev — Go blog: share memory by communicating", url: "https://go.dev/blog/codelab-share" },
    { label: "pkg.go.dev — sync package", url: "https://pkg.go.dev/sync" },
    { label: "go.dev — Tour of Go: goroutines and channels", url: "https://go.dev/tour/concurrency/1" },
    { label: "go.dev — Worker pool patterns", url: "https://go.dev/blog/go-concurrency-patterns-timeout" },
  ],
};
