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
  topicId: "go-interfaces",
  title: "Interfaces: Go's behavioral typing",
  mystery:
    "var r io.Reader = &buf — this line compiled even though *buf never mentions io.Reader anywhere. No 'implements' keyword, no inheritance. How does Go know buf satisfies the interface — and why did the same code panic when r was nil?",
  minutes: 25,
  lang: "go",
  requires: ["go-structs-json"],

  shortAnswer:
    "Go interfaces are satisfied implicitly: a type implements an interface by having the required methods — no declaration needed. An interface value is a (type, value) pair; the classic nil-interface trap is a nil concrete pointer inside a non-nil interface. Keep interfaces small (io.Reader is one method) and accept them at API boundaries.",

  ideas: [
    { id: "implicit-satisfaction", text: "A type implements an interface by having its methods — no 'implements' keyword" },
    { id: "nil-iface", text: "A nil concrete pointer in an interface is NOT nil — the classic trap" },
    { id: "receivers", text: "Value receivers copy; pointer receivers mutate — method set determines what satisfies interfaces" },
    { id: "small-ifaces", text: "One-method interfaces (Reader, Writer, Stringer) compose into bigger behavior" },
    { id: "iface-embedding", text: "Interfaces can embed other interfaces to compose requirements" },
    { id: "mocking", text: "Interfaces at boundaries make dependencies mockable without frameworks" },
  ],

  misconceptions: [
    {
      id: "implements-keyword",
      belief: "You must declare 'type Dog implements Animal' for Go to accept it",
      correction: "Go has no implements keyword. Having the methods IS the implementation — satisfaction is implicit and checked at assignment.",
    },
    {
      id: "iface-nil",
      belief: "if r == nil catches a nil *bytes.Buffer stored in an io.Reader",
      correction: "The interface holds (type=*bytes.Buffer, value=nil) — it's non-nil. The check must happen before wrapping, or compare the concrete value.",
    },
    {
      id: "big-iface",
      belief: "Design one big interface with all methods a service needs",
      correction: "Small interfaces compose better — accept io.Reader not 'FileSystem'. Consumers declare only what they use; implementers satisfy more for free.",
    },
    {
      id: "value-receiver-always",
      belief: "Always use pointer receivers for consistency",
      correction: "Value receivers give both T and *T the method; pointer receivers give only *T. Small immutable types should use value receivers so both satisfy interfaces.",
    },
  ],

  sections: [
    {
      id: "implicit",
      title: "Implicit satisfaction: methods are the contract",
      simpler:
        "An interface is a job description — 'must have a Read method'. Any type whose resume matches gets hired automatically; no paperwork, no implements clause.",
      blocks: [
        text(
          "implicit-1",
          `An interface is a set of method signatures. A type satisfies it by HAVING those methods — checked at compile time when you assign:

\`\`\`go
type Speaker interface { Speak() string }

type Dog struct{ Name string }
func (d Dog) Speak() string { return d.Name + " woofs" }

var s Speaker = Dog{Name: "Rex"} // compiles — Dog has Speak()
\`\`\`

No 'implements', no registration. This is **structural typing**: the shape of the method set is the contract. It enables mocking (any type with the methods works) and lets the standard library accept your types without knowing them.`,
        ),
        code(
          "implicit-code",
          "go",
          `package main

import "fmt"

type Greeter interface{ Greet() string }

type English struct{}
func (English) Greet() string { return "hello" }

type Japanese struct{}
func (Japanese) Greet() string { return "konnichiwa" }

func main() {
    var g Greeter = English{}  // implicit satisfaction
    fmt.Println(g.Greet())
    g = Japanese{}             // same interface, different type
    fmt.Println(g.Greet())
}`,
          "Any type with Greet() string satisfies Greeter — no declaration needed",
        ),
        question(
          "implicit-q",
          "implicit-satisfaction",
          "type Cat struct{} has method Speak() string. Does it satisfy interface { Speak() string }?",
          {
            yes: "Yes — having the method IS the implementation",
            no: "No — it must declare implements",
            embed: "Only if it embeds something",
          },
          "yes",
          "Go checks method sets structurally at assignment. Cat.Speak() exists with the right signature — it satisfies the interface automatically.",
        ),
      ],
    },
    {
      id: "iface-nil",
      title: "The interface nil trap",
      simpler:
        "An interface is an envelope with two fields: 'what type' and 'the thing'. A nil *bytes.Buffer in the envelope is still an envelope — checking if the envelope is empty misses that the thing inside is nil.",
      blocks: [
        text(
          "nil-1",
          `An interface value is a **(type, value) pair**. \`var r io.Reader = (*bytes.Buffer)(nil)\` creates an interface with type=*bytes.Buffer and value=nil — the interface itself is **NOT nil**.

Consequences:
- \`r == nil\` is false even though the buffer is nil
- Calling r.Read() panics inside the method (nil receiver)
- This bites constantly with error returns: \`return nil, err\` where the concrete type is a nil pointer wrapped in an interface

**Fix**: check before wrapping, return untyped nil, or compare the concrete value. The two-nil problem also applies to errors — a function returning (io.Reader, error) that fails should return literal nil, not a typed nil pointer.`,
        ),
        code(
          "nil-code",
          "go",
          `package main

import (
    "bytes"
    "fmt"
    "io"
)

func returnsNilBuffer() io.Reader {
    var b *bytes.Buffer // nil pointer
    return b            // interface = (type:*bytes.Buffer, value:nil)
}

func main() {
    r := returnsNilBuffer()
    fmt.Println(r == nil) // FALSE — the trap!
    // r.Read() would panic on the nil buffer

    var r2 io.Reader      // true nil interface
    fmt.Println(r2 == nil) // true
}`,
          "Interface nil ≠ concrete nil — the (type, value) pair explains everything",
        ),
        question(
          "nil-q",
          "nil-iface",
          "func get() io.Reader { var b *bytes.Buffer; return b } — is the returned interface nil?",
          {
            no: "No — it holds type *bytes.Buffer with nil value; r == nil is false",
            yes: "Yes — the buffer is nil",
            panic: "It panics on return",
          },
          "no",
          "The interface captures the concrete type even when the value is nil. r == nil is false; calling methods panics on the nil receiver.",
        ),
        realCase(
          "typed-nil",
          "The error that wasn't an error",
          "An API client returned (result *Response, err error). On failure it did return nil, fmt.Errorf(...) — but result was typed *Response nil inside an interface field.",
          "Callers checked err == nil, saw a non-nil interface 'result', and dereferenced it — panic.",
          "The function returned a typed nil pointer wrapped in an interface — the interface wasn't nil even though the pointer was.",
          "Return untyped nil for the interface, or check the concrete pointer before wrapping. Document the contract: 'returns nil interface on failure'.",
        ),
      ],
    },
    {
      id: "receivers",
      title: "Pointer vs value receivers",
      simpler:
        "A value receiver gets a photocopy of the struct — changes stay local. A pointer receiver gets the address — changes hit the original. The choice decides what your type can do.",
      blocks: [
        text(
          "recv-1",
          `Method receivers come in two flavors:

- **Value receiver** \`func (u User) Name() string\` — operates on a copy. Can't mutate the original. Both \`User\` and \`*User\` get the method in their method sets.
- **Pointer receiver** \`func (u *User) SetName(n string)\` — mutates the original. Only \`*User\` gets the method.

**Consequences**: a type with ONLY pointer-receiver methods doesn't satisfy interfaces as a value — you need &T. Value receivers are right for small immutable types; pointer receivers for mutation or large structs (avoid copying).

Convention: be consistent — if any method needs a pointer, make them all pointer receivers.`,
        ),
        code(
          "recv-code",
          "go",
          `package main

import "fmt"

type Counter struct{ n int }

func (c Counter) Value() int  { return c.n }        // value receiver
func (c *Counter) Increment() { c.n++ }             // pointer receiver

func main() {
    c := Counter{}
    c.Increment()      // &c auto-taken — c.n is now 1
    c.Increment()
    fmt.Println(c.Value()) // 2 — mutation persisted

    // var i Interface = c  // FAILS if Interface needs Increment
    // var i Interface = &c // works — *Counter has both methods
}`,
          "Value receivers copy (both T and *T satisfy); pointer receivers mutate (only *T)",
        ),
        question(
          "recv-q",
          "receivers",
          "type T has only pointer-receiver methods. Does T (not *T) satisfy an interface requiring them?",
          {
            no: "No — only *T has pointer-receiver methods in its method set",
            yes: "Yes — methods are methods",
            auto: "Yes if you take the address",
          },
          "no",
          "Pointer-receiver methods belong only to *T's method set. A T value doesn't satisfy interfaces requiring them — you must use &T.",
        ),
        question(
          "recv-q2",
          "receivers",
          "When should a method use a value receiver?",
          {
            small: "Small immutable types — avoids copying concerns and gives both T and *T the method",
            always: "Always — it's faster",
            never: "Never — always use pointers",
          },
          "small",
          "Value receivers suit small read-only types; they make both T and *T satisfy interfaces. Pointer receivers are for mutation or large structs.",
        ),
      ],
    },
    {
      id: "io-small",
      title: "io.Reader, io.Writer, and small interfaces",
      simpler:
        "io.Reader is a one-method interface: Read(p []byte) (n int, err error). Everything that can produce bytes — files, buffers, network, your custom type — satisfies it. Small interfaces are the secret of Go's composability.",
      blocks: [
        text(
          "io-1",
          `The io package defines the canonical small interfaces:

- **io.Reader**: \`Read(p []byte) (n int, err error)\` — anything that produces bytes
- **io.Writer**: \`Write(p []byte) (n int, err error)\` — anything that consumes bytes
- **io.Closer**: \`Close() error\` — anything that needs cleanup
- **fmt.Stringer**: \`String() string\` — anything printable

**Why small matters**: a function accepting io.Reader works with files, buffers, HTTP bodies, gzip streams, your own types — without knowing what they are. Compose them: io.MultiReader joins readers, io.TeeReader duplicates output, bufio adds buffering.

**Interface embedding**: \`type ReadWriter interface { Reader; Writer }\` combines requirements — embedding interfaces, not structs.`,
        ),
        code(
          "io-code",
          "go",
          `package main

import (
    "fmt"
    "io"
    "strings"
)

// Custom type satisfying io.Reader implicitly
type Upper struct{ r io.Reader }
func (u Upper) Read(p []byte) (int, error) { return u.r.Read(p) }

func main() {
    // strings.Reader satisfies io.Reader — no declaration needed
    var r io.Reader = strings.NewReader("hello")
    buf := make([]byte, 5)
    n, _ := r.Read(buf)
    fmt.Println(string(buf[:n]))

    // io.MultiReader composes readers
    mr := io.MultiReader(strings.NewReader("a"), strings.NewReader("b"))
    out, _ := io.ReadAll(mr)
    fmt.Println(string(out)) // "ab"
}`,
          "One-method interfaces accept anything with the method — files, buffers, your types",
        ),
        question(
          "io-q",
          "small-ifaces",
          "Why does io.Copy(dst, src) work with a *bytes.Buffer source?",
          {
            iface: "*bytes.Buffer has a Read method — it satisfies io.Reader implicitly",
            builtin: "bytes.Buffer is special-cased",
            convert: "It gets converted automatically",
          },
          "iface",
          "io.Copy takes io.Reader — *bytes.Buffer has Read([]byte)(int,error), so it satisfies the interface without any declaration.",
        ),
        question(
          "iface-emb-q",
          "iface-embedding",
          "type ReadWriter interface { io.Reader; io.Writer } does what?",
          {
            compose: "Requires BOTH Read and Write methods — interface embedding composes requirements",
            either: "Accepts either Reader or Writer",
            struct: "Embeds struct fields",
          },
          "compose",
          "Interface embedding unions the method sets — a type must satisfy ALL embedded interfaces to satisfy the result.",
        ),
      ],
    },
    {
      id: "mocking",
      title: "Mocking with interfaces",
      simpler:
        "An interface is a contract socket — your code plugs into it, and in tests you plug in a fake that speaks the same protocol. No framework needed; a struct with the right methods IS the mock.",
      blocks: [
        text(
          "mock-1",
          `Interfaces make dependencies replaceable: define what you need (interface), depend on that, and swap implementations freely.

\`\`\`go
type UserStore interface {
    GetUser(id string) (*User, error)
}

func GetProfile(store UserStore, id string) (*Profile, error) {
    u, err := store.GetUser(id)  // depends on interface, not concrete DB
    ...
}
\`\`\`

In tests, a \`fakeStore\` struct with a GetUser method satisfies UserStore — no mocking library required. This is why Go stdlib code is so testable: it accepts interfaces (io.Reader) not concrete types (*os.File).`,
        ),
        code(
          "mock-code",
          "go",
          `package main

import "fmt"

type Store interface{ Get(key string) string }

type fakeStore struct{ data map[string]string }
func (f fakeStore) Get(key string) string { return f.data[key] }

func lookup(s Store, key string) string { return "got: " + s.Get(key) }

func main() {
    // production: real DB store
    // test: fakeStore{data: map[string]string{"a": "1"}}
    f := fakeStore{data: map[string]string{"a": "1"}}
    fmt.Println(lookup(f, "a")) // "got: 1"
}`,
          "Any type with Get(string) string satisfies Store — fakes are just structs",
        ),
        question(
          "mock-q",
          "mocking",
          "Why is a hand-written fakeStore better than a mocking framework here?",
          {
            simple: "It satisfies the interface directly — explicit, compile-checked, zero magic",
            fast: "It's faster than frameworks",
            required: "Frameworks don't work in Go",
          },
          "simple",
          "Go's implicit satisfaction means a struct with the right methods IS a mock — compile-time checked, no runtime proxy magic. Frameworks exist (gomock, testify) but hand fakes often suffice.",
        ),
        realCase(
          "http-mock",
          "The handler test that needed no server",
          "An HTTP handler called http.Get directly — untestable without a real server or network.",
          "Tests either hit real APIs (flaky, slow) or didn't exist.",
          "The handler depended on the concrete http.Client, not an interface — no seam to substitute.",
          "Refactored to accept a Doer interface (interface{ Do(*http.Request) (*http.Response, error) }); tests inject a fake returning canned responses. httptest.NewServer covers the real-server case too.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Designing APIs that accept behavior, not concrete types",
      "Writing testable code with hand-rolled fakes",
      "Composing stdlib interfaces (Reader/Writer/Closer)",
    ],
    avoid: [
      "Premature abstraction — accept concrete types until you need a seam",
      "Large interface hierarchies — small interfaces compose better",
    ],
  },

  explain: {
    prompt: "Explain why 'var r io.Reader = (*bytes.Buffer)(nil)' doesn't make r nil, and how to avoid the trap.",
    modelAnswer:
      "An interface holds a (type, value) pair. Assigning a typed nil pointer captures the type *bytes.Buffer with nil value — the interface itself is non-nil, so r == nil is false and method calls panic on the nil receiver. Avoid it by returning untyped nil from functions, checking the concrete pointer before wrapping, or designing APIs to return the concrete type where nil is meaningful.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-implicit",
      "implicit-satisfaction",
      "How does a Go type satisfy an interface?",
      {
        methods: "By having the required methods — implicit, no declaration",
        keyword: "By declaring 'implements'",
        embed: "By embedding the interface",
      },
      "methods",
      "Method sets are checked structurally at assignment — having the methods IS the implementation.",
    ),
    reviewQuestion(
      "rq-nil",
      "nil-iface",
      "var r io.Reader = (*bytes.Buffer)(nil); r == nil evaluates to…",
      {
        false: "false — the interface holds a type, so it's non-nil",
        true: "true — the buffer is nil",
        panic: "a panic",
      },
      "false",
      "The (type, value) pair: type=*bytes.Buffer makes the interface non-nil even with nil value.",
    ),
    reviewQuestion(
      "rq-recv",
      "receivers",
      "A type with only pointer-receiver methods satisfies an interface as…",
      {
        ptr: "Only *T — the pointer type, not T",
        both: "Both T and *T",
        value: "Only T",
      },
      "ptr",
      "Pointer-receiver methods live only in *T's method set — T values don't satisfy interfaces requiring them.",
    ),
    reviewQuestion(
      "rq-small",
      "small-ifaces",
      "Why does Go favor one-method interfaces like io.Reader?",
      {
        compose: "They compose freely — anything with Read() works everywhere",
        speed: "They're faster",
        simple: "They're easier to mock only",
      },
      "compose",
      "Small interfaces accept maximum implementations — files, buffers, network, custom types all satisfy io.Reader.",
    ),
    reviewQuestion(
      "rq-mock",
      "mocking",
      "The simplest Go mock is…",
      {
        struct: "A struct with the interface's methods — satisfies it implicitly",
        framework: "A generated mock framework",
        proxy: "A runtime proxy",
      },
      "struct",
      "Implicit satisfaction means hand-written fakes are compile-checked mocks — no framework needed for most cases.",
    ),
  ],

  summary: [
    "Interfaces are satisfied implicitly — having the methods IS the implementation.",
    "Interface values are (type, value) pairs — typed nil pointers make non-nil interfaces.",
    "Value receivers: both T and *T get the method; pointer receivers: only *T, and they mutate.",
    "Small interfaces (Reader, Writer, Stringer) compose into flexible APIs.",
    "Interface embedding unions method sets — all embedded requirements must hold.",
    "Accept interfaces at boundaries; hand-written fakes replace mocking frameworks.",
  ],

  sources: [
    { label: "go.dev — Interfaces (spec)", url: "https://go.dev/ref/spec#Interface_types" },
    { label: "go.dev — Go interfaces (blog)", url: "https://go.dev/blog/interfaces" },
    { label: "go.dev — Effective Go: interfaces and embedding", url: "https://go.dev/doc/effective_go#interfaces_and_types" },
    { label: "pkg.go.dev — io package", url: "https://pkg.go.dev/io" },
    { label: "go.dev — Go blog: errors are values", url: "https://go.dev/blog/errors-are-values" },
    { label: "go.dev — Common mistakes: interface nil", url: "https://go.dev/wiki/CommonMistakes" },
  ],
};
