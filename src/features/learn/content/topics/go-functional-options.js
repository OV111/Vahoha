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
  topicId: "go-functional-options",
  title: "Functional options pattern",
  mystery:
    "NewServer(\":8080\") works. NewServer(\":8080\", WithTimeout(5s)) works. NewServer(\":8080\", WithTimeout(5s), WithTLS(cert)) works. One function handles unlimited option combinations without breaking when you add option #20. How?",
  minutes: 10,
  lang: "go",
  requires: ["go-basics", "go-functions-loops"],

  shortAnswer:
    "Functional options are variadic functions that configure a struct — NewServer(addr, WithTimeout(5s), WithTLS(cert)). Each option is func(*Server) setting one field. Flexible configuration without constructor explosion or breaking API changes.",

  ideas: [
    { id: "func-options", text: "Variadic option funcs configure structs — NewServer(addr, opt1, opt2)" },
    { id: "option-type", text: "type Option func(*Server) — each option modifies the struct" },
    { id: "defaults", text: "Defaults set first, options override — sensible zero-config behavior" },
    { id: "no-break", text: "Adding options doesn't break API — existing callers unaffected" },
    { id: "vs-constructors", text: "vs NewServerWithTimeoutAndTLS — no constructor explosion" },
    { id: "validation", text: "Options can validate — return error from constructor if invalid" },
  ],

  misconceptions: [
    {
      id: "overkill",
      belief: "Functional options are overkill for simple constructors",
      correction: "For 1-2 options, simple params work. Options shine with 3+ optional settings or evolving APIs.",
    },
    {
      id: "order-matters",
      belief: "Option order doesn't matter",
      correction: "Options apply in order — later options can override earlier ones. Document if order matters.",
    },
    {
      id: "nil-options",
      belief: "You must pass all options",
      correction: "Options are optional — variadic means zero or more. Defaults apply for unset options.",
    },
    {
      id: "interface-needed",
      belief: "You need interfaces for options",
      correction: "Options are just functions — func(*Server). No interface needed, simpler than interface-based options.",
    },
  ],

  sections: [
    {
      id: "pattern",
      title: "The pattern: options as functions",
      simpler:
        "Functional options are like a build-your-own burger — you start with a base (defaults) and add toppings (options) in any combination. The kitchen (constructor) applies each topping.",
      blocks: [
        text(
          "pat-1",
          `**The pattern**: variadic option functions modify a config struct:

\`\`\`go
type Server struct {
    addr    string
    timeout time.Duration
    tls     *tls.Config
}

type Option func(*Server)

func WithTimeout(d time.Duration) Option {
    return func(s *Server) { s.timeout = d }
}

func WithTLS(config *tls.Config) Option {
    return func(s *Server) { s.tls = config }
}

func NewServer(addr string, opts ...Option) *Server {
    s := &Server{addr: addr, timeout: 30 * time.Second} // defaults
    for _, opt := range opts {
        opt(s) // apply each option
    }
    return s
}
\`\`\`

**Usage**: \`NewServer(":8080")\`, \`NewServer(":8080", WithTimeout(5*time.Second))\`, \`NewServer(":8080", WithTimeout(5s), WithTLS(cert))\`

**Why it works**: variadic = any number of options; each is a function modifying the struct; defaults apply first, options override.`,
        ),
        code(
          "pat-code",
          "go",
          `package main

import (
    "fmt"
    "time"
)

type Server struct {
    addr    string
    timeout time.Duration
    tls     bool
}

type Option func(*Server)

func WithTimeout(d time.Duration) Option {
    return func(s *Server) { s.timeout = d }
}

func WithTLS() Option {
    return func(s *Server) { s.tls = true }
}

func NewServer(addr string, opts ...Option) *Server {
    s := &Server{addr: addr, timeout: 30 * time.Second, tls: false}
    for _, opt := range opts {
        opt(s)
    }
    return s
}

func main() {
    s1 := NewServer(":8080")
    s2 := NewServer(":8080", WithTimeout(5*time.Second), WithTLS())
    fmt.Println(s1.timeout, s1.tls) // 30s false
    fmt.Println(s2.timeout, s2.tls) // 5s true
}`,
          "Defaults + variadic options — any combination works",
        ),
        question(
          "pat-q",
          "func-options",
          "type Option func(*Server) means…",
          {
            funcmod: "Each option is a function that modifies the Server struct",
            interface: "An interface",
            struct: "A struct",
          },
          "funcmod",
          "Option is a function type — each option modifies the config struct. Variadic opts ...Option accepts any number.",
        ),
        question(
          "defaults-q",
          "defaults",
          "In NewServer, defaults are set…",
          {
            first: "Before applying options — options override defaults",
            after: "After options",
            never: "Never — must specify all",
          },
          "first",
          "Defaults in struct literal, then options applied — unset options keep defaults. Sensible zero-config.",
        ),
      ],
    },
    {
      id: "benefits",
      title: "Benefits and when to use",
      simpler:
        "Functional options give you a flexible API that won't break — add option #20 and existing callers don't care. No constructor explosion, no breaking changes.",
      blocks: [
        text(
          "ben-1",
          `**Benefits**:

1. **No constructor explosion**: NewServer, NewServerWithTimeout, NewServerWithTLS, NewServerWithTimeoutAndTLS... — options replace this combinatorial mess.

2. **API stability**: add option #20 — existing callers unaffected. Constructor signature stays \`NewServer(addr, opts...)\`.

3. **Selective configuration**: callers specify only what they need — \`NewServer(addr, WithTimeout(5s))\` gets default TLS.

4. **Readable call sites**: \`WithTimeout(5*time.Second)\` self-documents vs positional args.

5. **Validation**: constructor can validate after options applied — return error if invalid combo.

**vs alternatives**:
- **Config struct param**: \`NewServer(addr, Config{Timeout: 5s})\` — works but verbose, zero-value ambiguity
- **Builder pattern**: more ceremony, fluent API vs simple function calls
- **Interface options**: more complex — functions are simpler

**When NOT**: 1-2 options — simple params fine. Options add indirection; use when you have 3+ optional settings or evolving API.`,
        ),
        code(
          "ben-code",
          "go",
          `package main

import "fmt"

// WITHOUT options — constructor explosion
type OldServer struct{ addr string; timeout int; tls bool; cors bool }
// NewServer(addr)
// NewServerWithTimeout(addr, t)
// NewServerWithTLS(addr)
// NewServerWithTimeoutAndTLS(addr, t, tls) // explosion!

// WITH options — one constructor
type Server struct{ addr string; timeout int; tls bool; cors bool }
type Option func(*Server)

func WithTimeout(t int) Option { return func(s *Server) { s.timeout = t } }
func WithTLS() Option          { return func(s *Server) { s.tls = true } }
func WithCORS() Option         { return func(s *Server) { s.cors = true } }

func NewServer(addr string, opts ...Option) *Server {
    s := &Server{addr: addr, timeout: 30}
    for _, o := range opts { o(s) }
    return s
}

func main() {
    // Any combination — no explosion
    NewServer(":8080")
    NewServer(":8080", WithTimeout(5), WithTLS())
    NewServer(":8080", WithCORS(), WithTimeout(10), WithTLS())
}`,
          "One constructor handles all combinations — no NewServerWithXAndY explosion",
        ),
        question(
          "explosion-q",
          "vs-constructors",
          "Functional options solve what problem?",
          {
            explosion: "Constructor explosion — NewServerWithTimeoutAndTLSAndCORS... combinatorial mess",
            speed: "Speed",
            memory: "Memory",
          },
          "explosion",
          "Without options, N optional settings = 2^N constructors. Options = one variadic constructor handling all combinations.",
        ),
        question(
          "stable-q",
          "no-break",
          "Adding a new option to functional options pattern…",
          {
            safe: "Doesn't break existing callers — they just don't use the new option",
            breaks: "Breaks all callers",
            required: "Requires updating all callers",
          },
          "safe",
          "New options are opt-in — existing NewServer(addr) calls unaffected. API evolves without breaking changes.",
        ),
        realCase(
          "api-evolution",
          "The constructor that needed 15 variants",
          "An HTTP client library had NewClient, NewClientWithTimeout, NewClientWithTLS, NewClientWithTimeoutAndTLS... 15 constructors for option combinations.",
          "Adding option #16 meant another constructor; users couldn't find the right one.",
          "Every option combination needed its own constructor — combinatorial explosion.",
          "Switched to functional options — NewClient(opts...) handles all combinations, adding options never breaks API.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Constructors with 3+ optional settings — servers, clients, builders",
      "Evolving APIs — adding options without breaking callers",
      "Readable configuration — WithTimeout(5s) self-documents",
      "Libraries — stable API that grows over time",
    ],
    avoid: [
      "1-2 options — simple params are clearer",
      "Required parameters — those belong in the main signature",
      "When order matters critically — document or use config struct",
      "Over-engineering simple cases — options add indirection",
    ],
  },

  explain: {
    prompt: "Explain the functional options pattern and its benefits over constructor explosion.",
    modelAnswer:
      "Functional options are variadic functions that configure a struct — NewServer(addr, WithTimeout(5s), WithTLS(cert)). Each option is func(*Server) setting one field. Benefits: no constructor explosion (one variadic constructor vs 2^N variants), API stability (adding options doesn't break callers), selective configuration, readable call sites. Use for constructors with 3+ optional settings or evolving APIs.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-pattern",
      "func-options",
      "Functional options pattern uses…",
      {
        variadic: "Variadic option funcs — func(*Server) modifying config struct",
        interface: "Interfaces",
        builder: "Builder pattern",
      },
      "variadic",
      "Options are variadic functions modifying a struct — NewServer(addr, opt1, opt2) any combination.",
    ),
    reviewQuestion(
      "rq-explosion",
      "vs-constructors",
      "Functional options solve…",
      {
        explosion: "Constructor explosion — 2^N variants for N options",
        speed: "Speed",
        memory: "Memory",
      },
      "explosion",
      "N optional settings = 2^N constructors without options. Variadic options = one constructor, all combinations.",
    ),
    reviewQuestion(
      "rq-stable",
      "no-break",
      "Adding options to functional options…",
      {
        safe: "Doesn't break callers — opt-in, existing calls unaffected",
        breaks: "Breaks API",
        required: "Requires updates",
      },
      "safe",
      "New options are opt-in — existing NewServer(addr) calls work unchanged. API evolves safely.",
    ),
    reviewQuestion(
      "rq-defaults",
      "defaults",
      "Defaults in functional options are…",
      {
        first: "Set before options — options override, unset keep defaults",
        after: "After options",
        never: "Never set",
      },
      "first",
      "Defaults in struct literal, options applied after — unset options keep defaults. Zero-config works.",
    ),
    reviewQuestion(
      "rq-readable",
      "func-options",
      "WithTimeout(5*time.Second) at call site is…",
      {
        readable: "Self-documenting — clearer than positional args",
        verbose: "Verbose",
        unclear: "Unclear",
      },
      "readable",
      "Named options document intent — NewServer(addr, WithTimeout(5s)) vs NewServer(addr, 5, true, cert).",
    ),
    reviewQuestion(
      "rq-whennot",
      "func-options",
      "Don't use functional options when…",
      {
        simple: "1-2 options — simple params are clearer",
        always: "Always use them",
        never: "Never use them",
      },
      "simple",
      "Options add indirection — for 1-2 settings, simple params or config struct is clearer.",
    ),
  ],

  summary: [
    "Functional options: variadic func(*Server) configuring structs.",
    "type Option func(*Server) — each option modifies one field.",
    "Defaults set first, options override — zero-config works.",
    "Solves constructor explosion — one variadic constructor vs 2^N variants.",
    "Adding options doesn't break API — opt-in, existing callers unaffected.",
    "Readable call sites — WithTimeout(5s) self-documents.",
    "Use for 3+ optional settings or evolving APIs; simple params for 1-2.",
    "Constructor can validate after options — return error if invalid.",
  ],

  sources: [
    { label: "Dave Cheney — Functional options for friendly APIs", url: "https://dave.cheney.net/2014/10/17/functional-options-for-friendly-apis" },
    { label: "go.dev — Effective Go", url: "https://go.dev/doc/effective_go" },
    { label: "Rob Pike — Functional options", url: "https://commandcenter.blogspot.com/2014/01/self-referential-functions-and-design.html" },
    { label: "pkg.go.dev — Server example", url: "https://pkg.go.dev/net/http" },
  ],
};
