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
  topicId: "go-iterators",
  title: "Iterators: iter.Seq and range-over-func",
  mystery:
    "Go 1.23 let you write 'for x := range myFunc' — iterating over a FUNCTION. No Next() method, no interface implementation, just a function that calls yield for each element. How can a function be an iterator?",
  minutes: 15,
  lang: "go",
  requires: ["go-generics", "go-functions-loops"],

  shortAnswer:
    "iter.Seq[T] (Go 1.23+) is func(yield func(T) bool) — a function that calls yield for each element. range-over-func lets you iterate it directly with for-range. iter.Seq2[K,V] handles key-value pairs. Functions compose like pipelines.",

  ideas: [
    { id: "iter-seq", text: "iter.Seq[T] = func(yield func(T) bool) — function type that yields elements" },
    { id: "range-over-func", text: "Go 1.23: for x := range seq — iterate iter.Seq directly with range" },
    { id: "yield-false", text: "yield returns bool — return false to stop iteration early" },
    { id: "seq2", text: "iter.Seq2[K,V] = func(yield func(K,V) bool) — key-value iteration" },
    { id: "compose", text: "iter.Seq functions compose — Filter wraps any sequence" },
    { id: "stdlib-iter", text: "slices.Values, maps.All, strings.Lines return iter.Seq — stdlib integration" },
  ],

  misconceptions: [
    {
      id: "iterator-interface",
      belief: "You need to implement an Iterator interface",
      correction: "iter.Seq is a function TYPE — no interface, no Next() method. The function itself IS the iterator.",
    },
    {
      id: "pull-vs-push",
      belief: "iter.Seq is pull-based like Java iterators",
      correction: "iter.Seq is push-based — iterator pushes values to yield. Can't pause/resume mid-element.",
    },
    {
      id: "yield-ignored",
      belief: "You can ignore yield's return value",
      correction: "yield returns bool — MUST check it. Returning false from yield signals 'stop iterating'.",
    },
    {
      id: "old-range",
      belief: "range-over-func works on any function",
      correction: "Only iter.Seq/iter.Seq2 types — the function signature must match exactly.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "iter.Seq: functions as iterators",
      simpler:
        "iter.Seq is a vending machine that dispenses items — you call it, it calls your yield function for each item until you say stop (return false).",
      blocks: [
        text(
          "iter-1",
          `**iter.Seq[T]** (Go 1.23+): \`func(yield func(T) bool)\` — a function that calls yield for each element.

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

**yield returns bool**: return false to stop — the iterator checks \`!yield(v)\` and exits early.

**iter.Seq2[K,V]**: \`func(yield func(K, V) bool)\` — for key-value pairs (maps).

**range-over-func**: \`for x := range seq\` — Go 1.23+ iterates iter.Seq directly. Also works with two vars for Seq2.

**No interface**: the function IS the iterator — no Next(), no HasNext(). Simpler than traditional iterator patterns.`,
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
                return // stopped early
            }
        }
    }
}

func main() {
    // Compose iterators
    evens := Filter(slices.Values([]int{1,2,3,4,5}),
        func(n int) bool { return n%2 == 0 })
    for v := range evens {
        fmt.Println(v) // 2 4
    }
}`,
          "iter.Seq functions compose — Filter wraps any sequence",
        ),
        question(
          "seq-q",
          "iter-seq",
          "iter.Seq[T] is defined as…",
          {
            seqfunc: "func(yield func(T) bool) — function that yields each element",
            interface: "Interface with Next()",
            channel: "Channel of T",
          },
          "seqfunc",
          "iter.Seq is a function type — calls yield per element. range-over-func iterates it directly.",
        ),
        question(
          "yield-q",
          "yield-false",
          "How do you stop iterating early?",
          {
            false: "Return false from yield — iterator sees it and stops",
            break: "break exits range",
            panic: "Panic",
          },
          "false",
          "yield returns bool — false signals stop. Iterator checks !yield(v) and returns early.",
        ),
        question(
          "seq2-q",
          "seq2",
          "iter.Seq2[K,V] is for…",
          {
            kv: "Key-value pairs — func(yield func(K,V) bool)",
            single: "Single values",
            pairs: "Pairs of same type",
          },
          "kv",
          "Seq2 yields key-value pairs — for maps. Range gives two vars: for k, v := range seq2.",
        ),
      ],
    },
    {
      id: "stdlib",
      title: "Stdlib integration and composition",
      simpler:
        "iter.Seq functions compose like pipes — Filter wraps any sequence, Map transforms, slices.Values/Maps.All provide built-in iterators. The stdlib already uses them.",
      blocks: [
        text(
          "std-1",
          `**Stdlib iterators** (Go 1.23+):

