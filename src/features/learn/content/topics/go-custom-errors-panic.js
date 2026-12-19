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
  topicId: "go-custom-errors-panic",
  title: "Custom error types, panic, and HTTP errors",
  mystery:
    "Your API returns 500 with 'internal error' — but the real cause was a validation failure three layers down that got wrapped into nothing. And somewhere a goroutine panicked, crashing the whole process. When should Go panic vs return an error?",
  minutes: 15,
  lang: "go",
  requires: ["go-errors"],

  shortAnswer:
    "Custom error types (structs implementing Error()) carry context callers can inspect with errors.As. panic is for programmer bugs and unrecoverable states — errors are for expected failures. HTTP handlers should map errors to status codes, never leak internals.",

  ideas: [
    { id: "custom-types", text: "Custom error structs implement Error() and carry fields — errors.As extracts them" },
    { id: "panic-vs-error", text: "panic = programmer bug/unrecoverable; error = expected failure the caller handles" },
    { id: "recover", text: "recover() in deferred function catches panics — for middleware/boundaries, not normal flow" },
    { id: "http-errors", text: "HTTP handlers map errors to status codes — 4xx client errors, 5xx server errors, never leak internals" },
    { id: "error-context", text: "Wrap errors with context (%w) AND return typed errors for programmatic handling" },
    { id: "sentinel-vs-type", text: "Sentinel errors for simple cases; custom types when callers need structured data" },
  ],

  misconceptions: [
    {
      id: "panic-for-errors",
      belief: "Use panic for any error — it's more visible",
      correction: "panic crashes the goroutine (and process without recover). Errors are for expected failures — validation, not-found, timeouts.",
    },
    {
      id: "recover-everywhere",
      belief: "Add recover() everywhere to be safe",
      correction: "recover only at boundaries (HTTP middleware, goroutine entry). Swallowing panics everywhere hides bugs.",
    },
    {
      id: "leak-errors",
      belief: "Return raw error messages to HTTP clients",
      correction: "Internal errors may leak sensitive info — return generic messages, log details server-side.",
    },
    {
      id: "errors-new-only",
      belief: "errors.New is enough for all errors",
      correction: "Custom types carry context — callers need errors.As to extract fields like status codes or validation details.",
    },
  ],

  sections: [
    {
      id: "custom",
      title: "Custom error types",
      simpler:
        "A custom error is an error with a name tag — not just 'something went wrong' but 'ValidationError: email is invalid, field=email'. Callers can check the tag and react specifically.",
      blocks: [
        text(
          "custom-1",
          `**Custom error types**: structs implementing \`Error() string\` with extra fields:

\`\`\`go
type ValidationError struct {
    Field   string
    Message string
}

func (e *ValidationError) Error() string {
    return fmt.Sprintf("%s: %s", e.Field, e.Message)
}

func validate(email string) error {
    if !strings.Contains(email, "@") {
        return &ValidationError{Field: "email", Message: "invalid format"}
    }
    return nil
}
\`\`\`

**errors.As extracts** the typed error:

\`\`\`go
var ve *ValidationError
if errors.As(err, &ve) {
    fmt.Println(ve.Field) // "email" — structured access!
}
\`\`\`

**When to use**: callers need to distinguish error kinds programmatically — HTTP status mapping, retry logic, field-level validation. For simple 'is this the error?', sentinel vars suffice.`,
        ),
        code(
          "custom-code",
          "go",
          `package main

import (
    "errors"
    "fmt"
)

type NotFoundError struct{ Resource string }

func (e *NotFoundError) Error() string {
    return fmt.Sprintf("%s not found", e.Resource)
}

func getUser(id string) error {
    return &NotFoundError{Resource: "user " + id}
}

func main() {
    err := getUser("123")
    var nf *NotFoundError
    if errors.As(err, &nf) {
        fmt.Println("404 for:", nf.Resource)
    }
}`,
          "Custom error types carry fields — errors.As extracts them for programmatic handling",
        ),
        question(
          "custom-q",
          "custom-types",
          "When should you use a custom error type vs sentinel error?",
          {
            fields: "When callers need structured data — fields, status codes, context",
            always: "Always use custom types",
            never: "Never — sentinels are enough",
          },
          "fields",
          "Custom types when callers need to extract fields (errors.As). Sentinels for simple 'is this THE error?' checks.",
        ),
        question(
          "as-q",
          "custom-types",
          "errors.As(err, &target) does what?",
          {
            extract: "Extracts a typed error from the chain — target gets the concrete type",
            compare: "Compares errors",
            wrap: "Wraps the error",
          },
          "extract",
          "errors.As finds the first error in the chain assignable to target's type — extracts *ValidationError, *NotFoundError, etc.",
        ),
      ],
    },
    {
      id: "panic",
      title: "Panic vs error: when to use which",
      simpler:
        "Errors are 'the file wasn't found' — expected, handle it. Panics are 'the building is on fire' — stop everything. Go reserves panic for bugs and unrecoverable states.",
      blocks: [
        text(
          "panic-1",
          `**Errors** are expected failures — file not found, invalid input, network timeout. The caller decides how to handle.

**panic** is for programmer bugs and unrecoverable states — nil dereference, index out of range, invariant violations. It crashes the goroutine.

\`\`\`go
// ERROR: expected failure
func ReadConfig(path string) ([]byte, error) {
    return os.ReadFile(path) // file might not exist
}

// PANIC: programmer bug — should never happen
func divide(a, b int) int {
    if b == 0 {
        panic("division by zero") // bug, not expected failure
    }
    return a / b
}
\`\`\`

**recover()**: deferred function can catch panics:

\`\`\`go
func safeCall() {
    defer func() {
        if r := recover(); r != nil {
            log.Println("recovered:", r)
        }
    }()
    mightPanic()
}
\`\`\`

Use recover at boundaries — HTTP middleware, goroutine entry points — NOT to swallow errors in normal flow.`,
        ),
        code(
          "panic-code",
          "go",
          `package main

import "fmt"

func risky() {
    defer func() {
        if r := recover(); r != nil {
            fmt.Println("recovered:", r)
        }
    }()
    panic("something went wrong")
}

func main() {
    risky() // prints "recovered: something went wrong"
    fmt.Println("continues normally")
}`,
          "recover in deferred func catches panics — use at boundaries only",
        ),
        compare(
          "panic-vs-error",
          `// Expected failure — return error
if err != nil {
    return fmt.Errorf("read config: %w", err)
}`,
          `// Programmer bug — panic
if config == nil {
    panic("config is nil — initialization bug")
}`,
          "Errors = caller handles. Panic = programmer bug or unrecoverable — crashes without recover.",
        ),
        question(
          "panic-q",
          "panic-vs-error",
          "File not found should be…",
          {
            error: "An error — expected failure the caller handles",
            panic: "A panic — stop everything",
            log: "Just logged",
          },
          "error",
          "File not found is expected — return error, let caller decide (retry, default, fail request). Panics are for bugs.",
        ),
        question(
          "recover-q",
          "recover",
          "Where should recover() be used?",
          {
            boundary: "At boundaries — HTTP middleware, goroutine entry — not normal flow",
            everywhere: "Everywhere to be safe",
            never: "Never",
          },
          "boundary",
          "recover at boundaries prevents one panic from crashing everything — but using it everywhere hides bugs that should crash.",
        ),
      ],
    },
    {
      id: "http",
      title: "Error handling in HTTP handlers",
      simpler:
        "An HTTP handler is a translator — it converts Go errors into HTTP status codes and safe messages. Never leak internals to the client.",
      blocks: [
        text(
          "http-1",
          `**HTTP error mapping**: errors → status codes:

- **4xx** — client errors: bad request (400), unauthorized (401), not found (404), validation (422)
- **5xx** — server errors: internal (500), unavailable (503)

**Never leak internals**: DB errors, file paths, stack traces → generic client message + detailed server log.

\`\`\`go
func handleGetUser(w http.ResponseWriter, r *http.Request) {
    user, err := getUser(r.PathValue("id"))
    if err != nil {
        var nf *NotFoundError
        if errors.As(err, &nf) {
            http.Error(w, "user not found", 404)
            return
        }
        // Internal error — log details, generic response
        log.Printf("getUser failed: %v", err)
        http.Error(w, "internal error", 500)
        return
    }
    json.NewEncoder(w).Encode(user)
}
\`\`\`

**Middleware pattern**: centralize error handling — handlers return errors, middleware maps to HTTP responses.`,
        ),
        code(
          "http-code",
          "go",
          `package main

import (
    "encoding/json"
    "errors"
    "log"
    "net/http"
)

type APIError struct {
    Status  int
    Message string
}

func (e *APIError) Error() string { return e.Message }

func handle(w http.ResponseWriter, r *http.Request) {
    result, err := process(r)
    if err != nil {
        var apiErr *APIError
        if errors.As(err, &apiErr) {
            writeJSON(w, apiErr.Status, map[string]string{"error": apiErr.Message})
            return
        }
        log.Printf("internal: %v", err) // log details
        writeJSON(w, 500, map[string]string{"error": "internal error"})
        return
    }
    writeJSON(w, 200, result)
}`,
          "Map errors to status codes; log internals, return generic messages",
        ),
        question(
          "http-q",
          "http-errors",
          "A database connection failure in a handler should return…",
          {
            generic: "500 'internal error' to client + detailed log server-side",
            detail: "500 with the DB error message",
            panic: "Panic",
          },
          "generic",
          "Internal errors → generic client message (don't leak internals) + detailed server log. Client errors (4xx) can have specific messages.",
        ),
        question(
          "status-q",
          "http-errors",
          "Validation failure (bad email format) maps to…",
          {
            client: "4xx — client's fault (400/422), specific message OK",
            server: "500 — server error",
            panic: "Panic",
          },
          "client",
          "Validation errors are client errors — 400/422 with specific message helps the client fix the request. 5xx is for server failures.",
        ),
        realCase(
          "error-leak",
          "The API that exposed database internals",
          "An API returned raw database errors to clients — 'pq: duplicate key value violates unique constraint users_email_key'.",
          "Attackers learned table names, column names, and constraint details — aided further attacks.",
          "Internal errors passed directly to http.Error — full DB error messages leaked.",
          "Mapped errors to safe messages — 500 'internal error' + server-side logging. Specific 4xx messages only for client-caused errors.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Expected failures — validation, not-found, timeouts → errors",
      "Programmer bugs, invariant violations → panic",
      "HTTP handlers — map errors to status codes, never leak internals",
      "recover() at boundaries — middleware, goroutine entry",
    ],
    avoid: [
      "panic for expected failures — crashes goroutines/process",
      "recover everywhere — hides bugs",
      "Returning internal error details to clients",
      "errors.New when callers need structured data — use custom types",
    ],
  },

  explain: {
    prompt: "Explain when to panic vs return an error in Go.",
    modelAnswer:
      "Return errors for expected failures — file not found, invalid input, network issues. The caller decides how to handle. Panic for programmer bugs and unrecoverable states — nil dereference, invariant violations, 'this should never happen'. Panics crash the goroutine; recover() can catch them but should only be used at boundaries like HTTP middleware, not to swallow normal errors.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-custom",
      "custom-types",
      "Custom error types are useful when…",
      {
        fields: "Callers need structured data — fields, status codes via errors.As",
        always: "Always",
        never: "Never",
      },
      "fields",
      "Custom types carry context — errors.As extracts *ValidationError with its Field/Message for programmatic handling.",
    ),
    reviewQuestion(
      "rq-panic",
      "panic-vs-error",
      "panic is for…",
      {
        bugs: "Programmer bugs and unrecoverable states — not expected failures",
        errors: "All errors",
        style: "Style preference",
      },
      "bugs",
      "Errors = expected failures caller handles. Panic = bugs/invariants — crashes without recover.",
    ),
    reviewQuestion(
      "rq-recover",
      "recover",
      "recover() should be used…",
      {
        boundary: "At boundaries — middleware, goroutine entry — not normal flow",
        everywhere: "Everywhere",
        never: "Never",
      },
      "boundary",
      "recover at boundaries prevents crashes spreading — using it everywhere hides bugs.",
    ),
    reviewQuestion(
      "rq-http",
      "http-errors",
      "Internal server errors should return to clients…",
      {
        generic: "Generic 'internal error' + detailed server log — never leak internals",
        detail: "Full error details",
        panic: "Panic",
      },
      "generic",
      "5xx → generic client message + server-side logging. 4xx can have specific messages for client-caused errors.",
    ),
    reviewQuestion(
      "rq-4xx",
      "http-errors",
      "Validation errors map to…",
      {
        client: "4xx — client fault, specific message helps them fix",
        server: "500",
        panic: "Panic",
      },
      "client",
      "Bad input is client's fault — 400/422 with specific message. 5xx is for server failures.",
    ),
    reviewQuestion(
      "rq-as",
      "custom-types",
      "errors.As extracts…",
      {
        typed: "A typed error from the chain — concrete type with fields",
        string: "Error string",
        bool: "Boolean",
      },
      "typed",
      "errors.As finds the first error assignable to target type — extracts *CustomError for field access.",
    ),
  ],

  summary: [
    "Custom error types: structs with Error() + fields — errors.As extracts them.",
    "Use custom types when callers need structured data; sentinels for simple checks.",
    "panic = programmer bugs/unrecoverable; error = expected failures.",
    "recover() only at boundaries — middleware, goroutine entry — never to swallow errors.",
    "HTTP: 4xx client errors (specific OK), 5xx server errors (generic + log).",
    "Never leak internal error details to HTTP clients — security risk.",
    "Wrap with %w for context AND return typed errors for programmatic handling.",
  ],

  sources: [
    { label: "go.dev — Error handling", url: "https://go.dev/blog/error-handling-and-go" },
    { label: "go.dev — Effective Go: errors", url: "https://go.dev/doc/effective_go#errors" },
    { label: "pkg.go.dev — errors package", url: "https://pkg.go.dev/errors" },
    { label: "go.dev — Spec: Handling panics", url: "https://go.dev/ref/spec#Handling_panics" },
    { label: "go.dev — Blog: error handling in Upspin", url: "https://go.dev/blog/upspin-errors" },
  ],
};
