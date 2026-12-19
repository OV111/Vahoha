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
  topicId: "go-net-http",
  title: "net/http: handlers and ServeMux routing",
  mystery:
    "Go 1.22's ServeMux understands 'GET /users/{id}' — a pattern that captures path segments AND restricts methods. Before that, routing meant third-party frameworks or manual parsing. How does the standard library router work now?",
  minutes: 15,
  lang: "go",
  requires: ["go-stdlib-design", "go-interfaces"],

  shortAnswer:
    "net/http provides production HTTP without frameworks — http.Handler interface (ServeHTTP) and http.ServeMux routing. Go 1.22+ ServeMux supports method patterns and {wildcard} segments via r.PathValue(). Middleware is just wrapping handlers.",

  ideas: [
    { id: "handler-iface", text: "http.Handler interface: ServeHTTP(ResponseWriter, *Request) — any type can be a handler" },
    { id: "serve-mux", text: "http.ServeMux routes patterns to handlers — longest match wins" },
    { id: "go122-routing", text: "Go 1.22+ ServeMux: method patterns 'GET /path' and {wildcards} via r.PathValue()" },
    { id: "middleware", text: "Middleware wraps handlers — func(next http.Handler) http.Handler chain" },
    { id: "response-writer", text: "http.ResponseWriter writes status/headers/body — WriteHeader before Write" },
    { id: "request-ctx", text: "r.Context() carries request-scoped cancellation — canceled on client disconnect" },
  ],

  misconceptions: [
    {
      id: "need-framework",
      belief: "You need Gin/Echo/Chi for Go HTTP",
      correction: "net/http is production-ready — ServeMux + Handler covers most routing. Frameworks add sugar but same core.",
    },
    {
      id: "pathvalue-old",
      belief: "r.PathValue only works with old-style patterns",
      correction: "PathValue works with Go 1.22+ {wildcard} patterns — r.PathValue(\"id\") returns the captured segment.",
    },
    {
      id: "writeheader-order",
      belief: "You can call WriteHeader after Write",
      correction: "WriteHeader must be called BEFORE Write — first Write implicitly sends 200. After that, status is locked.",
    },
    {
      id: "default-client",
      belief: "http.DefaultClient is fine",
      correction: "DefaultClient has no timeout — hung requests block forever. Always set Timeout.",
    },
  ],

  sections: [
    {
      id: "handler",
      title: "The Handler interface",
      simpler:
        "http.Handler is a waiter with a tray — ServeHTTP takes the request (what customer ordered) and the response writer (the tray to put food on). Any type with that method can serve HTTP.",
      blocks: [
        text(
          "h-1",
          `**http.Handler** interface — ONE method:

\`\`\`go
type Handler interface {
    ServeHTTP(w ResponseWriter, r *Request)
}
\`\`\`

Any type with ServeHTTP is a handler — functions via HandleFunc, structs for stateful handlers, middleware wrappers.

**ResponseWriter**: writes status, headers, body:

\`\`\`go
w.WriteHeader(201)        // status FIRST
w.Header().Set("X-Custom", "val") // headers before WriteHeader
fmt.Fprintln(w, "body")   // body — implicit WriteHeader(200) if not called
\`\`\`

**Request**: method, URL, headers, body, path values, context:

\`\`\`go
r.Method          // GET, POST...
r.URL.Path        // /users/123
r.PathValue("id") // Go 1.22+ wildcard capture
r.Context()       // request-scoped context
\`\`\``,
        ),
        code(
          "h-code",
          "go",
          `package main

import (
    "fmt"
    "net/http"
)

func helloHandler(w http.ResponseWriter, r *http.Request) {
    fmt.Fprintf(w, "Hello, %s!", r.PathValue("name"))
}

func main() {
    mux := http.NewServeMux()
    mux.HandleFunc("GET /hello/{name}", helloHandler)
    http.ListenAndServe(":8080", mux)
}`,
          "Handler interface = ServeHTTP; PathValue gets {wildcard} captures",
        ),
        question(
          "handler-q",
          "handler-iface",
          "http.Handler requires which method?",
          {
            servehttp: "ServeHTTP(ResponseWriter, *Request) — one method",
            handle: "Handle()",
            serve: "Serve()",
          },
          "servehttp",
          "http.Handler is a single-method interface — ServeHTTP(w, r). Any type with it can serve HTTP.",
        ),
        question(
          "writeheader-q",
          "response-writer",
          "WriteHeader must be called…",
          {
            before: "Before Write — first Write implicitly sends 200",
            after: "After Write",
            anytime: "Anytime",
          },
          "before",
          "WriteHeader sends status+headers — must precede body Write. First Write without WriteHeader sends implicit 200.",
        ),
      ],
    },
    {
      id: "mux",
      title: "ServeMux routing (Go 1.22+)",
      simpler:
        "ServeMux is a traffic cop — it matches incoming requests to handlers by pattern. Go 1.22 gave it methods and wildcards: 'GET /users/{id}' matches only GETs and captures the id.",
      blocks: [
        text(
          "mux-1",
          `**ServeMux** routes patterns to handlers — longest match wins:

\`\`\`go
mux := http.NewServeMux()
mux.HandleFunc("GET /users/{id}", getUser)      // method + wildcard
mux.HandleFunc("POST /users", createUser)       // method-restricted
mux.HandleFunc("/static/", http.FileServer(...)) // subtree
mux.HandleFunc("/", catchAll)                    // fallback
\`\`\`

**Go 1.22 patterns**:
- \`"GET /path"\` — method-specific
- \`"/users/{id}"\` — wildcard segment
- \`"/files/{path...}"\` — multi-segment wildcard
- \`r.PathValue("id")\` — retrieve captured value
- \`r.PathValue("path")\` — multi-segment capture

**Pre-1.22**: patterns were just paths — method checks and param parsing manual.

**Method mismatch**: \`"GET /users"\` doesn't match POST — returns 405 automatically.

**Subtree patterns**: trailing slash \`"/static/"\` matches everything under it.`,
        ),
        code(
          "mux-code",
          "go",
          `package main

import (
    "fmt"
    "net/http"
)

func main() {
    mux := http.NewServeMux()
    mux.HandleFunc("GET /users/{id}", func(w http.ResponseWriter, r *http.Request) {
        fmt.Fprintf(w, "user %s", r.PathValue("id"))
    })
    mux.HandleFunc("POST /users", func(w http.ResponseWriter, r *http.Request) {
        w.WriteHeader(201)
    })
    mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        http.NotFound(w, r)
    })
    http.ListenAndServe(":8080", mux)
}`,
          "Go 1.22 ServeMux: methods, {wildcards}, PathValue — no framework needed",
        ),
        compare(
          "mux-old-vs-new",
          `// Go 1.21 and earlier
mux.HandleFunc("/users/", func(w, r) {
    id := strings.TrimPrefix(r.URL.Path, "/users/")
    if r.Method != "GET" { ... }
})`,
          `// Go 1.22+
mux.HandleFunc("GET /users/{id}", func(w, r) {
    id := r.PathValue("id")
})`,
          "Go 1.22 ServeMux handles methods and wildcards natively — no manual parsing.",
        ),
        question(
          "mux-q",
          "go122-routing",
          "mux.HandleFunc(\"GET /users/{id}\", h) — what does {id} do?",
          {
            wildcard: "Captures path segment — r.PathValue(\"id\") returns it",
            regex: "Regex group",
            query: "Query param",
          },
          "wildcard",
          "{id} is a wildcard segment — matches one path part, r.PathValue retrieves it. {path...} matches multiple.",
        ),
        question(
          "method-q",
          "go122-routing",
          "Pattern \"GET /users\" receiving a POST request returns…",
          {
            m: "405 Method Not Allowed — automatic",
            n: "404 Not Found",
            h: "Handler runs anyway",
          },
          "m",
          "Method-specific patterns return 405 for wrong methods — ServeMux handles it automatically.",
        ),
        realCase(
          "mux-upgrade",
          "The router that needed a framework",
          "A service used a third-party router just for method routing and path params — added a dependency for what stdlib now does.",
          "Dependency bloat; router bugs; upgrade friction.",
          "Pre-Go 1.22 ServeMux lacked method patterns and wildcards — needed external router.",
          "Upgraded to Go 1.22+ — ServeMux handles GET/POST patterns and {id} wildcards natively. Removed router dependency.",
        ),
      ],
    },
    {
      id: "middleware",
      title: "Middleware: wrapping handlers",
      simpler:
        "Middleware is an onion — each layer wraps the next, adding behavior before and after. Logging middleware logs, auth middleware checks, error middleware catches — all by wrapping ServeHTTP.",
      blocks: [
        text(
          "mw-1",
          `**Middleware pattern**: wrap http.Handler with another handler:

\`\`\`go
func loggingMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        next.ServeHTTP(w, r) // call the wrapped handler
        log.Printf("%s %s %v", r.Method, r.URL.Path, time.Since(start))
    })
}

mux := http.NewServeMux()
mux.HandleFunc("/api/", apiHandler)

// Wrap the whole mux
http.ListenAndServe(":8080", loggingMiddleware(mux))
\`\`\`

**Chain**: \`auth(logging(recovery(mux)))\` — each wraps the next. Order matters — outermost runs first.

**Common middleware**: logging, auth, CORS, rate limiting, recovery (catch panics), request ID, metrics.

**ResponseWriter wrapping**: to capture status code, wrap ResponseWriter — middleware needs custom writer to intercept WriteHeader.`,
        ),
        code(
          "mw-code",
          "go",
          `package main

import (
    "fmt"
    "log"
    "net/http"
    "time"
)

func logging(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        next.ServeHTTP(w, r)
        log.Printf("%s %s took %v", r.Method, r.URL.Path, time.Since(start))
    })
}

func main() {
    mux := http.NewServeMux()
    mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        fmt.Fprintln(w, "hello")
    })
    http.ListenAndServe(":8080", logging(mux))
}`,
          "Middleware wraps handlers — logging, auth, recovery all via HandlerFunc",
        ),
        question(
          "mw-q",
          "middleware",
          "Middleware works by…",
          {
            wrap: "Wrapping http.Handler — each layer adds behavior before/after next.ServeHTTP",
            hook: "Framework hooks",
            global: "Global functions",
          },
          "wrap",
          "Middleware is just handler wrapping — func(next Handler) Handler. Chain them: auth(logging(mux)).",
        ),
        question(
          "order-q",
          "middleware",
          "In auth(logging(mux)), which runs first on a request?",
          {
            auth: "auth — outermost wrapper runs first",
            logging: "logging",
            mux: "mux",
          },
          "auth",
          "Outermost middleware runs first — auth wraps logging wraps mux. Request flows auth → logging → mux → back out.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "HTTP services — net/http + ServeMux is production-ready",
      "Go 1.22+ routing — method patterns, {wildcards}, PathValue",
      "Middleware — wrap handlers for logging, auth, recovery",
      "Simple APIs — no framework dependency needed",
    ],
    avoid: [
      "http.DefaultClient — no timeout",
      "Manual path parsing — use Go 1.22+ patterns",
      "WriteHeader after Write — status already sent",
      "Framework for simple routing — stdlib suffices",
    ],
  },

  explain: {
    prompt: "Explain Go 1.22 ServeMux enhancements and how PathValue works.",
    modelAnswer:
      "Go 1.22 added method patterns ('GET /users') and wildcard segments ('/users/{id}', '/files/{path...}') to ServeMux. Method mismatches return 405 automatically. Wildcards capture path segments — r.PathValue(\"id\") returns the matched value. This eliminates the need for third-party routers for most use cases.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-handler",
      "handler-iface",
      "http.Handler requires…",
      {
        servehttp: "ServeHTTP(ResponseWriter, *Request)",
        handle: "Handle()",
        serve: "Serve()",
      },
      "servehttp",
      "Single-method interface — any type with ServeHTTP can serve HTTP.",
    ),
    reviewQuestion(
      "rq-mux",
      "go122-routing",
      "Go 1.22 ServeMux supports…",
      {
        methods: "Method patterns (GET /path) and {wildcards} via PathValue",
        regex: "Regex routing",
        middleware: "Built-in middleware",
      },
      "methods",
      "Method patterns restrict by HTTP method; {id} wildcards capture segments — r.PathValue retrieves.",
    ),
    reviewQuestion(
      "rq-pathvalue",
      "go122-routing",
      "r.PathValue(\"id\") returns…",
      {
        wildcard: "The {id} wildcard segment from the matched pattern",
        query: "Query parameter",
        header: "Header value",
      },
      "wildcard",
      "PathValue retrieves wildcard captures from Go 1.22+ patterns — {id}, {path...} etc.",
    ),
    reviewQuestion(
      "rq-405",
      "go122-routing",
      "Method mismatch on ServeMux returns…",
      {
        auto405: "405 Method Not Allowed — automatic",
        404: "404",
        handler: "Handler runs",
      },
      "auto405",
      "'GET /users' pattern + POST request = automatic 405 — no manual method checking.",
    ),
    reviewQuestion(
      "rq-middleware",
      "middleware",
      "Middleware pattern is…",
      {
        wrap: "func(next Handler) Handler — wraps ServeHTTP",
        hook: "Framework hooks",
        global: "Global middleware",
      },
      "wrap",
      "Middleware wraps handlers — auth(logging(mux)) chains them, outermost runs first.",
    ),
    reviewQuestion(
      "rq-writeheader",
      "response-writer",
      "WriteHeader must be called…",
      {
        before: "Before Write — first Write sends implicit 200",
        after: "After Write",
        anytime: "Anytime",
      },
      "before",
      "WriteHeader sends status+headers — must precede body. First Write without it sends 200.",
    ),
  ],

  summary: [
    "http.Handler = ServeHTTP(w, r) — single-method interface.",
    "ResponseWriter: WriteHeader before Write; Request has Method, URL, Context.",
    "Go 1.22 ServeMux: 'GET /path' methods, {id} wildcards, {path...} multi-segment.",
    "r.PathValue(\"id\") retrieves wildcard captures.",
    "Method mismatch → automatic 405.",
    "Middleware = wrapping handlers — auth(logging(mux)) chains.",
    "net/http is production-ready — frameworks optional.",
    "r.Context() carries request cancellation — canceled on disconnect.",
  ],

  sources: [
    { label: "go.dev — net/http package", url: "https://pkg.go.dev/net/http" },
    { label: "go.dev — Go 1.22 ServeMux enhancements", url: "https://go.dev/doc/go1.22#enhanced-routing" },
    { label: "go.dev — Writing Web Applications tutorial", url: "https://go.dev/doc/articles/wiki/" },
    { label: "go.dev — Effective Go: HTTP servers", url: "https://go.dev/doc/effective_go#http-servers" },
    { label: "pkg.go.dev — http.ServeMux", url: "https://pkg.go.dev/net/http#ServeMux" },
  ],
};