\`\`\`go
slices.Values([]T{...})  // iter.Seq[T] — values
slices.All([]T{...})     // iter.Seq2[int,T] — index+value
maps.All(map[K]V)        // iter.Seq2[K,V] — key+value
strings.Lines(s)         // iter.Seq[string] — lines
\`\`\`

**Composition**: iterators wrap each other — Filter(Map(seq)):

\`\`\`go
func Map[T,R any](seq iter.Seq[T], fn func(T) R) iter.Seq[R] {
    return func(yield func(R) bool) {
        for v := range seq {
            if !yield(fn(v)) { return }
        }
    }
}

// Chain: filter then map
result := Map(Filter(slices.Values(nums), isEven), double)
for v := range result { ... }
\`\`\`

**slices.Collect**: gather iter.Seq into slice — \`slices.Collect(seq) []T\`.

**Pull vs push**: iter.Seq is push-based — iterator pushes to yield. Can't pause/resume, but simpler than pull iterators.`,
        ),
        code(
          "std-code",
          "go",
          `package main

import (
    "fmt"
    "iter"
    "maps"
    "slices"
    "strings"
)

func main() {
    // Built-in iterators
    for v := range slices.Values([]int{1,2,3}) {
        fmt.Println(v)
    }

    for k, v := range maps.All(map[string]int{"a":1}) {
        fmt.Println(k, v)
    }

    for line := range strings.Lines("a\\nb\\nc") {
        fmt.Println(line)
    }

    // Collect back to slice
    collected := slices.Collect(slices.Values([]int{1,2,3}))
    fmt.Println(collected)
}`,
          "slices.Values, maps.All, strings.Lines provide iter.Seq — compose freely",
        ),
        question(
          "compose-q",
          "compose",
          "iter.Seq functions compose because…",
          {
            wrap: "They accept and return iter.Seq — Filter(Map(seq)) chains",
            interface: "They implement interface",
            channel: "They use channels",
          },
          "wrap",
          "Each takes iter.Seq and returns iter.Seq — wrap them like pipes. Filter(Map(Values(data))) chains transformations.",
        ),
        question(
          "collect-q",
          "stdlib-iter",
          "slices.Collect does what?",
          {
            gather: "Gathers iter.Seq into a slice — []T",
            send: "Sends to channel",
            sort: "Sorts",
          },
          "gather",
          "slices.Collect(seq) collects all yielded values into a slice — reverse of iteration.",
        ),
        realCase(
          "iter-pipeline",
          "The data pipeline that needed a framework",
          "A service needed filter+map+reduce on data streams — wrote custom iterator types with Next() methods.",
          "Verbose boilerplate; every operation needed new iterator type.",
          "Traditional iterator pattern — interface + Next() + HasNext() for each operation.",
          "Switched to iter.Seq (Go 1.23) — functions compose: Filter(Map(Values(data))) — no boilerplate.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Custom iteration — iter.Seq for lazy sequences",
      "Composing transformations — Filter/Map chains",
      "Integrating with stdlib — slices.Values, maps.All",
      "Lazy evaluation — iterators don't materialize until consumed",
    ],
    avoid: [
      "Pull-based needs — iter.Seq is push-only",
      "Random access — iterators are sequential",
      "Pre-1.23 Go — iter.Seq needs Go 1.23+",
      "Ignoring yield's return — must check for early stop",
    ],
  },

  explain: {
    prompt: "Explain iter.Seq and how range-over-func works in Go 1.23+.",
    modelAnswer:
      "iter.Seq[T] is func(yield func(T) bool) — a function that calls yield for each element. range-over-func (Go 1.23) lets you iterate it directly: for x := range seq. yield returns bool — false stops iteration. iter.Seq2[K,V] handles key-value pairs. Functions compose — Filter(Map(seq)) chains transformations without boilerplate.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-seq",
      "iter-seq",
      "iter.Seq[T] is…",
      {
        seqfunc: "func(yield func(T) bool) — function type yielding elements",
        interface: "Interface with Next()",
        channel: "Channel",
      },
      "seqfunc",
      "iter.Seq is a function type — calls yield per element; range-over-func iterates it.",
    ),
    reviewQuestion(
      "rq-range",
      "range-over-func",
      "range-over-func (Go 1.23) allows…",
      {
        iterate: "for x := range seq — iterating iter.Seq directly",
        anyfunc: "Any function",
        channels: "Only channels",
      },
      "iterate",
      "Go 1.23+ range works on iter.Seq/iter.Seq2 — for x := range seq iterates yielded values.",
    ),
    reviewQuestion(
      "rq-yield",
      "yield-false",
      "yield returns bool — false means…",
      {
        stop: "Stop iterating — iterator checks and exits early",
        error: "Error occurred",
        continue: "Continue",
      },
      "stop",
      "yield's return signals continuation — false tells iterator to stop (early exit, break).",
    ),
    reviewQuestion(
      "rq-seq2",
      "seq2",
      "iter.Seq2[K,V] is for…",
      {
        kv: "Key-value pairs — maps, two vars in range",
        single: "Single values",
        same: "Same type pairs",
      },
      "kv",
      "Seq2 yields K,V pairs — for k, v := range seq2 iterates maps.",
    ),
    reviewQuestion(
      "rq-compose",
      "compose",
      "iter.Seq functions compose because…",
      {
        wrap: "They accept and return iter.Seq — chainable transformations",
        interface: "Interface implementation",
        channel: "Channels",
      },
      "wrap",
      "Each takes iter.Seq returns iter.Seq — Filter(Map(Values(data))) chains like pipes.",
    ),
    reviewQuestion(
      "rq-stdlib",
      "stdlib-iter",
      "slices.Values returns…",
      {
        seq: "iter.Seq[T] — iterator over slice values",
        slice: "Slice copy",
        channel: "Channel",
      },
      "seq",
      "slices.Values gives iter.Seq over elements — stdlib iterators integrate with range-over-func.",
    ),
  ],

  summary: [
    "iter.Seq[T] (Go 1.23+): func(yield func(T) bool) — function type as iterator.",
    "range-over-func: for x := range seq — iterate iter.Seq directly.",
    "yield returns bool — false stops iteration early.",
    "iter.Seq2[K,V]: func(yield func(K,V) bool) — key-value pairs for maps.",
    "Functions compose — Filter(Map(seq)) chains transformations.",
    "Stdlib: slices.Values, maps.All, strings.Lines provide iter.Seq.",
    "slices.Collect gathers iter.Seq into slice.",
    "Push-based iteration — no pause/resume, but simple composition.",
  ],

  sources: [
    { label: "go.dev — Go 1.23 range-over-func", url: "https://go.dev/doc/go1.23#range-over-func" },
    { label: "pkg.go.dev — iter package", url: "https://pkg.go.dev/iter" },
    { label: "pkg.go.dev — slices.Values", url: "https://pkg.go.dev/slices#Values" },
    { label: "pkg.go.dev — maps.All", url: "https://pkg.go.dev/maps#All" },
    { label: "go.dev — Proposal: range over func", url: "https://go.googlesource.com/proposal/+/refs/heads/master/design/56345-rangefunc.md" },
  ],
};
