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
  topicId: "go-slog",
  title: "Structured logging with log/slog",
  mystery:
    "Your logs are 'user logged in' — useful until you need to find all logins for user_123 in the last hour across 50 services. Grep can't filter by field. Structured logging turns each log into queryable data. How does slog make it easy?",
  minutes: 10,
  lang: "go",
  requires: ["go-stdlib-design"],

  shortAnswer:
    "log/slog (Go 1.21+) provides structured logging — key-value attributes instead of printf strings. Levels (Debug/Info/Warn/Error), JSON or text handlers, groups, and With() for contextual attributes. Queryable in log aggregation.",

  ideas: [
    { id: "structured", text: "Structured logging — key-value attributes vs printf strings, queryable by field" },
    { id: "levels", text: "Levels: Debug, Info, Warn, Error — filterable via HandlerOptions.Level" },
    { id: "handlers", text: "Handlers: JSONHandler (production), TextHandler (dev) — output format" },
    { id: "attrs", text: "Attributes are key-value pairs — slog.String, slog.Int, slog.Any, or key-value args" },
    { id: "with", text: "Logger.With() adds persistent attributes — request-scoped context (trace IDs)" },
    { id: "groups", text: "Groups nest attributes — slog.Group for hierarchical structure" },
  ],

  misconceptions: [
    {
      id: "printf-logs",
      belief: "Printf-style logs are fine",
      correction: "Unstructured strings can't be filtered/aggregated — 'user 123 logged in' vs {user_id: 123, event: login} — only structured is queryable.",
    },
    {
      id: "default-json",
      belief: "slog defaults to JSON output",
      correction: "Default is TextHandler (human-readable) — set JSONHandler for production/log aggregation.",
    },
    {
      id: "with-cheap",
      belief: "Logger.With() creates a new logger each call",
      correction: "With() returns a new Logger sharing the handler — cheap, chain them for contextual attrs.",
    },
    {
      id: "no-levels",
      belief: "slog has no log levels",
      correction: "slog has Debug/Info/Warn/Error — set minimum level via HandlerOptions.Level to filter.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "Structured logging basics",
      simpler:
        "Structured logging is labeling each log entry with sticky notes — 'user_id: 123, action: login' instead of a sentence. Your log aggregator can then search by label.",
      blocks: [
        text(
          "slog-1",
          `**log/slog** (Go 1.21+): structured logging with key-value attributes.

\`\`\`go
import "log/slog"

slog.Info("request handled",
    "method", r.Method,
    "path", r.URL.Path,
    "duration_ms", elapsed.Milliseconds(),
    "status", status,
)
\`\`\`

Output (text): \`time=... level=INFO msg="request handled" method=GET path=/users duration_ms=42 status=200\`

Output (JSON): \`{"time":"...","level":"INFO","msg":"request handled","method":"GET",...}\`

**Levels**: Debug, Info, Warn, Error — filter via HandlerOptions.Level.

**JSON for production**: \`slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))\`

**Attributes**: key-value pairs — queryable in ELK/Loki/Datadog. This is the whole point — 'find all errors for user_123' becomes a field query, not grep.`,
        ),
        code(
          "slog-code",
          "go",
          `package main

import (
    "log/slog"
    "os"
)

func main() {
    // JSON handler for production
    logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
        Level: slog.LevelInfo, // min level
    }))
    slog.SetDefault(logger)

    slog.Info("user logged in", "user_id", "123", "ip", "1.2.3.4")
    slog.Error("db failed", "error", err, "query", query)
    slog.Debug("cache miss", "key", key) // filtered if Level=Info
}`,
          "Structured attrs — queryable by field in log aggregation",
        ),
        question(
          "structured-q",
          "structured",
          "Structured logging's advantage over printf strings…",
          {
            query: "Key-value attributes — filter/search by field in log aggregation",
            fast: "It's faster",
            pretty: "Prettier output",
          },
          "query",
          "Attributes are queryable — 'user_id=123 AND level=ERROR' is a field query, not text parsing. That's the entire point.",
        ),
        question(
          "json-q",
          "handlers",
          "For production log aggregation, you should use…",
          {
            json: "JSONHandler — structured output your aggregator parses",
            text: "TextHandler — human readable",
            both: "Both equally",
          },
          "json",
          "JSONHandler outputs parseable JSON — log aggregators (ELK, Loki, Datadog) ingest it natively. TextHandler for local dev.",
        ),
      ],
    },
    {
      id: "advanced",
      title: "Levels, With(), and groups",
      simpler:
        "Log levels are volume knobs — Debug for development, Info for production. Logger.With() adds sticky context (request ID) to every log. Groups organize nested data.",
      blocks: [
        text(
          "adv-1",
          `**Levels**: Debug < Info < Warn < Error. Set minimum via HandlerOptions:

\`\`\`go
slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
    Level: slog.LevelWarn, // only Warn+Error
})
\`\`\`

**Logger.With()** — persistent attributes:

\`\`\`go
reqLogger := slog.With("request_id", reqID, "user_id", userID)
reqLogger.Info("handling request")   // includes request_id, user_id
reqLogger.Error("db failed")          // same context
\`\`\`

Chain With() for nested context — every log from that logger carries the attrs.

**Groups** — nested structure:

\`\`\`go
slog.Info("request", slog.Group("http",
    slog.String("method", r.Method),
    slog.Int("status", 200),
))
// {"http":{"method":"GET","status":200}}
\`\`\`

**slog.Any()**: for arbitrary values — use typed attrs (String, Int, Bool, Duration, Time) when possible for correct formatting.`,
        ),
        code(
          "adv-code",
          "go",
          `package main

import (
    "log/slog"
    "net/http"
    "time"
)

func handler(w http.ResponseWriter, r *http.Request) {
    start := time.Now()
    logger := slog.With(
        "request_id", r.Header.Get("X-Request-ID"),
        "method", r.Method,
        "path", r.URL.Path,
    )

    // ... handle request ...

    logger.Info("request completed",
        "duration_ms", time.Since(start).Milliseconds(),
        "status", 200,
    )
}`,
          "With() adds request-scoped context — every log carries request_id",
        ),
        question(
          "with-q",
          "with",
          "Logger.With(\"request_id\", id) does what?",
          {
            persist: "Adds persistent attribute — every subsequent log includes it",
            once: "Logs once",
            filter: "Filters logs",
          },
          "persist",
          "With() returns new logger with attrs baked in — chain for request context (trace IDs, user IDs) on every log.",
        ),
        question(
          "level-q",
          "levels",
          "HandlerOptions.Level = slog.LevelWarn means…",
          {
            filter: "Only Warn and Error logged — Debug/Info suppressed",
            all: "All levels",
            error: "Only Error",
          },
          "filter",
          "Level sets minimum — Warn+Error pass, Debug/Info filtered. Use Info in prod, Debug in dev.",
        ),
        realCase(
          "log-debugging",
          "The incident that took 3 hours to trace",
          "A production bug required correlating logs across 5 services — printf logs made it impossible.",
          "3 hours of grep across unstructured logs; couldn't isolate the failing request.",
          "Logs were 'user did thing' — no request IDs, no structured fields to correlate.",
          "Switched to slog with request_id in With() — every log carries trace context, correlation is instant.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Production logging — JSON handler for aggregation",
      "Request-scoped context — With() for trace IDs, user IDs",
      "Level filtering — Debug in dev, Info/Warn in prod",
      "Structured attributes — queryable fields vs text parsing",
    ],
    avoid: [
      "Printf-style logs in production — unqueryable",
      "Logging sensitive data — passwords, tokens, PII",
      "TextHandler in production — use JSONHandler",
      "slog.Any() when typed attrs exist — correct formatting",
    ],
  },

  explain: {
    prompt: "Explain structured logging and why it matters for production.",
    modelAnswer:
      "Structured logging emits key-value attributes instead of printf strings — {user_id: 123, action: login} vs 'user 123 logged in'. Log aggregators can filter, search, and alert on fields. slog makes it easy: JSONHandler for production, TextHandler for dev, With() for request-scoped context, levels for filtering. It's the difference between grep and SQL queries on your logs.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-structured",
      "structured",
      "Structured logging provides…",
      {
        fields: "Key-value attributes — queryable by field in aggregation",
        pretty: "Prettier logs",
        fast: "Faster logging",
      },
      "fields",
      "Attributes are queryable — filter by user_id, level, etc. — vs parsing text strings.",
    ),
    reviewQuestion(
      "rq-json",
      "handlers",
      "For production, use…",
      {
        json: "JSONHandler — parseable output for log aggregation",
        text: "TextHandler",
        both: "Either",
      },
      "json",
      "JSONHandler outputs structured JSON — ELK/Loki/Datadog ingest it natively.",
    ),
    reviewQuestion(
      "rq-with",
      "with",
      "Logger.With() adds…",
      {
        persist: "Persistent attributes — every subsequent log includes them",
        once: "One-time log",
        filter: "Filter",
      },
      "persist",
      "With() returns new logger with baked-in attrs — request_id, user_id on every log.",
    ),
    reviewQuestion(
      "rq-levels",
      "levels",
      "slog levels are…",
      {
        debug: "Debug < Info < Warn < Error — filterable minimum",
        none: "No levels",
        two: "Only Info/Error",
      },
      "debug",
      "Four levels — HandlerOptions.Level sets minimum, filtering out lower levels.",
    ),
    reviewQuestion(
      "rq-groups",
      "groups",
      "slog.Group creates…",
      {
        nested: "Nested attribute structure — hierarchical JSON",
        flat: "Flat attributes",
        array: "Array",
      },
      "nested",
      "Group nests attributes — {\"http\":{\"method\":\"GET\"}} vs flat keys.",
    ),
    reviewQuestion(
      "rq-attrs",
      "attrs",
      "slog attributes should use…",
      {
        typed: "Typed attrs (String, Int, Bool) — correct formatting, or key-value pairs",
        any: "slog.Any() always",
        string: "Only strings",
      },
      "typed",
      "Typed attrs format correctly — slog.String, slog.Int, slog.Duration. slog.Any for arbitrary values.",
    ),
  ],

  summary: [
    "log/slog (Go 1.21+): structured logging — key-value attributes vs printf.",
    "JSONHandler for production, TextHandler for dev.",
    "Attributes are queryable — filter by field in log aggregation.",
    "Levels: Debug/Info/Warn/Error — HandlerOptions.Level filters minimum.",
    "Logger.With() adds persistent attrs — request_id, user_id context.",
    "Groups nest attributes — hierarchical structure.",
    "Use typed attrs (String, Int, Bool) — correct formatting.",
    "Never log sensitive data — passwords, tokens, PII.",
  ],

  sources: [
    { label: "go.dev — log/slog package", url: "https://pkg.go.dev/log/slog" },
    { label: "go.dev — Structured logging tutorial", url: "https://go.dev/blog/slog" },
    { label: "go.dev — Go 1.21 release notes (slog)", url: "https://go.dev/doc/go1.21#log/slog" },
    { label: "pkg.go.dev — slog.Handler", url: "https://pkg.go.dev/log/slog#Handler" },
  ],
};
