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
  topicId: "go-functions-loops",
  title: "Closures, variadic functions, and modern for loops",
  mystery:
    "Before Go 1.22, this classic bug captured every goroutine's loop variable — all printed '3' instead of 0,1,2. Go 1.22 'fixed' it silently. And a function can return another function that remembers its variables forever. How do closures and the new loop semantics work?",
  minutes: 15,
  lang: "go",
  requires: ["go-basics"],

  shortAnswer:
    "Closures capture variables by reference — they remember and can mutate them. Variadic functions accept ...T for flexible arg counts. Go 1.22 changed for loops: each iteration gets fresh loop variables (no more capture bugs), and range over int (for i := range 10) was added.",

  ideas: [
    { id: "closures", text: "Closures capture variables by reference — remember state, can mutate captured vars" },
    { id: "closure-escape", text: "Captured variables escape to heap — they outlive the function that created them" },
    { id: "variadic", text: "func f(xs ...T) accepts variable args — xs is []T inside, can pass slice with f(s...)" },
    { id: "loop-vars-122", text: "Go 1.22: each iteration gets fresh loop vars — old capture bugs fixed" },
    { id: "range-int", text: "Go 1.22: for i := range n iterates 0..n-1 over ints" },
    { id: "defer-order", text: "defer runs LIFO at function return — stack-like cleanup order" },
  ],

  misconceptions: [
    {
      id: "capture-copy",
      belief: "Closures capture a copy of variables",
      correction: "Closures capture variables BY REFERENCE — all closures sharing a var see the same storage. Mutations are visible to all.",
    },
    {
      id: "variadic-slice",
      belief: "f(s...) and f(s) do the same thing for variadic f",
      correction: "f(s) passes s as ONE argument (a []T); f(s...) spreads it. For func(...int), need s... to pass slice elements.",
    },
    {
      id: "loop-vars-old",
      belief: "Loop variable capture bugs still exist in Go",
      correction: "Go 1.22 fixed it — each iteration gets fresh variables. Old workaround (v := v inside loop) is no longer needed.",
    },
    {
      id: "defer-now",
      belief: "defer runs immediately",
      correction: "defer schedules for function RETURN — runs LIFO when function exits, not when the defer statement executes.",
    },
  ],

  sections: [
    {
      id: "closures",
      title: "Closures: functions that remember",
      simpler:
        "A closure is a recipe that keeps its ingredients on the counter — every time you cook, the counter still has what you left. Multiple cooks share the same counter.",
      blocks: [
        text(
          "clo-1",
          `**Closures** capture variables by reference — the function "remembers" them after the outer function returns:

\`\`\`go
func counter() func() int {
    count := 0
    return func() int {
        count++        // captures count by reference
        return count
    }
}

c := counter()
c() // 1
c() // 2 — count persists!
\`\`\`

**Reference semantics**: all closures sharing a variable see mutations — two closures from the same scope share state.

**Escape to heap**: captured variables outlive the function — Go moves them to heap so they survive return. This is why closures are "expensive" relative to plain functions.

**Common uses**: callbacks, middleware, defer-like cleanup, generators (return func that yields next value), memoization.`,
        ),
        code(
          "clo-code",
          "go",
          `package main

import "fmt"

func makeAdder(n int) func(int) int {
    return func(x int) int {
        return x + n // captures n
    }
}

func main() {
    add5 := makeAdder(5)
    add10 := makeAdder(10)
    fmt.Println(add5(3))  // 8
    fmt.Println(add10(3)) // 13 — separate n for each closure
}`,
          "Each closure captures its own n — add5 and add10 are independent",
        ),
        question(
          "clo-q",
          "closures",
          "Two closures from counter() share the count variable — c1() then c2() returns…",
          {
            shared: "Shared state — c2 sees c1's increment (returns 2)",
            separate: "Separate copies — c2 returns 1",
            error: "Compile error",
          },
          "shared",
          "Closures capture by reference — both share the same count variable. c1() makes it 1, c2() makes it 2.",
        ),
        question(
          "escape-q",
          "closure-escape",
          "Why do captured variables escape to heap?",
          {
            survive: "They must outlive the function — stack memory dies on return, heap persists",
            speed: "For speed",
            share: "To share between goroutines",
          },
          "survive",
          "The closure may outlive its creator — captured vars move to heap so they survive after the outer function returns.",
        ),
      ],
    },
    {
      id: "variadic",
      title: "Variadic functions",
      simpler:
        "A variadic function is a smoothie shop — you can throw in 1 fruit or 5, and it blends them all into one drink. The recipe accepts any number of ingredients.",
      blocks: [
        text(
          "var-1",
          `**Variadic** \`...T\`: function accepts any number of T arguments — inside, they're a \`[]T\` slice.

\`\`\`go
func sum(nums ...int) int {
    total := 0
    for _, n := range nums { total += n }
    return total
}

sum(1, 2, 3)     // 6
sum()           // 0 — empty slice
sum(slice...)   // spread slice as args
\`\`\`

**...T must be last** parameter — \`func f(a int, rest ...string)\`.

**Passing slices**: \`f(s...)\` spreads elements; \`f(s)\` passes the slice itself as one arg (type error if f expects ...int and s is []int — need s...).

**Common**: \`fmt.Println(a ...any)\`, \`append(slice, elems...)\` — the ... syntax appears throughout stdlib.`,
        ),
        code(
          "var-code",
          "go",
          `package main

import "fmt"

func greet(prefix string, names ...string) {
    for _, n := range names {
        fmt.Println(prefix, n)
    }
}

func main() {
    greet("Hello", "Alice", "Bob") // variadic args
    greet("Hi")                    // zero variadic args OK

    names := []string{"Carol", "Dan"}
    greet("Hey", names...)         // spread slice
}`,
          "Variadic accepts 0+ args; s... spreads a slice",
        ),
        question(
          "var-q",
          "variadic",
          "func f(nums ...int) — inside f, nums is…",
          {
            slice: "A []int slice containing all arguments",
            int: "An int",
            list: "A linked list",
          },
          "slice",
          "Variadic args become a slice inside the function — nums is []int, iterate with range.",
        ),
        question(
          "spread-q",
          "variadic",
          "To pass []int{1,2,3} to func(...int), you write…",
          {
            dots: "f(slice...) — spread operator",
            plain: "f(slice) — same thing",
            loop: "Loop and call f(1), f(2), f(3)",
          },
          "dots",
          "f(s...) spreads slice elements as individual args. f(s) would be a type error — s is []int, not int.",
        ),
      ],
    },
    {
      id: "loops",
      title: "Modern for loops: Go 1.22 changes",
      simpler:
        "Go 1.22 gave each loop iteration its own fresh variables — like giving each diner their own plate instead of sharing one. The old 'capture bug' can't happen anymore.",
      blocks: [
        text(
          "loop-1",
          `**Go 1.22 loop changes** (https://go.dev/doc/go1.22):

**Per-iteration variables**: each iteration of a for/range loop gets NEW copies of loop variables — closures capture independent values:

\`\`\`go
// Go 1.21 and earlier — BUG:
for i := 0; i < 3; i++ {
    go func() { fmt.Println(i) }() // all print 3!
}

// Go 1.22+ — FIXED:
for i := 0; i < 3; i++ {
    go func() { fmt.Println(i) }() // prints 0, 1, 2 (some order)
}
\`\`\`

The old workaround \`v := v\` inside the loop is no longer needed.

**Range over int**: \`for i := range 10\` iterates 0-9 — no slice needed:

\`\`\`go
for i := range 10 { fmt.Println(i) } // 0..9
\`\`\`

**Loop var scope**: variables declared in for init are scoped to the loop; range vars are per-iteration since 1.22.`,
        ),
        code(
          "loop-code",
          "go",
          `package main

import (
    "fmt"
    "time"
)

func main() {
    // Go 1.22+: each iteration has its own i
    for i := 0; i < 3; i++ {
        i := i // no longer needed, but harmless
        go func() {
            time.Sleep(10 * time.Millisecond)
            fmt.Println(i) // 0, 1, or 2 — independent
        }()
    }
    time.Sleep(50 * time.Millisecond)

    // range over int — Go 1.22+
    for i := range 5 {
        fmt.Print(i, " ") // 0 1 2 3 4
    }
}`,
          "Go 1.22: fresh loop vars per iteration; range over int works",
        ),
        question(
          "loop-q",
          "loop-vars-122",
          "What changed in Go 1.22 for loop variables?",
          {
            fresh: "Each iteration gets fresh variables — closures capture independent values",
            same: "Nothing changed",
            slower: "Loops got slower",
          },
          "fresh",
          "Go 1.22 gives each iteration new loop variables — the classic 'all goroutines print 3' bug is fixed. Old v:=v workaround unnecessary.",
        ),
        question(
          "rangeint-q",
          "range-int",
          "for i := range 10 does what?",
          {
            count: "Iterates i from 0 to 9 — range over int (Go 1.22+)",
            error: "Compile error — can't range over int",
            once: "Runs once with i=10",
          },
          "count",
          "Go 1.22 added range-over-int — for i := range n iterates 0 to n-1, like a C-style for but cleaner.",
        ),
        realCase(
          "loop-capture",
          "The goroutines that all printed the last value",
          "A worker pool spawned goroutines in a loop — every worker printed the same final index instead of its own.",
          "All workers processed the same task; others never ran.",
          "Pre-Go 1.22 loop variable capture — all closures shared one i variable.",
          "Either upgraded to Go 1.22+ (fresh vars per iteration) or added i := i inside the loop as the old workaround.",
        ),
      ],
    },
    {
      id: "defer",
      title: "Defer: scheduled cleanup",
      simpler:
        "defer is a 'when I'm done, do this' note you leave for your future self — it runs automatically when the function exits, in reverse order like stacking plates.",
      blocks: [
        text(
          "defer-1",
          `**defer** schedules a function call to run when the surrounding function returns — LIFO order:

\`\`\`go
func process() {
    f, _ := os.Open("file")
    defer f.Close()        // runs at return, guaranteed

    defer fmt.Println("second") // runs FIRST (LIFO)
    defer fmt.Println("first")  // runs SECOND

    // ... work
} // prints "second" then "first", then f.Close()
\`\`\`

**Arguments evaluated immediately**, function runs at return:

\`\`\`go
defer fmt.Println(x) // x evaluated NOW, printed at return
x = 42                // doesn't affect deferred call
\`\`\`

**Named return values + defer**: defer can modify named returns — used for error handling patterns.

**Common uses**: file.Close(), mutex.Unlock(), response.Body.Close(), recover() in deferred function.`,
        ),
        code(
          "defer-code",
          "go",
          `package main

import "fmt"

func main() {
    defer fmt.Println("world")
    fmt.Println("hello")
} // prints: hello, then world

func withDefer() (result string) {
    defer func() {
        result += " (deferred)" // modifies named return
    }()
    return "value"
} // returns "value (deferred)"`,
          "defer runs at return, LIFO; can modify named return values",
        ),
        question(
          "defer-q",
          "defer-order",
          "Multiple defers run in what order?",
          {
            lifo: "LIFO — last deferred runs first (stack order)",
            fifo: "FIFO — first deferred runs first",
            random: "Random order",
          },
          "lifo",
          "defer is LIFO — like a stack. Last defer registered runs first when function returns.",
        ),
        question(
          "defer-q2",
          "defer-order",
          "defer fmt.Println(x) where x changes later — what prints?",
          {
            old: "The value of x at defer time — arguments evaluated immediately",
            new: "The final value of x",
            empty: "Nothing",
          },
          "old",
          "defer evaluates arguments immediately but runs the function at return — captures x's value at defer statement, not at return.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Stateful callbacks and middleware — closures",
      "Variable argument counts — variadic ...T",
      "Guaranteed cleanup — defer for Close/Unlock",
      "Loop + goroutine patterns — Go 1.22 fresh vars",
    ],
    avoid: [
      "Assuming closures copy variables — they capture by reference",
      "v := v workaround — unnecessary since Go 1.22",
      "defer in hot loops — accumulates until function returns",
    ],
  },

  explain: {
    prompt: "Explain the Go 1.22 loop variable change and why it matters.",
    modelAnswer:
      "Before Go 1.22, loop variables were reused across iterations — closures capturing them all saw the final value (the classic 'all goroutines print 3' bug). Go 1.22 gives each iteration fresh variables, fixing the bug at the language level. The old workaround of declaring v := v inside the loop is no longer needed. Go 1.22 also added range-over-int for cleaner counting loops.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-closure",
      "closures",
      "Closures capture variables…",
      {
        reference: "By reference — shared state, mutations visible to all",
        copy: "By copy — independent",
        value: "By value",
      },
      "reference",
      "Closures capture by reference — all closures sharing a var see the same storage and mutations.",
    ),
    reviewQuestion(
      "rq-variadic",
      "variadic",
      "Inside func f(xs ...int), xs is…",
      {
        slice: "A []int slice of all arguments",
        int: "An int",
        array: "A fixed array",
      },
      "slice",
      "Variadic args become a slice — iterate with range, pass slices with f(s...).",
    ),
    reviewQuestion(
      "rq-122",
      "loop-vars-122",
      "Go 1.22 changed loop variables to…",
      {
        fresh: "Fresh per iteration — capture bugs fixed",
        same: "Same as before",
        removed: "Removed loop vars",
      },
      "fresh",
      "Each iteration gets new variables — closures capture independent values, old bugs gone.",
    ),
    reviewQuestion(
      "rq-rangeint",
      "range-int",
      "for i := range 10 iterates…",
      {
        zero: "i from 0 to 9",
        one: "i from 1 to 10",
        once: "Once with i=10",
      },
      "zero",
      "Range over int (Go 1.22+) iterates 0 to n-1 — clean counting without a slice.",
    ),
    reviewQuestion(
      "rq-defer",
      "defer-order",
      "defer runs…",
      {
        return: "At function return, LIFO order — args evaluated immediately",
        now: "Immediately",
        random: "Random order",
      },
      "return",
      "defer schedules for return — LIFO execution, arguments evaluated at defer time.",
    ),
    reviewQuestion(
      "rq-spread",
      "variadic",
      "To pass a slice to a variadic function…",
      {
        dots: "Use f(s...) — spread operator",
        plain: "f(s) works",
        loop: "Must loop manually",
      },
      "dots",
      "f(s...) spreads slice elements as args; f(s) is a type error for ...T parameters.",
    ),
  ],

  summary: [
    "Closures capture variables by reference — shared mutable state.",
    "Captured vars escape to heap — they outlive the creating function.",
    "Variadic ...T accepts 0+ args — inside it's a []T slice.",
    "f(s...) spreads a slice; ...T must be the last parameter.",
    "Go 1.22: fresh loop variables per iteration — capture bugs fixed.",
    "Go 1.22: for i := range n iterates 0 to n-1 over ints.",
    "defer runs LIFO at function return — args evaluated immediately.",
    "defer can modify named return values — used in error handling.",
  ],

  sources: [
    { label: "go.dev — Go 1.22 release notes (loop vars, range-over-int)", url: "https://go.dev/doc/go1.22" },
    { label: "go.dev — Spec: Function declarations (variadic)", url: "https://go.dev/ref/spec#Function_declarations" },
    { label: "go.dev — Spec: For statements with range", url: "https://go.dev/ref/spec#For_statements_with_range_clause" },
    { label: "go.dev — Effective Go: defer", url: "https://go.dev/doc/effective_go#defer" },
    { label: "go.dev — Blog: loop var semantics", url: "https://go.dev/blog/loopvar-preview" },
  ],
};
