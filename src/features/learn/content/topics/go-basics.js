import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "go-basics",
  title: "Go basics: syntax, types, and the toolchain",
  mystery:
    "A JavaScript function returns undefined for a missing key; the same lookup in Go returns the zero value — 0, \"\", or false — with no error at all. Your bug report says 'the count was 0', but the map never had the key. What is Go's rule that makes this possible?",
  minutes: 25,
  lang: "go",
  requires: [],

  shortAnswer:
    "Go is a compiled, statically typed language built for simplicity: every variable has a type, every declared variable gets a zero value, := infers types, pointers are explicit but rare in everyday code, and the go tool handles build, test, vet and modules with almost no configuration.",

  ideas: [
    { id: "simplicity", text: "Go favors one obvious way to do things over expressive features" },
    { id: "zero-values", text: "Every type has a zero value; declared variables start usable with no initialization" },
    { id: "short-decl", text: ":= declares and infers; = only assigns; var declares with optional init" },
    { id: "pointers-strings", text: "Pointers are explicit (& and *) but mostly hidden; strings are bytes — range gives runes, indexing gives bytes" },
    { id: "closures-variadic", text: "Functions are values (closures capture variables); ... makes a function variadic" },
    { id: "go-tool", text: "go build/run/test/vet/mod cover the whole workflow; gofmt enforces one style" },
  ],

  misconceptions: [
    {
      id: "undefined-key",
      belief: "Reading a missing map key returns an error like JavaScript's undefined",
      correction: "Go returns the zero value silently. Use the two-value form v, ok := m[k] when you need to know the key existed.",
    },
    {
      id: "null-everything",
      belief: "Go has null/nil everywhere like other languages",
      correction: "Value types (int, string, struct) have zero values, not nil. Only pointers, slices, maps, channels, interfaces and funcs can be nil.",
    },
    {
      id: "string-chars",
      belief: "Indexing a Go string gives you characters like in most languages",
      correction: "s[i] gives a byte. range over the string gives runes (Unicode code points) — they differ for non-ASCII text.",
    },
    {
      id: "oop-go",
      belief: "Go has no classes so it can't do object-oriented design",
      correction: "Go has structs with methods — composition over inheritance, interfaces for behavior. It's OO without the ceremony.",
    },
  ],

  sections: [
    {
      id: "shape",
      title: "What Go is designed to be",
      simpler:
        "Go is a kitchen with one knife, one pan, and a strict recipe book. Fewer tools, fewer ways to hold them — and the dish comes out the same every time, in any kitchen.",
      blocks: [
        text(
          "shape-1",
          `Go was designed at Google for large codebases and teams: **simplicity over features** is a stated goal. There is no inheritance, no exceptions, no implicit conversions, no generics-until-1.18, and exactly one formatting style enforced by gofmt.

It **compiles** to a single static binary — deploy it anywhere without a runtime. It's **statically typed**: the compiler rejects type mismatches before the program runs, and type inference via \`:=\` keeps declarations short without losing the safety.

The design bet: readable, boring code that scales to thousands of engineers beats clever code that scales to one.`,
        ),
        compare(
          "shape-compare",
          `// JS: many ways, runtime surprises
const x = maybeNull?.deep?.value ?? 0;
// works until maybeNull is undefined in a new way`,
          `// Go: one way, compile-time certainty
var x int
if p := getPtr(); p != nil {
    x = *p
}`,
          "Go makes the nil check explicit — the compiler forces you to confront it, where JavaScript hides it behind ?. chains.",
        ),
        question(
          "shape-q",
          "simplicity",
          "A teammate proposes adding a second way to declare variables 'for flexibility'. What's the Go-philosophy objection?",
          {
            one: "One obvious way beats many flexible ways — consistency is the feature",
            speed: "It would compile slower",
            memory: "It would use more memory",
          },
          "one",
          "Go's design goal is a small, consistent language surface. Multiple ways to do the same thing fragment codebases at scale.",
        ),
      ],
    },
    {
      id: "types-zero",
      title: "Types and zero values",
      simpler:
        "Every Go variable is born with a sensible default — numbers start at 0, strings at empty, booleans at false. You never have 'undefined' — a declared variable is always usable.",
      blocks: [
        text(
          "types-1",
          `Go is statically typed: every variable has a type known at compile time. Declare with \`var name type\`, \`var name = value\`, or shorthand \`name := value\` (infers the type).

**Zero values**: int→0, string→"", bool→false, pointer/slice/map/channel/interface/func→nil. A declared variable is immediately usable — no 'declared but not initialized' state.

\`:=\` only works inside functions and only for new variables on the left; \`=\` assigns to existing ones. You can't := a package-level variable.`,
        ),
        code(
          "types-code",
          "go",
          `package main

import "fmt"

func main() {
    var count int          // zero value: 0
    var name string        // ""
    var active bool        // false
    score := 95            // inferred int
    ratio := 0.87          // inferred float64

    // count, name, active are usable right now
    fmt.Println(count, name, active, score, ratio)

    // two-value map read
    users := map[string]int{"ann": 7}
    n, ok := users["bob"]
    fmt.Println(n, ok) // 0 false — key missing
}`,
          "Declared variables start at their zero value — always usable",
        ),
        question(
          "types-q",
          "zero-values",
          "var m map[string]int is declared but never assigned. What happens on m[\"k\"] = 1?",
          {
            panic: "It panics — assignment to nil map",
            zero: "It stores fine — zero value map works",
            nil: "It returns nil",
          },
          "panic",
          "Reading a nil map returns zero values safely, but WRITING to a nil map panics. Initialize with make(map...) before writes.",
        ),
        question(
          "types-q2",
          "short-decl",
          "x := 5 at package level — does it compile?",
          {
            no: "No — := only works inside function bodies",
            yes: "Yes — it's shorthand everywhere",
            var: "Yes but only with var",
          },
          "no",
          ":= is function-body syntax for declaring+inferring. Package level requires var or const.",
        ),
      ],
    },
    {
      id: "pointers-strings",
      title: "Pointers and strings/runes/bytes",
      simpler:
        "A pointer is a note with an address instead of the house itself. Go gives you & to write the address and * to visit — but slices and maps hide pointers so you rarely touch them.",
      blocks: [
        text(
          "ptr-1",
          `**Pointers**: \`&x\` takes the address, \`*p\` dereferences. Go uses pointers for mutation through function calls (pass by reference when needed) and to avoid copying large structs.

The rule of thumb: slices, maps and channels already carry pointers internally — passing them shares the underlying data. Plain values (int, string, struct) copy on assignment and parameter passing.

**Strings**: immutable sequences of bytes. \`s[i]\` yields a byte; \`for i, r := range s\` yields byte-index + rune. len(s) is bytes, not characters — \`utf8.RuneCountInString(s)\` counts runes. Convert with []rune(s) or []byte(s) when you need to edit.`,
        ),
        code(
          "ptr-code",
          "go",
          `package main

import "fmt"

func bump(p *int) { *p++ }        // mutate through pointer
func describe(s string) {
    fmt.Println("bytes:", len(s))
    for i, r := range s {
        fmt.Printf("  idx %d rune %c\\n", i, r)
    }
}

func main() {
    n := 1
    bump(&n)
    fmt.Println("n =", n)         // 2

    describe("héllo")            // é is 2 bytes, 1 rune
}`,
          "Pointers mutate through &/*; range over string gives runes not bytes",
        ),
        question(
          "ptr-q",
          "pointers-strings",
          "func f(s []int) { s[0] = 99 } — does the caller's slice change?",
          {
            yes: "Yes — slices carry a pointer to the shared backing array",
            no: "No — slices are passed by value",
            copy: "Only for the first element",
          },
          "yes",
          "The slice header copies, but the backing array is shared — element writes are visible to the caller. Maps behave the same way.",
        ),
        question(
          "str-q",
          "pointers-strings",
          "s := \"héllo\"; len(s) returns…",
          {
            six: "6 — bytes, since é is 2 bytes in UTF-8",
            five: "5 — characters",
            err: "An error — mixed encoding",
          },
          "six",
          "len() counts bytes. h=1, é=2, l=1, l=1, o=1 → 6 bytes but 5 runes.",
        ),
      ],
    },
    {
      id: "funcs-loops",
      title: "Closures, variadic functions, and loop variables",
      simpler:
        "A closure is a function that remembers the room it was born in. Variadic functions accept any number of arguments like a tray that holds however many plates you bring.",
      blocks: [
        text(
          "funcs-1",
          `Functions are first-class values: assign them, pass them, return them. A **closure** captures the variables of its enclosing scope — the classic counter factory:

\`\`\`go
func counter() func() int {
    n := 0
    return func() int { n++; return n }
}
\`\`\`

**Variadic**: \`func sum(nums ...int)\` accepts zero or more ints; inside, nums is a []int slice. Call with sum(1,2,3) or sum(slice...) to spread.

**Loop variables (Go 1.22+)**: each iteration now gets fresh variables, so closures inside loops capture per-iteration values — the old gotcha where every closure saw the last value is gone. Pre-1.22 code needed the \`v := v\` shadow trick.`,
        ),
        code(
          "funcs-code",
          "go",
          `package main

import "fmt"

func adder(base int) func(int) int {
    return func(x int) int { return base + x } // captures base
}
func sum(nums ...int) int {
    total := 0
    for _, n := range nums { total += n }
    return total
}
func main() {
    add5 := adder(5)
    fmt.Println(add5(3))       // 8 — closure kept base
    fmt.Println(sum(1, 2, 3))  // 6 — variadic

    // Go 1.22+: each iteration's i is fresh
    var fns []func() int
    for i := 0; i < 3; i++ {
        fns = append(fns, func() int { return i })
    }
    for _, f := range fns { fmt.Print(f(), " ") } // 0 1 2
    fmt.Println()
}`,
          "Closures capture scope; variadic takes ...T; Go 1.22+ loops give fresh vars",
        ),
        question(
          "funcs-q",
          "closures-variadic",
          "Before Go 1.22, what did this print?\nfor i := 0; i < 3; i++ { go func() { fmt.Println(i) }() }",
          {
            last: "Usually 2 2 2 — all closures shared one loop variable",
            seq: "Always 0 1 2 in order",
            rand: "Random order each run",
          },
          "last",
          "Pre-1.22 the loop variable was shared across iterations — closures captured the same variable, seeing its final value. Go 1.22 gives each iteration a fresh one.",
        ),
        realCase(
          "loopvar-bug",
          "The handlers that all fired for user 99",
          "A server registered one goroutine per connected client inside a range loop, each capturing the loop variable client.",
          "Every handler processed the LAST client — earlier connections' data was handled by the wrong goroutine.",
          "Pre-Go-1.22 loop semantics: one shared variable, all closures saw its final value.",
          "Fixed by upgrading to Go 1.22+ (per-iteration variables) or the classic 'c := client' shadow inside the loop body.",
        ),
      ],
    },
    {
      id: "toolchain",
      title: "The go tool: build, run, test, mod",
      simpler:
        "The go command is a Swiss Army knife with one blade per job — build, run, test, vet, fmt, mod — and it works with zero config on a standard project layout.",
      blocks: [
        text(
          "tool-1",
          `Core commands you'll use daily:

- \`go run .\` — compile and run the package in the current directory
- \`go build\` — produce a binary (\`-o name\` to name it)
- \`go test ./...\` — run all tests
- \`go vet ./...\` — static checks (printf bugs, unreachable code)
- \`gofmt -w .\` — format everything (gopls does it on save)
- \`go mod init example.com/app\` — start a module; \`go mod tidy\` syncs go.mod/go.sum
- \`go get pkg@latest\` — add/upgrade a dependency

**Workspace layout**: cmd/ for binaries, internal/ for private packages, pkg/ for public libraries — convention, not enforcement. **gopls** is the official language server: autocomplete, go-to-definition, refactors in VS Code/Neovim.`,
        ),
        terminal(
          "tool-terminal",
          "Day-one Go commands",
          [
            "go mod init example.com/myapp",
            "go run .",
            "go build -o myapp .",
            "go test ./...",
            "go vet ./...",
            "gofmt -w .",
          ],
          "Each command is self-contained — go run compiles to a temp binary, gofmt rewrites files in place",
        ),
        question(
          "tool-q",
          "go-tool",
          "Which command both compiles AND runs the current package?",
          {
            run: "go run .",
            build: "go build .",
            test: "go test .",
          },
          "run",
          "go run compiles to a temp binary and executes it. go build only produces the binary; go test runs tests.",
        ),
        realCase(
          "vet-catch",
          "The printf bug that shipped",
          "A logging call had fmt.Printf(\"count: %d\", name) — a string passed to a %d verb.",
          "Production logs printed garbage like %!d(string=alice) — caught only by users, not tests.",
          "No static analysis ran in CI; the type system can't catch printf verb mismatches.",
          "Added go vet ./... to CI — it flags printf mismatches, unreachable code, and suspicious constructs at build time.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Writing your first Go programs or onboarding to a Go codebase",
      "Understanding why Go code looks the way it does",
      "Choosing between :=, var, and = correctly",
    ],
    avoid: [
      "Deep concurrency or interface design — later topics",
      "Advanced generics — covered in go-generics",
    ],
  },

  explain: {
    prompt: "Explain zero values and why Go doesn't need undefined/null checks for declared variables.",
    modelAnswer:
      "Every Go type has a defined zero value — 0 for numbers, \"\" for strings, false for bools, nil for pointers/slices/maps. A declared variable always holds a valid value of its type, so there's no 'uninitialized' state to guard against. This removes a whole class of null-pointer bugs — but it means reading a missing map key silently returns the zero value, which is why the two-value form v, ok := m[k] exists.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-zero",
      "zero-values",
      "var s string — what is s?",
      {
        empty: "The empty string \"\" — strings have a zero value",
        nil: "nil — strings can be nil",
        undef: "undefined — it's uninitialized",
      },
      "empty",
      "string's zero value is \"\", not nil — value types never hold nil in Go.",
    ),
    reviewQuestion(
      "rq-shortdecl",
      "short-decl",
      "Which declares a new variable with inferred type?",
      {
        colon: "name := value inside a function",
        var: "var name = value — also valid but longer",
        assign: "name = value — only assigns",
      },
      "colon",
      ":= declares+infers inside functions; var works anywhere including package level; = only assigns to existing vars.",
    ),
    reviewQuestion(
      "rq-nilmap",
      "zero-values",
      "Reading m[\"missing\"] on a nil map returns…",
      {
        zero: "The zero value — reads are safe on nil maps",
        panic: "A panic",
        err: "An error",
      },
      "zero",
      "Nil map reads return zero values safely; only writes panic. Still, initialize maps with make() for clarity.",
    ),
    reviewQuestion(
      "rq-range",
      "pointers-strings",
      "for i, r := range \"héllo\" iterates…",
      {
        runes: "5 times — i is byte offset, r is each rune",
        bytes: "6 times — one per byte",
        chars: "5 times with i as character index",
      },
      "runes",
      "range decodes UTF-8: 5 runes, i gives the byte offset where each starts (é occupies 2 bytes).",
    ),
    reviewQuestion(
      "rq-closure",
      "closures-variadic",
      "func sum(nums ...int) accepts…",
      {
        variadic: "Any number of int args; nums is []int inside",
        one: "Exactly one int",
        slice: "Only a []int argument",
      },
      "variadic",
      "...int makes it variadic — call as sum(1,2,3) or sum(slice...) to spread a slice.",
    ),
  ],

  summary: [
    "Go: compiled, statically typed, designed for simplicity and large teams.",
    "Every type has a zero value — declared variables are always usable, no undefined state.",
    ":= declares+infers inside functions; var for package level; = assigns only.",
    "Pointers via & and * are explicit but rare — slices/maps hide them.",
    "Strings are bytes: len() counts bytes, range yields runes.",
    "Closures capture scope; ... makes functions variadic.",
    "Go 1.22+ gives each loop iteration fresh variables — the capture bug is gone.",
    "go run/build/test/vet/mod + gofmt cover the workflow; gopls is the language server.",
  ],

  sources: [
    { label: "go.dev — A Tour of Go", url: "https://go.dev/tour/" },
    { label: "go.dev — Effective Go", url: "https://go.dev/doc/effective_go" },
    { label: "go.dev — Go spec: Declarations and scope", url: "https://go.dev/ref/spec#Declarations_and_scope" },
    { label: "go.dev — Go 1.22 release notes (loop vars)", url: "https://go.dev/doc/go1.22" },
    { label: "pkg.go.dev — builtin len", url: "https://pkg.go.dev/builtin#len" },
    { label: "golang.org — go command docs", url: "https://pkg.go.dev/cmd/go" },
  ],
};
