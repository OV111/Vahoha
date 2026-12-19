import { text, question, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "go-errors",
  title: "Error handling in Go",
  mystery:
    "Your code returns err != nil and the caller checks it — but upstream, the error was wrapped three times with %w and now errors.Is can't find the sentinel anymore. Somewhere a %v replaced a %w. What did that one character cost?",
  minutes: 20,
  lang: "go",
  requires: ["go-interfaces"],

  shortAnswer:
    "In Go, errors are ordinary values — an error is any type implementing error() string, conventionally created with errors.New or fmt.Errorf. Handle them explicitly with if err != nil; wrap with %w to preserve the chain for errors.Is/errors.As; panic is for unrecoverable programmer bugs, not routine failures.",

  ideas: [
    { id: "errors-values", text: "error is an interface (Error() string); errors are returned, not thrown" },
    { id: "sentinel", text: "Sentinel errors are package-level vars callers compare with == or errors.Is" },
    { id: "wrapping", text: "fmt.Errorf %w wraps an error preserving the chain; %v discards it" },
    { id: "is-as", text: "errors.Is matches by equality or Unwrap; errors.As extracts a typed error" },
    { id: "custom-types", text: "Custom error structs carry context fields callers can inspect" },
    { id: "panic-vs-error", text: "Panic is for programmer bugs/unrecoverable states; errors are expected failures" },
  ],

  misconceptions: [
    {
      id: "throw-style",
      belief: "Go has try/catch like other languages",
      correction: "No exceptions. Functions return (value, error); callers check err != nil explicitly. It's verbose but every failure path is visible.",
    },
    {
      id: "ignore-errors",
      belief: "Ignoring errors with _ is fine for 'unimportant' calls",
      correction: "Every ignored error is a potential silent failure. Log it, handle it, or document why it's safe — _ = f() deserves scrutiny.",
    },
    {
      id: "panic-routine",
      belief: "Panic is how you signal errors in Go",
      correction: "Panic crashes the goroutine (recoverable only with defer/recover). Routine failures — bad input, missing files, network errors — are errors, not panics.",
    },
    {
      id: "v-wraps",
      belief: "fmt.Errorf(\"context: %v\", err) preserves the error chain",
      correction: "%v formats the error as text and LOSES the chain — errors.Is/As can't traverse it. Use %w to wrap.",
    },
  ],

  sections: [
    {
      id: "values",
      title: "Errors as values",
      simpler:
        "In Go, an error is just a return value — like returning a receipt instead of throwing a tantrum. The caller decides what to do with it.",
      blocks: [
        text(
          "values-1",
          `The \`error\` interface is one method: \`Error() string\`. Any type implementing it is an error. Convention:

\`\`\`go
import "errors"

var ErrNotFound = errors.New("not found")

func Find(id string) (*User, error) {
    if missing {
        return nil, ErrNotFound  // return the error, don't panic
    }
    return user, nil
}
\`\`\`

Callers check explicitly:

\`\`\`go
u, err := Find("123")
if err != nil {
    return fmt.Errorf("find user: %w", err)
}
\`\`\`

There's no try/catch — every error path is a visible branch. Verbose, but impossible to miss.`,
        ),
        code(
          "values-code",
          "go",
          `package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("user not found")

func Find(id string) (*string, error) {
    if id == "" {
        return nil, ErrNotFound
    }
    name := "user-" + id
    return &name, nil
}

func main() {
    u, err := Find("")
    if err != nil {
        fmt.Println("handled:", err) // "handled: user not found"
        return
    }
    fmt.Println(*u)
}`,
          "Errors are returned values — check err != nil and handle explicitly",
        ),
        question(
          "values-q",
          "errors-values",
          "What's the Go convention for a function that can fail?",
          {
            return: "Return (result, error) — caller checks err != nil",
            panic: "Panic with the error",
            nil: "Return nil and log internally",
          },
          "return",
          "Go functions return errors as values — typically (T, error). The caller decides handling; nothing is thrown implicitly.",
        ),
        question(
          "errors-q2",
          "errors-values",
          "var ErrNotFound = errors.New(...) at package level is called a…",
          {
            sentinel: "Sentinel error — a shared, comparable package-level error",
            custom: "Custom error type",
            panic: "Panic value",
          },
          "sentinel",
          "Sentinel errors are declared once and returned for callers to compare — errors.Is(err, ErrNotFound) or == for simple cases.",
        ),
      ],
    },
    {
      id: "wrap-is-as",
      title: "Wrapping: %w, errors.Is, errors.As",
      simpler:
        "Wrapping an error is like putting a note on a gift: 'this failed because the database was down'. %w keeps the original note attached so you can still identify it later.",
      blocks: [
        text(
          "wrap-1",
          `**Sentinel errors** are package-level vars for expected failures: \`var ErrNotFound = errors.New("not found")\`. Callers check with \`errors.Is(err, ErrNotFound)\`.

**Wrapping** adds context while preserving identity:

- \`fmt.Errorf("load user %s: %w", id, err)\` — %w wraps, keeps the chain
- \`fmt.Errorf("load user: %v", err)\` — %v formats as text, LOSES the chain

**errors.Is(err, target)** walks the Unwrap() chain comparing with == — finds sentinels through layers of wrapping.

**errors.As(err, &target)** extracts a typed error from the chain — for custom error types carrying fields.`,
        ),
        code(
          "wrap-code",
          "go",
          `package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func repo() error { return ErrNotFound }
func service() error { return fmt.Errorf("svc: %w", repo()) }
func handler() error { return fmt.Errorf("handler: %w", service()) }

func main() {
    err := handler()
    fmt.Println(err)                          // handler: svc: not found
    fmt.Println(errors.Is(err, ErrNotFound)) // true — chain preserved
    // With %v instead of %w, Is would return false
}`,
          "%w preserves the chain for errors.Is; %v destroys it",
        ),
        question(
          "wrap-q",
          "wrapping",
          "fmt.Errorf(\"context: %v\", err) vs %w — what's the difference?",
          {
            chain: "%w wraps preserving the error chain; %v formats as plain text losing it",
            same: "They're identical",
            panic: "%v panics, %w doesn't",
          },
          "chain",
          "%w creates a wrapError with Unwrap() — errors.Is/As can traverse it. %v just formats the message; the chain is gone.",
        ),
        question(
          "is-q",
          "is-as",
          "errors.As(err, &myErr) does what?",
          {
            extract: "Finds the first error in the chain assignable to *MyError and copies it",
            compare: "Compares err to myErr",
            wrap: "Wraps err in myErr",
          },
          "extract",
          "errors.As traverses Unwrap() looking for a type match — for extracting typed errors with fields (e.g., *os.PathError for the filename).",
        ),
      ],
    },
    {
      id: "custom-panic",
      title: "Custom error types and panic vs error",
      simpler:
        "A custom error is a struct that implements Error() — it can carry fields like StatusCode or Filename. Panic is the fire alarm — for 'this should never happen', not 'the file wasn't there'.",
      blocks: [
        text(
          "custom-1",
          `**Custom error types** carry context plain errors can't:

\`\`\`go
type PathError struct {
    Op   string
    Path string
    Err  error
}
func (e *PathError) Error() string {
    return fmt.Sprintf("%s %s: %v", e.Op, e.Path, e.Err)
}
func (e *PathError) Unwrap() error { return e.Err }
\`\`\`

Implementing **Unwrap()** lets errors.Is/As traverse INTO your custom error — wrap the underlying cause.

**Panic vs error**: panic is for programmer bugs and unrecoverable states (nil map write, index out of range, explicit panic('impossible')). Errors are expected failures callers should handle. defer/recover can catch panics but shouldn't be routine error handling.`,
        ),
        code(
          "custom-code",
          "go",
          `package main

import (
    "errors"
    "fmt"
)

type PathError struct {
    Op   string
    Path string
    Err  error
}
func (e *PathError) Error() string {
    return fmt.Sprintf("%s %s: %v", e.Op, e.Path, e.Err)
}
func (e *PathError) Unwrap() error { return e.Err }

var ErrPermission = errors.New("permission denied")

func main() {
    err := &PathError{Op: "open", Path: "/etc/shadow", Err: ErrPermission}
    fmt.Println(err)                            // open /etc/shadow: permission denied
    fmt.Println(errors.Is(err, ErrPermission)) // true — Unwrap chain works
}`,
          "Custom errors carry fields; Unwrap() plugs them into errors.Is/As",
        ),
        question(
          "panic-q",
          "panic-vs-error",
          "When is panic() appropriate in Go?",
          {
            bug: "Programmer bugs and unrecoverable states — not routine failures",
            often: "Any error you want to propagate",
            never: "Never — Go forbids it",
          },
          "bug",
          "Panic signals 'this should never happen' — nil derefs, impossible states. Expected failures (bad input, missing files) are errors returned to callers.",
        ),
        question(
          "custom-q",
          "custom-types",
          "Why implement Unwrap() on a custom error?",
          {
            chain: "So errors.Is/As can traverse into the wrapped cause",
            speed: "It makes errors faster",
            required: "It's required by the error interface",
          },
          "chain",
          "Unwrap() error returns the inner error — errors.Is/As follow the chain through your custom type to the sentinel or typed cause.",
        ),
      ],
    },
    {
      id: "http-errors",
      title: "Errors in HTTP handlers and errors.Join",
      simpler:
        "An HTTP handler that fails should tell the client what went wrong — but leak nothing internal. errors.Join (Go 1.20) bundles multiple errors into one for batch operations.",
      blocks: [
        text(
          "http-1",
          `**HTTP handlers**: return appropriate status codes and safe messages — never leak internal errors (stack traces, file paths, SQL) to clients. Log the full error server-side, send a generic message to the client.

\`\`\`go
func handler(w http.ResponseWriter, r *http.Request) {
    user, err := store.Get(r.PathValue("id"))
    if err != nil {
        if errors.Is(err, ErrNotFound) {
            http.Error(w, "user not found", 404)
        } else {
            log.Printf("get user: %v", err) // full error server-side
            http.Error(w, "internal error", 500) // generic to client
        }
        return
    }
    json.NewEncoder(w).Encode(user)
}
\`\`\`

**errors.Join(errs...)** (Go 1.20+) combines multiple errors into one — for batch operations where you want all failures, not just the first. The result unwraps to []error.`,
        ),
        code(
          "http-code",
          "go",
          `package main

import (
    "errors"
    "fmt"
)

func processAll() error {
    var errs []error
    for _, item := range items {
        if err := process(item); err != nil {
            errs = append(errs, err) // collect ALL failures
        }
    }
    return errors.Join(errs...) // nil if errs empty
}

func main() {
    err := processAll()
    if err != nil {
        fmt.Println("failures:", err) // joins messages with newlines
    }
}`,
          "errors.Join collects batch failures; HTTP handlers map errors to safe status codes",
        ),
        question(
          "http-q",
          "errors-values",
          "A handler's store.Get fails with a DB connection error. What should the client see?",
          {
            generic: "500 'internal error' — log the real error server-side only",
            leak: "The full DB error message — it's informative",
            panic: "Let it panic",
          },
          "generic",
          "Clients get generic messages; internal errors (paths, SQL, stack traces) go to logs only — leaking them is a security and UX problem.",
        ),
        question(
          "join-q",
          "errors-values",
          "errors.Join(e1, e2, e3) returns…",
          {
            all: "An error wrapping all three — nil if the slice is empty",
            first: "Only the first error",
            last: "Only the last error",
          },
          "all",
          "errors.Join bundles multiple errors into one with Unwrap() []error — for batch operations reporting all failures at once.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Writing any Go function that can fail",
      "Designing error types callers can inspect",
      "Handling errors in HTTP handlers and batch operations",
    ],
    avoid: [
      "Defining what errors MEAN for your domain — that's API design",
      "Panic/recover for control flow — errors are for failures",
    ],
  },

  explain: {
    prompt: "Explain the difference between %w and %v in fmt.Errorf, and why it matters for errors.Is.",
    modelAnswer:
      "%w wraps the error preserving the Unwrap() chain — errors.Is and errors.As can traverse through it to find sentinels and typed causes. %v formats the error's message as plain text, destroying the chain. Always use %w when wrapping errors you want callers to inspect; %v is only for final logging where the chain no longer matters.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-value",
      "errors-values",
      "Go's error handling model is…",
      {
        return: "Errors as return values — no exceptions, explicit checks",
        throw: "Exceptions like Java",
        panic: "Always panic on error",
      },
      "return",
      "Functions return (T, error); callers check err != nil — every failure path is visible.",
    ),
    reviewQuestion(
      "rq-sentinel",
      "sentinel",
      "A sentinel error is…",
      {
        var: "A package-level var compared with == or errors.Is",
        type: "A custom struct type",
        panic: "A panic value",
      },
      "var",
      "Sentinels are shared, comparable errors like io.EOF — declared once, returned for identification.",
    ),
    reviewQuestion(
      "rq-wrap",
      "wrapping",
      "fmt.Errorf with %w vs %v…",
      {
        chain: "%w preserves the unwrap chain; %v loses it",
        same: "They're identical",
        panic: "%v panics on nil",
      },
      "chain",
      "%w creates a wrapError enabling errors.Is/As traversal; %v formats text only.",
    ),
    reviewQuestion(
      "rq-isas",
      "is-as",
      "errors.Is vs errors.As…",
      {
        match: "Is finds by equality/sentinel; As extracts a typed error",
        same: "They're the same",
        reverse: "As checks equality, Is extracts types",
      },
      "match",
      "Is compares values through the chain; As finds and copies a type-matching error.",
    ),
    reviewQuestion(
      "rq-panic",
      "panic-vs-error",
      "Panic is appropriate for…",
      {
        bug: "Programmer bugs and unrecoverable states",
        routine: "Expected failures like missing files",
        io: "I/O errors",
      },
      "bug",
      "Panic = 'should never happen'; errors = expected failures callers handle.",
    ),
  ],

  summary: [
    "Errors are values: functions return (T, error), callers check explicitly — no try/catch.",
    "Sentinel errors (var ErrX = errors.New) are compared with == or errors.Is.",
    "fmt.Errorf %w wraps preserving the chain; %v destroys it — always %w when wrapping.",
    "errors.Is finds sentinels through Unwrap chains; errors.As extracts typed errors.",
    "Custom error structs carry fields; implement Unwrap() to chain causes.",
    "Panic is for bugs/unrecoverable states; routine failures are errors.",
    "HTTP handlers map errors to safe status codes; log details server-side only.",
    "errors.Join (Go 1.20+) bundles batch failures into one error.",
  ],

  sources: [
    { label: "go.dev — Error handling (Effective Go)", url: "https://go.dev/doc/effective_go#errors" },
    { label: "go.dev — Errors are values (blog)", url: "https://go.dev/blog/errors-are-values" },
    { label: "pkg.go.dev — errors package", url: "https://pkg.go.dev/errors" },
    { label: "pkg.go.dev — fmt.Errorf", url: "https://pkg.go.dev/fmt#Errorf" },
    { label: "go.dev — Go 1.20 errors.Join", url: "https://go.dev/doc/go1.20" },
    { label: "go.dev — Panic and recover", url: "https://go.dev/ref/spec#Handling_panics" },
  ],
};
