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
  topicId: "go-slices",
  title: "Slices: len, cap, sharing, and append",
  mystery:
    "s1 := []int{1,2,3}; s2 := s1[:2]; s2[0] = 99 — and s1[0] is now 99 too. You only 'copied' a slice. Meanwhile append(s, x) sometimes modifies the original and sometimes doesn't. What is a slice actually?",
  minutes: 15,
  lang: "go",
  requires: ["go-basics", "go-pointers-strings"],

  shortAnswer:
    "A slice is a descriptor (pointer + len + cap) over a backing array — assignment shares the array, so mutations are visible through all slices. append reuses spare capacity or reallocates; its result must be assigned. slices and maps packages provide modern helpers.",

  ideas: [
    { id: "slice-descriptor", text: "Slice = ptr + len + cap over a backing array; assignment copies the descriptor, shares the array" },
    { id: "len-vs-cap", text: "len = visible elements; cap = total capacity of backing array — append uses cap before reallocating" },
    { id: "append-rules", text: "append reuses capacity in place or reallocates — always assign the result" },
    { id: "sharing", text: "Slicing shares the backing array — mutations through one slice affect others" },
    { id: "nil-vs-empty", text: "nil slice vs empty slice differ — make() creates usable empty; nil works with append/range" },
    { id: "slices-pkg", text: "slices package (Go 1.21+): Sort, Contains, Clone, Compact — replaces sort + manual loops" },
  ],

  misconceptions: [
    {
      id: "slice-copies",
      belief: "s2 := s1 copies the slice",
      correction: "It copies the descriptor (ptr+len+cap) — both point to the SAME backing array. Mutations are shared.",
    },
    {
      id: "append-inplace",
      belief: "append always modifies the slice in place",
      correction: "append may reallocate — the result must be assigned (s = append(s, x)). Ignoring it can lose the new element.",
    },
    {
      id: "cap-len",
      belief: "cap and len are interchangeable",
      correction: "len = elements you can index; cap = backing array size. append fills cap before growing.",
    },
    {
      id: "nil-broken",
      belief: "nil slices are unusable",
      correction: "nil slices work with append, range, len — they're just empty. Only indexing panics.",
    },
  ],

  sections: [
    {
      id: "model",
      title: "What a slice actually is",
      simpler:
        "A slice is a window into a bigger array — the window has a position (pointer), a visible size (len), and a maximum size (cap). Two windows on the same array see the same data.",
      blocks: [
        text(
          "model-1",
          `A slice is a **descriptor**: \`{ptr *T, len int, cap int}\` — pointer to backing array, visible length, total capacity.

\`\`\`go
a := [5]int{1,2,3,4,5}   // array — fixed size
s := a[1:4]              // slice — ptr=&a[1], len=3, cap=4
\`\`\`

**Assignment shares**: \`s2 := s1\` copies the descriptor — both point to the same array. \`s2[0] = 99\` changes what \`s1[0]\` sees.

**len vs cap**: len = elements you can index (s[0]..s[len-1]); cap = backing array size from ptr. \`cap(s) - len(s)\` = spare room append can use without reallocating.

**Slicing shares**: \`s2 := s1[:2]\` — s2 sees first 2 elements of the SAME array. Mutations affect both.

**To copy**: \`slices.Clone(s1)\` or manual copy — creates independent backing array.`,
        ),
        code(
          "model-code",
          "go",
          `package main

import "fmt"

func main() {
    a := []int{1, 2, 3, 4, 5}
    s1 := a[:3]   // ptr=a[0], len=3, cap=5
    s2 := a[2:]   // ptr=a[2], len=3, cap=3

    s1[0] = 99    // modifies a[0]
    fmt.Println(a) // [99 2 3 4 5] — shared!
    fmt.Println(s2) // [3 4 5] — s2 starts at a[2]
}`,
          "s1 and s2 share a's backing array — s1[0]=99 shows in a",
        ),
        question(
          "desc-q",
          "slice-descriptor",
          "s2 := s1 — what does s2 share with s1?",
          {
            array: "The backing array — mutations through either are visible in both",
            copy: "An independent copy",
            nothing: "Nothing — fully independent",
          },
          "array",
          "Slice assignment copies ptr+len+cap — both descriptors point to the same backing array. s2[0]=x changes s1[0].",
        ),
        question(
          "lencap-q",
          "len-vs-cap",
          "For s := make([]int, 3, 10): len(s) and cap(s) are…",
          {
            three10: "len=3, cap=10 — 3 visible, 10 capacity",
            ten3: "len=10, cap=3",
            same: "Both 3",
          },
          "three10",
          "make([]T, len, cap) — len=3 elements visible, cap=10 backing array size. append uses the 7 spare slots before reallocating.",
        ),
      ],
    },
    {
      id: "append",
      title: "append: growth and the assignment rule",
      simpler:
        "append is like adding books to a shelf — if there's room (cap > len), it slides them in. If not, it gets a bigger shelf and moves everything. You must take the new shelf location.",
      blocks: [
        text(
          "append-1",
          `**append(s, x)** adds elements — returns the new slice:

\`\`\`go
s := []int{1, 2}
s = append(s, 3)   // MUST assign — may reallocate
\`\`\`\n
**Growth strategy**: if cap > len, append writes in place (fast). If cap == len, it allocates a new array (~2x growth for small slices), copies, returns new descriptor.

**The assignment rule**: append can reallocate — ignoring the result loses data:

\`\`\`go
s := make([]int, 0, 1)
s = append(s, 1) // cap full → realloc
s = append(s, 2) // another realloc — s updated each time
// WRONG: append(s, 3) without assignment — result discarded
\`\`\`

**append patterns**:
- \`append(s, x)\` — single element
- \`append(s, xs...)\` — spread slice
- \`append([]T{}, s...)\` — copy pattern (pre-1.21; use slices.Clone now)

**slices package** (Go 1.21+): \`slices.Clone\`, \`slices.Concat\`, \`slices.Compact\`, \`slices.Sort\`, \`slices.Contains\`, \`slices.BinarySearch\` — modern replacements for manual loops.`,
        ),
        code(
          "append-code",
          "go",
          `package main

import (
    "fmt"
    "slices"
)

func main() {
    s := make([]int, 0, 2)
    s = append(s, 1) // len=1 cap=2
    s = append(s, 2) // len=2 cap=2 — full
    s = append(s, 3) // len=3 cap=4 — REALLOCATED

    // slices package helpers
    cloned := slices.Clone(s)  // independent copy
    sorted := slices.Clone(s)
    slices.Sort(sorted)
    fmt.Println(slices.Contains(s, 2)) // true
}`,
          "append may reallocate — always assign; slices pkg has modern helpers",
        ),
        question(
          "assign-q",
          "append-rules",
          "Why must you write s = append(s, x)?",
          {
            realloc: "append may reallocate — the result has the new ptr/len/cap",
            required: "Go requires it",
            style: "It's just convention",
          },
          "realloc",
          "append returns a new descriptor — if it reallocated, the old s still points to the old array. Ignoring the result loses the appended element.",
        ),
        question(
          "growth-q",
          "append-rules",
          "When does append reallocate vs write in place?",
          {
            cap: "In place if cap > len; reallocates when cap == len",
            always: "Always reallocates",
            never: "Never reallocates",
          },
          "cap",
          "append uses spare capacity first — if cap > len it writes in place. When full (cap==len), it allocates ~2x and copies.",
        ),
      ],
    },
    {
      id: "nil-maps-pkg",
      title: "nil vs empty, and the slices/maps packages",
      simpler:
        "A nil slice is an empty box with no box — it works for reading and appending but has no backing array yet. The slices/maps packages are a Swiss Army knife replacing manual loops.",
      blocks: [
        text(
          "nil-1",
          `**nil vs empty slice**:

\`\`\`go
var s []int        // nil — ptr=nil, len=0, cap=0
s2 := []int{}      // empty — ptr=valid, len=0, cap=0
s3 := make([]int,0) // empty, allocated
\`\`\`

Both work with \`append\`, \`range\`, \`len\` — nil just has no backing array. Difference matters for JSON (nil → null, empty → []) and reflect.DeepEqual.

**maps package** (Go 1.21+): \`maps.Clone\`, \`maps.Copy\`, \`maps.Equal\`, \`maps.DeleteFunc\` — map utilities replacing manual loops.

**slices package highlights**:
- \`slices.Sort(s)\` — pdqsort, faster than sort.Ints for most cases
- \`slices.BinarySearch(s, x)\` — requires sorted
- \`slices.Compact(s)\` — removes consecutive duplicates in place
- \`slices.Delete(s, i, j)\` — removes range, zeroes tail
- \`slices.Insert(s, i, v...)\` — inserts at index

Both packages work on any ordered/comparable type — generics in action.`,
        ),
        code(
          "pkg-code",
          "go",
          `package main

import (
    "fmt"
    "maps"
    "slices"
)

func main() {
    // maps package
    m1 := map[string]int{"a": 1}
    m2 := maps.Clone(m1)     // independent copy
    maps.Copy(m2, map[string]int{"b": 2})
    fmt.Println(maps.Equal(m1, m2)) // false

    // slices package
    s := []int{3, 1, 2}
    slices.Sort(s)                    // [1 2 3]
    i, found := slices.BinarySearch(s, 2) // i=1, found=true
    fmt.Println(i, found)
}`,
          "maps and slices packages provide clone/sort/search/delete utilities",
        ),
        question(
          "nil-q",
          "nil-vs-empty",
          "var s []int vs s := []int{} — practical difference?",
          {
            json: "JSON marshals nil as null, empty as []; both work with append/range",
            broken: "nil is unusable",
            same: "No difference ever",
          },
          "json",
          "nil and empty both support append/range/len — but marshal differently (null vs []) and DeepEqual treats them differently.",
        ),
        question(
          "pkg-q",
          "slices-pkg",
          "slices.Sort replaced what?",
          {
            sortpkg: "sort.Ints/sort.Strings — generics work on any ordered type",
            nothing: "Nothing — still needed",
            custom: "Custom sort functions",
          },
          "sortpkg",
          "slices.Sort works on any cmp.Ordered type via generics — replaces sort.Ints, sort.Strings, etc. with one function.",
        ),
        realCase(
          "slice-alias",
          "The cache that corrupted itself",
          "A cache stored slices and returned them to callers — callers modified the 'copies' and corrupted the cache.",
          "Cached data changed unexpectedly; stale entries appeared correct but had wrong values.",
          "Returning s[:len] shares the backing array — caller mutations affected the cache's internal state.",
          "Returned slices.Clone(cached) — independent copies. Callers can modify freely without affecting the cache.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Dynamic arrays — slices over fixed arrays",
      "Appending with capacity planning — make([]T, 0, n) when size known",
      "Independent copies — slices.Clone when sharing is dangerous",
      "Modern utilities — slices.Sort, maps.Clone, slices.BinarySearch",
    ],
    avoid: [
      "Assuming slice assignment copies — it shares the backing array",
      "Ignoring append's return value",
      "s[:] tricks for copying — use slices.Clone",
    ],
  },

  explain: {
    prompt: "Explain why s2 := s1 doesn't copy a slice and how to actually copy one.",
    modelAnswer:
      "A slice is a descriptor (ptr+len+cap), not the data itself. s2 := s1 copies the descriptor — both point to the same backing array, so mutations through either are visible in both. To copy, use slices.Clone(s1) which allocates a new backing array, or append([]T{}, s...) for older Go versions.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-desc",
      "slice-descriptor",
      "A slice contains…",
      {
        ptrlencap: "ptr + len + cap — descriptor over a backing array",
        data: "The actual data inline",
        array: "A fixed array",
      },
      "ptrlencap",
      "Slice = {ptr, len, cap} — points to backing array, len visible elements, cap total capacity.",
    ),
    reviewQuestion(
      "rq-share",
      "sharing",
      "s2 := s1[:2] means…",
      {
        shared: "s2 shares s1's backing array — mutations visible in both",
        copy: "s2 is a copy",
        new: "s2 is independent",
      },
      "shared",
      "Slicing creates a new descriptor on the SAME array — s2[0]=x changes s1[0].",
    ),
    reviewQuestion(
      "rq-append",
      "append-rules",
      "append must be assigned because…",
      {
        realloc: "It may reallocate — result has new ptr/len/cap",
        syntax: "Go requires it",
        convention: "Convention only",
      },
      "realloc",
      "append returns updated descriptor — ignoring it loses appended elements when reallocation happens.",
    ),
    reviewQuestion(
      "rq-cap",
      "len-vs-cap",
      "cap(s) - len(s) represents…",
      {
        spare: "Spare capacity append can use without reallocating",
        used: "Elements used",
        total: "Total elements",
      },
      "spare",
      "Spare capacity = room for append before reallocation — make([]T, 0, n) preallocates.",
    ),
    reviewQuestion(
      "rq-nil",
      "nil-vs-empty",
      "nil slice vs empty slice…",
      {
        json: "Both work with append/range; differ in JSON (null vs []) and DeepEqual",
        broken: "nil is broken",
        same: "Identical always",
      },
      "json",
      "nil and empty slices both support append/range — but marshal differently and DeepEqual distinguishes them.",
    ),
    reviewQuestion(
      "rq-slicespkg",
      "slices-pkg",
      "slices.Clone does what?",
      {
        copy: "Creates independent copy with new backing array",
        ref: "Returns reference",
        sort: "Sorts the slice",
      },
      "copy",
      "slices.Clone allocates new backing array — independent copy safe from shared mutations.",
    ),
  ],

  summary: [
    "Slice = {ptr, len, cap} descriptor over backing array — assignment shares the array.",
    "len = visible elements; cap = backing array capacity; spare = cap - len.",
    "Slicing shares backing array — mutations through one slice affect others.",
    "append uses spare cap or reallocates — ALWAYS assign the result.",
    "append growth ~2x for small slices; preallocate with make([]T, 0, n).",
    "nil and empty slices both work with append/range — differ in JSON/DeepEqual.",
    "slices pkg (Go 1.21+): Clone, Sort, Contains, BinarySearch, Compact.",
    "maps pkg: Clone, Copy, Equal, DeleteFunc.",
  ],

  sources: [
    { label: "go.dev — Slice types", url: "https://go.dev/ref/spec#Slice_types" },
    { label: "go.dev — Effective Go: slices", url: "https://go.dev/doc/effective_go#slices" },
    { label: "pkg.go.dev — slices package", url: "https://pkg.go.dev/slices" },
    { label: "pkg.go.dev — maps package", url: "https://pkg.go.dev/maps" },
    { label: "go.dev — Go 1.21 release notes (slices/maps)", url: "https://go.dev/doc/go1.21#new-packages" },
    { label: "go.dev — Blog: slices vs arrays", url: "https://go.dev/blog/slices-intro" },
  ],
};
