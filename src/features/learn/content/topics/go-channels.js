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
  topicId: "go-channels",
  title: "Channels: unbuffered, buffered, and patterns",
  mystery:
    "An unbuffered channel deadlocks instantly if the receiver isn't ready — but a buffered one with capacity 10 lets the sender run ahead. And a channel declared <-chan int can only receive. How do channels coordinate goroutines so precisely?",
  minutes: 20,
  lang: "go",
  requires: ["go-concurrency", "go-scheduler"],

  shortAnswer:
    "Channels pass values between goroutines — unbuffered channels synchronize (rendezvous), buffered queue up to capacity. Direction types (chan<-, <-chan) restrict operations. Fan-out distributes work, fan-in collects results, worker pools bound concurrency.",

  ideas: [
    { id: "unbuffered", text: "Unbuffered channels synchronize — send blocks until receive, receive blocks until send" },
    { id: "buffered", text: "Buffered channels queue up to capacity — decouple producer/consumer, hide sync bugs" },
    { id: "chan-direction", text: "chan<- T send-only, <-chan T receive-only — API safety in signatures" },
    { id: "fan-out-in", text: "Fan-out distributes work to N workers; fan-in collects results from N producers" },
    { id: "worker-pool", text: "Fixed worker pool consuming jobs channel bounds concurrency and memory" },
    { id: "close-semantics", text: "close(ch) signals done — receivers get remaining values then zero+ok=false; only sender closes" },
  ],

  misconceptions: [
    {
      id: "buffered-better",
      belief: "Buffered channels are always better",
      correction: "Unbuffered gives synchronization for free — often the point. Buffered decouples but can hide deadlocks and grow memory.",
    },
    {
      id: "go-returns",
      belief: "go f() returns f's result",
      correction: "go f() returns nothing — results go through channels.",
    },
    {
      id: "close-anytime",
      belief: "Any goroutine can close a channel",
      correction: "Only the SENDER should close, when done sending. Closing with pending sends panics.",
    },
    {
      id: "nil-chan",
      belief: "nil channels work like closed channels",
      correction: "Operations on nil channels block FOREVER — useful in select to disable cases.",
    },
  ],

  sections: [
    {
      id: "unbuf-buffered",
      title: "Unbuffered vs buffered channels",
      simpler:
        "Unbuffered is a handshake — sender waits until receiver takes the value. Buffered is a mailbox — sender drops it and moves on until the box fills.",
      blocks: [
        text(
          "chan-1",
          `**Unbuffered** \`make(chan T)\`: send blocks until receiver ready, receive blocks until send — a **rendezvous** that synchronizes both goroutines.

**Buffered** \`make(chan T, N)\`: holds N values — sends block only when full, receives block only when empty. Decouples producer/consumer.

**When to use which**:
- Unbuffered: need synchronization, backpressure, or guaranteed handoff
- Buffered: smooth bursts, producer runs ahead, throughput matters

**close(ch)**: signals 'no more values'. Receivers get remaining values then zero value + ok=false. ONLY the sender closes — closing with pending sends panics.

**nil channel**: operations block forever — in select, a nil channel case never fires (useful to disable).`,
        ),
        code(
          "chan-code",
          "go",
          `package main

import "fmt"

func main() {
    // Unbuffered — rendezvous
    ch := make(chan int)
    go func() { ch <- 42 }() // blocks until received
    fmt.Println(<-ch)        // 42 — synchronized

    // Buffered — decoupled
    buf := make(chan int, 3)
    buf <- 1 // returns immediately
    buf <- 2
    buf <- 3
    // buf <- 4 // blocks — buffer full
    fmt.Println(<-buf) // 1
}`,
          "Unbuffered syncs sender/receiver; buffered queues up to capacity",
        ),
        compare(
          "unbuf-vs-buffered",
          `ch := make(chan int)      // unbuffered
ch <- 1                      // BLOCKS until receiver
// sender waits — synchronization`,
          `ch := make(chan int, 10)   // buffered
ch <- 1                      // returns immediately
// sender runs ahead — throughput`,
          "Unbuffered = handshake (sync); buffered = queue (throughput). Pick based on whether you need coordination or decoupling.",
        ),
        question(
          "unbuf-q",
          "unbuffered",
          "Unbuffered channel send blocks until…",
          {
            recv: "A receiver is ready — rendezvous synchronization",
            buffer: "Buffer fills",
            never: "Never blocks",
          },
          "recv",
          "Unbuffered send blocks until a receiver takes the value — the handshake IS the synchronization mechanism.",
        ),
        question(
          "buffered-q",
          "buffered",
          "Buffered channel with capacity 3, already has 3 values — next send…",
          {
            block: "Blocks — buffer full, need receiver to free space",
            grow: "Grows automatically",
            panic: "Panics",
          },
          "block",
          "Buffered channel holds exactly N — send blocks when full. It doesn't grow; you sized it at creation.",
        ),
      ],
    },
    {
      id: "direction",
      title: "Channel direction types",
      simpler:
        "Channel direction types are 'this function can only send' or 'only receive' signs on doors — prevents misuse inside the function.",
      blocks: [
        text(
          "dir-1",
          `**Direction in types**: declare what a function can do with a channel:

\`\`\`go
func producer(ch chan<- int) { // send-only
    ch <- 1 // can send
    // <-ch  // compile error — can't receive
}

func consumer(ch <-chan int) { // receive-only
    v := <-ch // can receive
    // ch <- 1 // compile error — can't send
}
\`\`\`\n
A bidirectional \`chan T\` converts implicitly to either direction — you can pass it anywhere.

**Why it matters**: API safety — producer can't accidentally receive, consumer can't accidentally send or close. Documents intent in the signature.

**Closing**: only senders should close — a receive-only function CAN'T close (chan<- has Close? no — close works on bidirectional and send-only, not receive-only).`,
        ),
        code(
          "dir-code",
          "go",
          `package main

import "fmt"

func worker(id int, jobs <-chan int, results chan<- int) {
    for j := range jobs {        // receive-only jobs
        results <- j * id        // send-only results
    }
}

func main() {
    jobs := make(chan int)
    results := make(chan int)
    go worker(2, jobs, results)
    jobs <- 21                   // bidirectional chan passed as <-chan
    fmt.Println(<-results)       // 42
}`,
          "Direction types restrict operations — <-chan receive-only, chan<- send-only",
        ),
        question(
          "dir-q",
          "chan-direction",
          "func f(ch <-chan int) — what can f do with ch?",
          {
            recv: "Only receive — <-chan is receive-only",
            send: "Send and receive",
            close: "Close it",
          },
          "recv",
          "<-chan T is receive-only — f can <-ch but can't ch<- or close. API safety in signatures.",
        ),
        question(
          "close-q",
          "chan-direction",
          "Who should close a channel?",
          {
            sender: "The sender — when done sending; receivers get remaining then zero+ok=false",
            receiver: "The receiver",
            anyone: "Anyone",
          },
          "sender",
          "Only the sender closes — signals 'no more values'. Closing with pending sends panics; receivers drain then get ok=false.",
        ),
      ],
    },
    {
      id: "patterns",
      title: "Fan-out, fan-in, and worker pools",
      simpler:
        "Fan-out is a host seating parties across tables; fan-in is the busboy collecting every plate. Worker pools are a fixed number of tables — no more, no less.",
      blocks: [
        text(
          "pat-1",
          `**Fan-out**: one producer distributes work to N workers via channel — parallelize independent tasks.

**Fan-in**: N producers send to one collector merging results — aggregate parallel work.

\`\`\`go
jobs := make(chan Job)
results := make(chan Result)
for w := 0; w < 4; w++ {     // 4 workers — the pool
    go worker(jobs, results)
}
for _, j := range jobsList { jobs <- j }
close(jobs)                  // signal done — workers exit
for range jobsList { <-results } // collect all
\`\`\`

**Worker pool**: fixed N workers consuming shared jobs channel bounds concurrency — controls memory and resources. More workers ≠ more speed past your bottleneck (DB connections, CPU).

**When workers exit**: \`for j := range jobs\` exits when jobs is closed AND drained — the producer closes after sending all work.`,
        ),
        code(
          "pat-code",
          "go",
          `package main

import "fmt"

func worker(id int, jobs <-chan int, out chan<- int) {
    for j := range jobs {     // exits when jobs closed+drained
        out <- j * id
    }
}

func main() {
    jobs := make(chan int)
    out := make(chan int)
    for w := 1; w <= 3; w++ {
        go worker(w, jobs, out)
    }
    for j := 1; j <= 6; j++ { jobs <- j }
    close(jobs)               // workers finish remaining, then exit
    for i := 0; i < 6; i++ {
        fmt.Print(<-out, " ")  // results from whichever worker grabbed job
    }
}`,
          "Fan-out via shared jobs channel; close(jobs) ends workers' range loops",
        ),
        question(
          "pool-q",
          "worker-pool",
          "Why bound concurrency with a worker pool?",
          {
            bound: "Controls memory/resources — unbounded go-per-job can exhaust connections",
            speed: "Always faster",
            limit: "Go limits goroutines",
          },
          "bound",
          "go-per-job is unbounded — thousands of goroutines each holding connections/memory is a problem. Fixed pool bounds concurrency.",
        ),
        question(
          "close-q2",
          "patterns",
          "In fan-out/fan-in, who closes the jobs channel?",
          {
            producer: "The producer after all jobs sent — workers' range exits on close+drain",
            workers: "Each worker",
            none: "Nobody",
          },
          "producer",
          "Producer closes jobs when done; workers exit after draining. Results channel closes after collecting all outputs.",
        ),
        realCase(
          "unbounded-goroutines",
          "The scraper that melted the database",
          "A crawler spawned a goroutine per URL — 2 million URLs meant 2 million goroutines each holding an HTTP connection.",
          "DB connection pool exhausted; service OOMed and crashed.",
          "go-per-job is unbounded — goroutines cheap but resources (connections, memory) they're not.",
          "Worker pool: 50 workers consuming jobs channel — same throughput, bounded memory.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Producer/consumer pipelines — unbuffered for sync, buffered for throughput",
      "Parallelizing independent work — fan-out/fan-in",
      "Bounding concurrency — worker pools",
      "API safety — direction types in signatures",
    ],
    avoid: [
      "Buffered channels for synchronization — unbuffered gives it free",
      "Closing channels from receivers or multiple senders",
      "Unbounded go-per-job — use worker pools",
      "Ignoring close semantics — range loops hang without close",
    ],
  },

  explain: {
    prompt: "Explain unbuffered vs buffered channels and when each is appropriate.",
    modelAnswer:
      "Unbuffered channels synchronize sender and receiver — send blocks until receive, giving a rendezvous/handshake. Buffered channels queue up to N values, decoupling producer from consumer for throughput. Use unbuffered for synchronization or backpressure; buffered for smoothing bursts — but buffers can hide deadlocks and grow memory.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-unbuf",
      "unbuffered",
      "Unbuffered channel send blocks until…",
      {
        recv: "A receiver is ready — rendezvous",
        buffer: "Buffer fills",
        never: "Never",
      },
      "recv",
      "Unbuffered = handshake: sender waits for receiver, receiver waits for sender — built-in synchronization.",
    ),
    reviewQuestion(
      "rq-buffered",
      "buffered",
      "Buffered channel capacity N means…",
      {
        queue: "Holds N values — send blocks when full, receive blocks when empty",
        sync: "Synchronizes like unbuffered",
        infinite: "Infinite buffer",
      },
      "queue",
      "Buffered queues up to N — decouples producer/consumer. Send blocks at capacity, receive blocks when empty.",
    ),
    reviewQuestion(
      "rq-direction",
      "chan-direction",
      "chan<- int means…",
      {
        send: "Send-only — function can only send on it",
        recv: "Receive-only",
        both: "Bidirectional",
      },
      "send",
      "chan<- T is send-only; <-chan T is receive-only — API safety for channel parameters.",
    ),
    reviewQuestion(
      "rq-fanout",
      "fan-out-in",
      "Fan-out distributes work by…",
      {
        channel: "One producer sends jobs to N workers via shared channel",
        goroutine: "Spawning N goroutines per job",
        split: "Splitting data",
      },
      "channel",
      "Producer sends jobs to shared channel; N workers consume — parallelizes independent tasks.",
    ),
    reviewQuestion(
      "rq-pool",
      "worker-pool",
      "Worker pool bounds…",
      {
        concurrency: "Concurrent goroutines — controls memory and resources",
        speed: "Speed only",
        channels: "Buffer size",
      },
      "concurrency",
      "Fixed workers on jobs channel caps concurrency — prevents resource exhaustion from unbounded go-per-job.",
    ),
    reviewQuestion(
      "rq-close",
      "close-semantics",
      "close(ch) should be called by…",
      {
        sender: "The sender when done — receivers drain then get ok=false",
        receiver: "The receiver",
        anyone: "Anyone anytime",
      },
      "sender",
      "Only sender closes — signals no more values. Receivers get remaining then zero+ok=false. Closing with pending sends panics.",
    ),
  ],

  summary: [
    "Unbuffered channels synchronize (rendezvous); buffered queue up to capacity.",
    "Use unbuffered for sync/backpressure; buffered for throughput.",
    "chan<- send-only, <-chan receive-only — API safety in signatures.",
    "close(ch) by sender signals done — receivers drain then get ok=false.",
    "Fan-out distributes via shared channel; fan-in collects results.",
    "Worker pools bound concurrency — fixed workers on jobs channel.",
    "nil channels block forever in select — disables cases.",
    "go f() returns nothing — results go through channels.",
  ],

  sources: [
    { label: "go.dev — Share memory by communicating", url: "https://go.dev/blog/codelab-share" },
    { label: "go.dev — Go concurrency patterns", url: "https://go.dev/blog/pipelines" },
    { label: "go.dev — Effective Go: concurrency", url: "https://go.dev/doc/effective_go#concurrency" },
    { label: "go.dev — Tour: channels", url: "https://go.dev/tour/concurrency/2" },
    { label: "go.dev — Spec: Channel types", url: "https://go.dev/ref/spec#Channel_types" },
  ],
};
