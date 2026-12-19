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
  topicId: "go-slices-maps",
  title: "Slices and maps: Go's workhorse collections",
  mystery:
    "Two functions take the same []int slice. One appends an element and the caller's slice silently changes length... no wait, it doesn't — but the caller's backing array did change under it. What is a slice, really, and why does append sometimes betray you?",
  minutes: 20,
  lang: "go",
  requires: ["go-basics"],

  shortAnswer:
    "A slice is a descriptor (pointer, length, capacity) over a shared backing array — appends can reallocate or write in place depending on spare capacity. Maps are hash tables with amortized O(1) access, safe for concurrent reads but writes need synchronization.",

  ideas: [
    { id: "slice-descriptor", text: "A slice = pointer + len + cap over a backing array; assignment shares the array" },
    { id: "append-realloc", text: "append reuses capacity when available, reallocates when not — the result must be assigned" },
    { id: "map-impl", text: "Maps are hash tables: O(1) average access, unordered, keys must be comparable" },
    { id: "map-concurrency", text: "Concurrent map reads are safe; any concurrent write can panic — use sync.Mutex or sync.Map" },
    { id: "nil-vs-empty", text: "nil slice/map differ from empty ones — make() creates usable empty collections" },
  ],

  misconceptions: [
    {
      id: "append-auto",
      belief: "append modifies the slice in place so s = append(s, x) is optional",
      correction: "append may reallocate — the returned slice must be assigned. s = append(s, x) is the only correct form.",
    },
    {
      id: "slice-copy",
      belief: "b := a copies a slice's elements like an array copy",
      correction: "b := a copies only the slice header — both share the same backing array. Element writes through either are visible to both.",
    },
    {
      id: "map-threadsafe",
      belief: "Go maps are safe for concurrent use like Java's ConcurrentHashMap",
      correction: "Concurrent reads are fine; concurrent writes — or read+write — can panic with 'concurrent map writes'. Guard with a mutex.",
    },
    {
      id: "nil-equals-empty",
      belief: "A nil slice and an empty slice behave identically everywhere",
      correction: "They differ: nil marshals to JSON null vs [], and append to nil works but the distinction matters for serialization and reflect.DeepEqual.",
    },
  ],

  sections: [
    {
      id: "slice-model",
      title: "What a slice actually is",
      simpler:
        "A slice is a library card pointing into a bookshelf: it knows where the shelf starts, how many books you can see (len), and how much shelf space is behind it (cap). Copying the card doesn't copy the books.",
      blocks: [
        text(
          "slice-1",
          `A slice is a small struct: **pointer to backing array + length + capacity**.

- \`len(s)\` — elements you can index
- \`cap(s)\` — total backing array size from the slice's start
- \`s[i:j]\` — reslicing shares the same backing array
- \`b := a\` — copies the header only; both see the same elements

**Arrays** ([N]T) are fixed-size values — assignment copies all elements. **Slices** ([]T) are the dynamic, everyday choice. Arrays are rare in Go except small fixed buffers.`,
        ),
        code(
          "slice-code",
          "go",
          `package main

import "fmt"

func main() {
    a := []int{1, 2, 3, 4}   // len 4, cap 4 (usually)
    b := a                  // shares backing array!
    b[0] = 99
    fmt.Println(a[0])       // 99 — a sees it too

    c := a[1:3]             // reslice: len 2, shares array
    fmt.Println(len(c), cap(c)) // 2 3 — cap counts to end of array

    d := make([]int, 0, 10) // len 0, cap 10 — room to grow
    fmt.Println(len(d), cap(d))
}`,
          "Slices share backing arrays — copies are cheap, surprises are shared",
        ),
        question(
          "slice-q",
          "slice-descriptor",
          "s := make([]int, 2, 5); t := s[0:2] — do s and t share memory?",
          {
            yes: "Yes — reslicing shares the backing array",
            no: "No — each slice gets its own array",
            partial: "Only the first element",
          },
          "yes",
          "Reslicing adjusts pointer+len on the same backing array. Any write through either is visible to both.",
        ),
      ],
    },
    {
      id: "append",
      title: "append: growth, reallocation, and the aliasing trap",
      simpler:
        "append is a moving company: if there's spare shelf space it just adds the box; if not, it rents a bigger shelf, moves everything, and gives you the new address. You must take the new address.",
      blocks: [
        text(
          "append-1",
          `\`append(s, x)\` returns a possibly-new slice — **always assign the result**.

- If \`len < cap\`, it writes into spare capacity in place — fast, but other slices sharing that array may see the change.
- If \`len == cap\`, it allocates a bigger array (typically ~doubling), copies, appends — old slices keep the old array.

The **aliasing trap**: two slices sharing an array — appending to one with spare capacity writes into shared space the other can observe via reslicing. Classic bug source in parsers and buffers.`,
        ),
        code(
          "append-code",
          "go",
          `package main

import "fmt"

func main() {
    s := make([]int, 2, 4) // len 2 cap 4
    t := s                 // shares array
    s = append(s, 99)      // fits in cap — writes into shared array
    fmt.Println(t[:3])     // [0 0 99] — t sees it!

    u := []int{1, 2}
    v := append(u, 3)      // u has no spare cap -> realloc
    u[0] = 99
    fmt.Println(v[0])      // still 1 — v kept old array? no: v has its own
}`,
          "In-place appends leak into aliased slices; reallocating ones don't",
        ),
        compare(
          "append-compare",
          `s := []int{1, 2}
s = append(s, 3) // WRONG if forgotten: s stays len 2
// you appended 'into the void' — result discarded`,
          `s := []int{1, 2}
s = append(s, 3) // s is now [1 2 3]`,
          "append returns the new slice header. Discarding it loses the element — one of Go's most common beginner bugs.",
        ),
        question(
          "append-q",
          "append-realloc",
          "a := make([]int, 0, 2); b := append(a, 1); c := append(a, 2) — what is b[0] and c[0]?",
          {
            both: "b[0]=1, c[0]=2 — appends write into a's spare capacity",
            same: "Both are 2 — last write wins",
            panic: "It panics — shared capacity",
          },
          "both",
          "a has cap 2, so both appends write in place into the shared array at index 0 — b and c alias. Classic aliasing trap.",
        ),
        realCase(
          "alias-bug",
          "The parser that corrupted its input",
          "A log parser kept a 'current line' slice and appended fields to it while also reslicing it for the previous record.",
          "Records intermittently contained fields from the NEXT record — corruption that looked random.",
          "append wrote into spare capacity shared with the resliced previous record — the aliasing trap.",
          "Fixed by copying the record slice before appending (append([]T(nil), s...) or full slice expression s[:len:len] to cap the capacity).",
        ),
      ],
    },
    {
      id: "maps",
      title: "Maps: hash tables, keys, and concurrency",
      simpler:
        "A map is a coat-check desk: you hand it a claim tag (the key), it gives you your coat (the value) in roughly constant time regardless of how many coats hang there.",
      blocks: [
        text(
          "map-1",
          `Go maps are **hash tables**: average O(1) lookup/insert/delete. Iteration order is **randomized** — never rely on it (sort keys if you need order).

**Keys must be comparable**: numbers, strings, bools, pointers, structs/arrays of comparable fields. Slices, maps and funcs can't be keys.

**Concurrency**: multiple goroutines may READ a map safely, but ANY concurrent write — or read+write — can panic ('concurrent map writes') or corrupt. Guard writes with sync.Mutex, or use sync.Map for specific high-contention read-heavy cases.

Two-value read: \`v, ok := m[k]\` distinguishes missing keys from zero values.`,
        ),
        code(
          "map-code",
          "go",
          `package main

import "fmt"

func main() {
    ages := map[string]int{"ann": 30, "bob": 25}
    ages["cat"] = 3
    delete(ages, "bob")

    v, ok := ages["zed"]  // missing key
    fmt.Println(v, ok)    // 0 false

    // keys must be comparable — this fails to compile:
    // m := map[[]int]string{}  // invalid: slice is not comparable

    // iteration order is random
    for k, v := range ages {
        fmt.Println(k, v)
    }
}`,
          "Maps: O(1) average, comparable keys only, writes need sync",
        ),
        question(
          "map-q",
          "map-impl",
          "Which can NOT be a map key in Go?",
          {
            slice: "A []int slice — slices aren't comparable",
            struct: "A struct of strings — comparable",
            ptr: "A *int pointer — comparable",
          },
          "slice",
          "Map keys need comparability (== must be meaningful). Slices, maps and funcs aren't comparable — arrays and structs of comparable fields are.",
        ),
        question(
          "map-q2",
          "map-concurrency",
          "100 goroutines read a map while 1 writes to it occasionally. Safe?",
          {
            no: "No — any concurrent read+write can panic or corrupt; guard with a mutex",
            yes: "Yes — reads are always safe",
            reads: "Yes if reads use the two-value form",
          },
          "no",
          "Go maps allow concurrent reads, but mixing reads with writes is unsafe — the runtime detects it and panics. Use sync.Mutex or sync.Map.",
        ),
        realCase(
          "concurrent-map",
          "The panic that only happened in prod",
          "A metrics endpoint read a shared map while the background flusher wrote to it — fine in tests with -race off, deadly under load.",
          "Random 'fatal error: concurrent map read and map write' crashes in production.",
          "The map was shared across goroutines without synchronization — reads alone are safe, but read+write races panic.",
          "Wrapped all map access in sync.RWMutex (read lock for reads, write lock for writes) — or switched to sync.Map for the read-heavy path.",
        ),
      ],
    },
    {
      id: "nil-empty",
      title: "nil vs empty, and the slices/maps packages",
      simpler:
        "An empty box and no box at all are different things — nil means 'never made', empty means 'made, holds nothing'. JSON serializes them differently, which is why the distinction survives.",
      blocks: [
        text(
          "nil-1",
          `**nil slice/map** = never allocated; **empty** = allocated, zero elements. Both work with len/range, but:

- JSON: nil slice → \`null\`, empty slice → \`[]\`; nil map → \`null\`, empty map → \`{}\`
- append works on nil slices (allocates on first append)
- Writing to nil map panics — reading is safe
- reflect.DeepEqual distinguishes them

**slices package** (Go 1.21+): \`slices.Sort\`, \`slices.Contains\`, \`slices.Clone\`, \`slices.Equal\` — generics-based helpers replacing hand-rolled loops.

**maps package**: \`maps.Clone\`, \`maps.Copy\`, \`maps.Keys\` (returns iterator in Go 1.23+), \`maps.Equal\`.`,
        ),
        code(
          "nil-code",
          "go",
          `package main

import (
    "encoding/json"
    "fmt"
    "slices"
)

func main() {
    var nilSlice []int          // nil
    emptySlice := []int{}       // allocated, empty
    b1, _ := json.Marshal(nilSlice)
    b2, _ := json.Marshal(emptySlice)
    fmt.Println(string(b1), string(b2)) // null []

    nums := []int{3, 1, 2}
    slices.Sort(nums)
    fmt.Println(nums)                    // [1 2 3]
    fmt.Println(slices.Contains(nums, 2)) // true
}`,
          "nil vs empty matters for JSON; slices/maps packages replace hand-rolled helpers",
        ),
        question(
          "nil-q",
          "nil-vs-empty",
          "var s []int marshals to what in JSON?",
          {
            null: "null — nil slices serialize as null",
            empty: "[] — always an array",
            omit: "The field is omitted",
          },
          "null",
          "encoding/json distinguishes nil (null) from empty ([]) — API consumers see the difference.",
        ),
        question(
          "pkg-q",
          "nil-vs-empty",
          "What's the modern way to sort a []string in Go 1.21+?",
          {
            slices: "slices.Sort(s) — generic, no sort.Strings needed",
            sort: "sort.Strings(s) — the old way still works",
            manual: "Write your own loop",
          },
          "slices",
          "The slices package provides generic Sort/Contains/Clone/Equal — sort.Strings still works but slices.Sort handles any ordered type.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Choosing between slices, arrays, and maps",
      "Debugging append/aliasing bugs",
      "Deciding how to share collections across goroutines",
    ],
    avoid: [
      "Struct design and embedding — go-structs topic",
      "Interface-based collection abstractions — go-interfaces",
    ],
  },

  explain: {
    prompt: "Explain why b := a on slices doesn't copy, and when append reallocates vs writes in place.",
    modelAnswer:
      "A slice is a header (pointer+len+cap) over a shared backing array — assignment copies the header only, so both slices see the same elements. append writes in place when len < cap (spare capacity exists) and reallocates a bigger array when len == cap. The in-place case is the aliasing trap: other slices sharing the array can observe the write.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-header",
      "slice-descriptor",
      "b := a where a is a slice copies…",
      {
        header: "Only the slice header — the backing array is shared",
        elements: "All elements into a new array",
        nothing: "Nothing — b is nil",
      },
      "header",
      "Slice assignment copies pointer+len+cap; elements live in the shared backing array.",
    ),
    reviewQuestion(
      "rq-append",
      "append-realloc",
      "The #1 append bug is…",
      {
        assign: "Not assigning the result — append returns a new header",
        cap: "Using too much capacity",
        nil: "Appending to nil slices",
      },
      "assign",
      "append may reallocate; the returned slice must be assigned or the element is lost.",
    ),
    reviewQuestion(
      "rq-alias",
      "append-realloc",
      "Two slices share a backing array. append to one with spare cap…",
      {
        leak: "Writes into shared space — the other slice can observe it",
        safe: "Always reallocates — no leak",
        panic: "Panics immediately",
      },
      "leak",
      "In-place appends write into shared capacity — the classic aliasing trap.",
    ),
    reviewQuestion(
      "rq-mapkey",
      "map-impl",
      "Valid Go map keys must be…",
      {
        comparable: "Comparable types — slices/maps/funcs are invalid",
        any: "Any type including slices",
        string: "Only strings",
      },
      "comparable",
      "Keys need == semantics; slices, maps and funcs aren't comparable.",
    ),
    reviewQuestion(
      "rq-maprace",
      "map-concurrency",
      "Concurrent map access rule is…",
      {
        writes: "Reads can be concurrent; any write mixed with access needs sync",
        all: "All access needs a lock",
        safe: "Maps are fully thread-safe",
      },
      "writes",
      "Concurrent reads are safe; read+write or write+write races panic — guard with mutex or sync.Map.",
    ),
  ],

  summary: [
    "Slices = pointer+len+cap over a shared backing array; assignment shares it.",
    "append returns a new header — always assign; it reallocates only when cap is full.",
    "In-place appends leak into aliased slices — the classic trap.",
    "Maps are hash tables: O(1) average, comparable keys only, random iteration order.",
    "Concurrent map reads are safe; any write needs synchronization.",
    "nil vs empty matters for JSON (null vs []) and reflect.DeepEqual.",
    "slices/maps packages (Go 1.21+) provide generic Sort/Contains/Clone/Copy helpers.",
  ],

  sources: [
    { label: "go.dev — Go slices: usage and internals", url: "https://go.dev/blog/slices-intro" },
    { label: "go.dev — Maps in Go", url: "https://go.dev/blog/maps" },
    { label: "pkg.go.dev — slices package", url: "https://pkg.go.dev/slices" },
    { label: "pkg.go.dev — maps package", url: "https://pkg.go.dev/maps" },
    { label: "go.dev — Effective Go: slices and maps", url: "https://go.dev/doc/effective_go#slices" },
    { label: "go.dev — sync.Map docs", url: "https://pkg.go.dev/sync#Map" },
  ],
};
