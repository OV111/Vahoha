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
  topicId: "go-small-interfaces",
  title: "Small interfaces: io.Reader, io.Writer, and mocking",
  mystery:
    "http.ResponseWriter, bytes.Buffer, os.File, and strings.Builder all satisfy io.Writer — a function accepting io.Writer works with ALL of them. Go's most famous interface has exactly ONE method. Why does the smallest interface win?",
  minutes: 15,
  lang: "go",
  requires: ["go-interfaces"],

  shortAnswer:
    "Go favors small interfaces — io.Reader (Read), io.Writer (Write), fmt.Stringer (String) each have one method, so almost any type satisfies them. Small interfaces compose into larger ones (io.ReadWriter), enable mocking, and follow 'accept interfaces, return structs'.",

  ideas: [
    { id: "small-iface", text: "Small interfaces (1-2 methods) are idiomatic — easy to satisfy, easy to mock" },
    { id: "io-reader", text: "io.Reader: Read(p []byte) (n int, err error) — the universal input interface" },
    { id: "io-writer", text: "io.Writer: Write(p []byte) (n int, err error) — the universal output interface" },
    { id: "stringer", text: "fmt.Stringer: String() string — controls how fmt prints a type" },
    { id: "iface-compose", text: "Interfaces embed to compose — io.ReadWriter = Reader + Writer" },
    { id: "mocking", text: "Small interfaces are trivially mockable — define fake implementing 1-2 methods" },
  ],

  misconceptions: [
    {
      id: "big-iface",
      belief: "Interfaces should have many methods to be useful",
      correction: "Small interfaces are MORE useful — easier to satisfy, mock, and compose. Go proverb: 'the bigger the interface, the weaker the abstraction'.",
    },
    {
      id: "reader-eof",
      belief: "io.Reader returns error on end of input",
      correction: "io.EOF signals end — it's a normal termination, not an error. Check err == io.EOF specifically.",
    },
    {
      id: "writer-returns",
      belief: "Write always writes everything",
      correction: "Write returns n < len(p) possibly — must handle partial writes and io.ErrShortWrite.",
    },
    {
      id: "stringer-cost",
      belief: "String() is only for debugging",
      correction: "String() controls fmt output everywhere — logs, errors, JSON-adjacent display. It's production behavior, not just debug.",
    },
  ],

  sections: [
    {
      id: "small",
      title: "Why small interfaces win",
      simpler:
        "A small interface is like a single light switch — anyone can install one. A big interface is a whole smart-home system — few devices qualify. Go prefers switches.",
      blocks: [
        text(
          "small-1",
          `**The Go proverb**: 'Accept interfaces, return structs.' Functions should depend on minimal interfaces they need, not concrete types.

**io.Reader** — one method: \`Read(p []byte) (n int, err error)\`. Satisfied by files, network connections, bytes.Buffer, strings.Reader, gzip readers, HTTP bodies — EVERYTHING that produces bytes.

**io.Writer** — one method: \`Write(p []byte) (n int, err error)\`. Satisfied by files, buffers, HTTP responses, loggers.

**fmt.Stringer** — one method: \`String() string\`. Controls how fmt prints your type — used in logs, errors, debugging.

**Composition**: \`io.ReadWriter\` embeds both — still small. \`io.ReadCloser\` adds Close. Interfaces compose like building blocks.

**Why it matters**: a function \`func Process(r io.Reader)\` works with ANY input source — test with strings.NewReader, production with os.File or http body. No changes needed.`,
        ),
        code(
          "small-code",
          "go",
          `package main

import (
    "fmt"
    "io"
    "os"
    "strings"
)

func countBytes(r io.Reader) (int64, error) {
    return io.Copy(io.Discard, r) // works with ANY Reader
}

func main() {
    // All satisfy io.Reader — same function!
    countBytes(strings.NewReader("hello"))
    countBytes(os.Stdin)
    // f, _ := os.Open("file.txt"); countBytes(f)
}`,
          "io.Reader accepts strings, files, network — one interface for all input",
        ),
        question(
          "small-q",
          "small-iface",
          "Why does Go prefer small interfaces?",
          {
            satisfy: "Easy to satisfy, mock, and compose — 'accept interfaces, return structs'",
            strict: "They're stricter",
            fast: "They're faster",
          },
          "satisfy",
          "Small interfaces are easy to implement accidentally — any type with the right method qualifies. Mocking needs implementing just 1-2 methods.",
        ),
        question(
          "accept-q",
          "small-iface",
          "func Process(r io.Reader) accepts which of these?",
          {
            all: "strings.Reader, os.File, http body, bytes.Buffer — anything with Read()",
            onlyfile: "Only os.File",
            strings: "Only strings",
          },
          "all",
          "io.Reader is satisfied by ANY type with Read(p []byte)(int,error) — files, buffers, network, strings. One interface, infinite implementations.",
        ),
      ],
    },
    {
      id: "io",
      title: "io.Reader, io.Writer, and io utilities",
      simpler:
        "io.Reader is a vending machine that gives you bytes — you keep asking until it says 'empty' (io.EOF). io.Writer is a mailbox — you drop bytes in. io.Copy is the conveyor belt between them.",
      blocks: [
        text(
          "io-1",
          `**io.Reader.Read(p []byte) (n int, err error)**: fills p with up to len(p) bytes, returns count + error. \`io.EOF\` signals end — normal, not failure. May return n < len(p) — partial reads are normal.

**io.Writer.Write(p []byte) (n int, err error)**: writes bytes, returns count written. Must handle n < len(p) — partial writes happen (network, disk full).

**io.Copy(dst Writer, src Reader)**: streams from reader to writer without loading all into memory — the workhorse:

\`\`\`go
io.Copy(os.Stdout, httpResponse.Body)  // stream download to stdout
io.Copy(&buf, strings.NewReader("data")) // string to buffer
\`\`\`

**io utilities**:
- \`io.ReadAll(r)\` — read everything into []byte (careful with huge inputs)
- \`io.MultiReader(r1, r2)\` — concatenate readers
- \`io.MultiWriter(w1, w2)\` — write to multiple writers (tee)
- \`io.LimitReader(r, n)\` — read at most n bytes
- \`io.Discard\` — writer that throws away (countBytes pattern)

**bufio** wraps Reader/Writer for buffering — fewer syscalls.`,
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

func main() {
    r := strings.NewReader("hello world")

    // io.Copy — stream without loading all
    n, _ := io.Copy(io.Discard, r)
    fmt.Println(n) // 11

    // io.ReadAll — everything at once
    r2 := strings.NewReader("data")
    b, _ := io.ReadAll(r2)
    fmt.Println(string(b)) // "data"

    // io.LimitReader — cap the read
    r3 := strings.NewReader("123456789")
    limited := io.LimitReader(r3, 4)
    b2, _ := io.ReadAll(limited)
    fmt.Println(string(b2)) // "1234"
}`,
          "io.Copy streams efficiently; ReadAll loads all; LimitReader caps",
        ),
        question(
          "eof-q",
          "io-reader",
          "io.Reader signals end of input with…",
          {
            eof: "io.EOF — a normal termination signal, not an error",
            nil: "nil error",
            zero: "n=0",
          },
          "eof",
          "io.EOF means 'no more data' — check err == io.EOF specifically. It's expected termination, not failure.",
        ),
        question(
          "copy-q",
          "io-reader",
          "io.Copy(dst, src) is preferred over io.ReadAll + Write because…",
          {
            stream: "It streams — constant memory regardless of size",
            fast: "It's faster",
            simple: "It's simpler",
          },
          "stream",
          "io.Copy uses a fixed buffer — works for files of any size without loading all into memory. ReadAll loads everything.",
        ),
        realCase(
          "oom-download",
          "The download that ate all memory",
          "A service downloaded user files with io.ReadAll — worked for small files, OOMed on a 2GB upload.",
          "Service crashed with out-of-memory on large file processing.",
          "io.ReadAll loads entire file into memory — 2GB file = 2GB RAM.",
          "Switched to io.Copy(dst, src) — streams in 32KB chunks, constant memory regardless of file size.",
        ),
      ],
    },
    {
      id: "stringer-mock",
      title: "fmt.Stringer and mocking with interfaces",
      simpler:
        "String() is your type's business card — it decides how the world sees you in logs and errors. Mocking is writing a fake that satisfies the same tiny interface your real code needs.",
      blocks: [
        text(
          "str-1",
          `**fmt.Stringer**: \`String() string\` — controls fmt output for your type:

\`\`\`go
type UserID int

func (u UserID) String() string {
    return fmt.Sprintf("user_%d", u)
}

fmt.Println(UserID(42)) // "user_42" not "42"
fmt.Printf("%v", UserID(42)) // uses String()
\`\`\`

Used everywhere fmt prints — logs, errors, debugging. \`%s\` and \`%v\` both invoke it.

**Mocking with interfaces**: define the interface YOUR code needs (small!), implement a fake:

\`\`\`go
// Production code depends on small interface
type UserStore interface {
    GetUser(id string) (*User, error)
}

// Real impl
type PostgresStore struct{ db *sql.DB }
func (p *PostgresStore) GetUser(id string) (*User, error) { ... }

// Test fake — implements same 1-method interface
type FakeStore struct{ users map[string]*User }
func (f *FakeStore) GetUser(id string) (*User, error) {
    return f.users[id], nil
}
\`\`\`

Because the interface is small, fakes are trivial — no mocking framework needed.`,
        ),
        code(
          "mock-code",
          "go",
          `package main

import "fmt"

type Stringer interface {
    String() string
}

type Temp int

func (t Temp) String() string {
    if t < 0 { return "freezing" }
    if t > 30 { return "hot" }
    return "comfortable"
}

func describe(s Stringer) string {
    return s.String()
}

func main() {
    fmt.Println(describe(Temp(35)))  // "hot"
    fmt.Println(describe(Temp(-5)))  // "freezing"
}`,
          "String() controls display; small interfaces make fakes trivial",
        ),
        question(
          "stringer-q",
          "stringer",
          "Implementing String() string affects…",
          {
            fmt: "All fmt output — %v, %s, Println — logs, errors, debugging",
            json: "JSON marshaling",
            onlydebug: "Only debug output",
          },
          "fmt",
          "String() is invoked by fmt for %v/%s — affects logs, errors, everywhere fmt prints. Not JSON (that's MarshalJSON).",
        ),
        question(
          "mock-q",
          "mocking",
          "Why are small interfaces easy to mock?",
          {
            methods: "Implementing 1-2 methods is trivial — no framework needed",
            fast: "They're faster",
            auto: "Automatically mocked",
          },
          "methods",
          "A fake needs only the interface's methods — 1-2 methods = ~10 lines. No mockery/testify needed for simple cases.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Function parameters for input/output — io.Reader/io.Writer",
      "Streaming large data — io.Copy, io.LimitReader",
      "Custom display formatting — fmt.Stringer",
      "Test doubles — small interfaces make fakes trivial",
      "Composing interfaces — io.ReadWriter, io.ReadCloser",
    ],
    avoid: [
      "Big interfaces with many methods — hard to satisfy and mock",
      "io.ReadAll on unbounded input — memory risk, use io.Copy",
      "Ignoring partial writes — check n < len(p)",
    ],
  },

  explain: {
    prompt: "Explain 'accept interfaces, return structs' with an io.Reader example.",
    modelAnswer:
      "Functions should accept small interfaces (like io.Reader) rather than concrete types (os.File, http body). This makes them work with ANY implementation — files, strings, network — and trivially testable. Return concrete structs because callers need the specific type's methods. io.Copy(io.Discard, r) works with any Reader — that's the power of small interfaces.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-small",
      "small-iface",
      "Go proverb for interface design is…",
      {
        accept: "Accept interfaces, return structs — depend on minimal interfaces",
        big: "Big interfaces are better",
        concrete: "Always use concrete types",
      },
      "accept",
      "Accept small interfaces for parameters, return concrete structs — enables flexibility and easy mocking.",
    ),
    reviewQuestion(
      "rq-reader",
      "io-reader",
      "io.Reader's method signature is…",
      {
        read: "Read(p []byte) (n int, err error) — fills p, returns count + error",
        readline: "ReadLine() string",
        scan: "Scan() int",
      },
      "read",
      "io.Reader has one method — Read fills a byte slice, returns bytes read + error (io.EOF at end).",
    ),
    reviewQuestion(
      "rq-eof",
      "io-reader",
      "io.EOF signals…",
      {
        end: "End of input — normal termination, not an error",
        error: "An actual error",
        empty: "Empty input",
      },
      "end",
      "io.EOF means 'no more data' — expected termination. Check err == io.EOF separately from real errors.",
    ),
    reviewQuestion(
      "rq-copy",
      "io-reader",
      "io.Copy is preferred for large data because…",
      {
        stream: "Streams in fixed buffer — constant memory regardless of size",
        fast: "Faster",
        simple: "Simpler code",
      },
      "stream",
      "io.Copy uses ~32KB buffer — works for files of any size without loading all into memory.",
    ),
    reviewQuestion(
      "rq-stringer",
      "stringer",
      "fmt.Stringer controls…",
      {
        fmtout: "fmt output — %v, %s, Println — logs and errors",
        json: "JSON output",
        debug: "Only debug",
      },
      "fmtout",
      "String() is called by fmt for %v/%s — affects all formatted output, not JSON marshaling.",
    ),
    reviewQuestion(
      "rq-mock",
      "mocking",
      "Small interfaces make mocking easy because…",
      {
        methods: "Fakes implement just 1-2 methods — trivial without frameworks",
        auto: "Auto-generated",
        fast: "Faster tests",
      },
      "methods",
      "Implementing a 1-method interface is ~10 lines — no mocking library needed for most cases.",
    ),
  ],

  summary: [
    "'Accept interfaces, return structs' — depend on minimal interfaces.",
    "io.Reader: Read(p []byte)(n,err) — universal input; io.Writer: Write — universal output.",
    "io.EOF signals end of input — normal, not an error.",
    "io.Copy streams with constant memory — prefer over io.ReadAll for large data.",
    "io utilities: ReadAll, MultiReader/Writer, LimitReader, Discard.",
    "fmt.Stringer.String() controls fmt output — logs, errors, debugging.",
    "Small interfaces compose — io.ReadWriter, io.ReadCloser.",
    "Mocking = implementing the small interface — no framework needed.",
  ],

  sources: [
    { label: "go.dev — io package", url: "https://pkg.go.dev/io" },
    { label: "go.dev — Effective Go: interfaces", url: "https://go.dev/doc/effective_go#interfaces" },
    { label: "go.dev — Blog: Go interfaces", url: "https://go.dev/blog/go1.18" },
    { label: "pkg.go.dev — fmt.Stringer", url: "https://pkg.go.dev/fmt#Stringer" },
    { label: "go.dev — Blog: interfaces in Go", url: "https://go.dev/blog/interfaces" },
  ],
};
