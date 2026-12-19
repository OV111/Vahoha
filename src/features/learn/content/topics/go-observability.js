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
  topicId: "go-observability",
  title: "Observability: OpenTelemetry and Prometheus",
  mystery:
    "Your service is 'up' but slow — logs show requests completing, but users complain about latency. You can't see WHERE time goes: is it the DB, the API call, or your code? Distributed tracing answers that. How do you see inside a running system?",
  minutes: 15,
  lang: "go",
  requires: ["go-slog", "go-net-http", "go-performance"],

  shortAnswer:
    "OpenTelemetry provides distributed traces, metrics, and logs — vendor-neutral observability showing request flow across services. Prometheus collects metrics via /metrics endpoint — counters, gauges, histograms for dashboards and alerting. slog correlates via trace IDs.",

  ideas: [
    { id: "otel", text: "OpenTelemetry: traces (request flow), metrics (aggregates), logs — vendor-neutral" },
    { id: "traces", text: "Distributed traces show request journey across services — find slow DB/API calls" },
    { id: "prometheus", text: "Prometheus metrics: counters, gauges, histograms at /metrics — dashboards + alerts" },
    { id: "correlation", text: "slog + trace IDs correlate logs with traces — one request's full journey" },
    { id: "otel-setup", text: "OTel SDK: tracer provider → OTLP exporter → Jaeger/Tempo/Datadog" },
    { id: "prom-middleware", text: "Prometheus middleware records latency/status — http_requests_total, duration histogram" },
  ],

  misconceptions: [
    {
      id: "logs-enough",
      belief: "Logs are enough for observability",
      correction: "Logs show events but not request FLOW — traces show cross-service latency, metrics show trends. You need all three.",
    },
    {
      id: "otel-complex",
      belief: "OpenTelemetry is too complex for simple apps",
      correction: "OTel auto-instrumentation covers HTTP/gRPC/DB — minimal code for basic tracing. Start simple, add detail later.",
    },
    {
      id: "prom-only",
      belief: "Prometheus alone gives full observability",
      correction: "Prometheus gives metrics (aggregates) but not request-level detail — need traces for 'why is THIS request slow'.",
    },
    {
      id: "vendor-lock",
      belief: "OTel locks you into one vendor",
      correction: "OTel is vendor-neutral — export to Jaeger, Tempo, Datadog, Honeycomb via OTLP. Switch backends freely.",
    },
  ],

  sections: [
    {
      id: "otel",
      title: "OpenTelemetry: traces, metrics, logs",
      simpler:
        "OpenTelemetry is a universal translator for observability — it turns your app's activity into traces (request journeys), metrics (trends), and logs (events) that any backend can read.",
      blocks: [
        text(
          "otel-1",
          `**OpenTelemetry** unifies three signals:

- **Traces** — distributed request flow: which services, which spans, where time went
- **Metrics** — aggregated data: request rates, latencies, error rates
- **Logs** — discrete events: errors, warnings, debug info

**Setup**:

\`\`\`go
import (
    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp"
    "go.opentelemetry.io/otel/sdk/trace"
)

// Tracer provider → OTLP exporter → backend (Jaeger/Tempo/Datadog)
\`\`\`

**Spans**: each operation (HTTP request, DB query) is a span — parent/child relationships show call tree. Slow DB call = long span.

**Auto-instrumentation**: HTTP/gRPC/DB libraries instrument automatically — minimal code.

**Vendor-neutral**: OTLP export to any backend — switch Jaeger→Tempo→Datadog without code changes.

**slog correlation**: add trace_id to logs — correlate log entries with trace spans.`,
        ),
        code(
          "otel-code",
          "go",
          `package main

import (
    "context"
    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/attribute"
    "go.opentelemetry.io/otel/trace"
)

func handleRequest(ctx context.Context) {
    tracer := otel.Tracer("myservice")

    // Create span for this operation
    ctx, span := tracer.Start(ctx, "handleRequest")
    defer span.End()

    // Add attributes
    span.SetAttributes(
        attribute.String("user.id", userID),
        attribute.Int("items.count", len(items)),
    )

    // Child span for DB call
    dbCtx, dbSpan := tracer.Start(ctx, "db.query")
    result := db.Query(dbCtx, query)
    dbSpan.End()

    // Errors mark span
    if err != nil {
        span.RecordError(err)
        span.SetStatus(trace.StatusError, err.Error())
    }
}`,
          "Spans track request flow — parent/child shows where time goes",
        ),
        question(
          "otel-q",
          "otel",
          "OpenTelemetry provides…",
          {
            unified: "Traces + metrics + logs unified — vendor-neutral observability",
            logs: "Logging only",
            metrics: "Metrics only",
          },
          "unified",
          "OTel unifies traces (request flow), metrics (aggregates), logs (events) — vendor-neutral via OTLP.",
        ),
        question(
          "trace-q",
          "traces",
          "Distributed traces show…",
          {
            journey: "Request journey across services — which spans, where time went",
            logs: "Log entries",
            metrics: "Aggregated data",
          },
          "journey",
          "Traces show request flow — parent/child spans reveal which service/operation is slow. 'Why is THIS request slow?' answered.",
        ),
      ],
    },
    {
      id: "prometheus",
      title: "Prometheus metrics and correlation",
      simpler:
        "Prometheus is a metrics collector — your app exposes numbers at /metrics (request counts, latencies, errors), Prometheus scrapes them into time-series for dashboards and alerts.",
      blocks: [
        text(
          "prom-1",
          `**Prometheus** collects metrics via pull model — your app exposes /metrics:

\`\`\`go
import "github.com/prometheus/client_golang/prometheus"
import "github.com/prometheus/client_golang/prometheus/promhttp"

var requestDuration = prometheus.NewHistogramVec(
    prometheus.HistogramOpts{
        Name:    "http_request_duration_seconds",
        Buckets: prometheus.DefBuckets,
    },
    []string{"handler", "method"},
)

func init() {
    prometheus.MustRegister(requestDuration)
}

// Expose at /metrics
http.Handle("/metrics", promhttp.Handler())
\`\`\`

**Metric types**:
- **Counter** — monotonically increasing (requests_total)
- **Gauge** — current value (goroutines, memory)
- **Histogram** — distribution (latency buckets)
- **Summary** — quantiles (p50, p99)

**Correlation**: add trace_id to slog logs — one request's journey across logs, traces, metrics.`,
        ),
        code(
          "prom-code",
          "go",
          `package main

import (
    "github.com/prometheus/client_golang/prometheus"
    "github.com/prometheus/client_golang/prometheus/promauto"
    "github.com/prometheus/client_golang/prometheus/promhttp"
    "net/http"
    "time"
)

var (
    requestDuration = promauto.NewHistogramVec(
        prometheus.HistogramOpts{
            Name:    "http_request_duration_seconds",
            Help:    "Request duration",
            Buckets: []float64{0.1, 0.5, 1, 2.5, 5, 10},
        },
        []string{"handler", "method"},
    )
    requestTotal = promauto.NewCounterVec(
        prometheus.CounterOpts{Name: "http_requests_total"},
        []string{"handler", "method", "status"},
    )
)

func metricsMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        next.ServeHTTP(w, r)
        duration := time.Since(start).Seconds()
        requestDuration.WithLabelValues(r.URL.Path, r.Method).Observe(duration)
        requestTotal.WithLabelValues(r.URL.Path, r.Method, "200").Inc()
    })
}`,
          "Prometheus histograms track latency distributions per endpoint",
        ),
        question(
          "prom-q",
          "prometheus",
          "Prometheus uses what model?",
          {
            pull: "Pull — app exposes /metrics, Prometheus scrapes periodically",
            push: "Push — app sends metrics",
            stream: "Streaming",
          },
          "pull",
          "Prometheus pulls — app exposes /metrics endpoint, Prometheus scrapes at intervals. Simpler than push for most cases.",
        ),
        question(
          "hist-q",
          "prometheus",
          "Histogram metrics are best for…",
          {
            distribution: "Latency distributions — p50, p95, p99 percentiles",
            count: "Request counts",
            current: "Current values",
          },
          "distribution",
          "Histograms track distributions — latency percentiles (p50/p95/p99) for SLA monitoring and alerting.",
        ),
        realCase(
          "blind-spots",
          "The service that was 'up' but unusable",
          "A service showed 99.9% uptime in monitoring — but users experienced 10s latencies.",
          "No visibility into WHERE time went — couldn't tell DB vs API vs code.",
          "Only had uptime metrics — no latency distribution, no traces.",
          "Added Prometheus histograms (p99 latency) + OpenTelemetry traces — found DB query was 8s of the 10s.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Production services — traces for request flow, metrics for trends",
      "Latency debugging — traces show which span is slow",
      "SLA monitoring — Prometheus histograms for p99 alerting",
      "Multi-service systems — distributed traces across services",
      "Log correlation — trace_id in slog links logs to traces",
    ],
    avoid: [
      "Logs alone — can't show request flow or trends",
      "Metrics alone — no request-level detail",
      "OTel without backend — need Jaeger/Tempo/Datadog to visualize",
      "High-cardinality labels — user_id as label explodes metrics",
    ],
  },

  explain: {
    prompt: "Explain the three pillars of observability and how they work together.",
    modelAnswer:
      "Traces show request flow — distributed spans reveal which service/operation is slow. Metrics show trends — aggregated counters/histograms for dashboards and alerts. Logs show events — discrete errors and debug info. Together they answer: 'is it down?' (metrics), 'why is THIS request slow?' (traces), 'what exactly happened?' (logs). Correlate via trace_id in logs.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-otel",
      "otel",
      "OpenTelemetry provides…",
      {
        unified: "Traces + metrics + logs — vendor-neutral via OTLP",
        logs: "Logging only",
        metrics: "Metrics only",
      },
      "unified",
      "OTel unifies all three signals — vendor-neutral, export to any backend.",
    ),
    reviewQuestion(
      "rq-traces",
      "traces",
      "Distributed traces show…",
      {
        journey: "Request journey across services — which spans, where time went",
        logs: "Log entries",
        metrics: "Aggregates",
      },
      "journey",
      "Traces show request flow — parent/child spans reveal slow operations across services.",
    ),
    reviewQuestion(
      "rq-prom",
      "prometheus",
      "Prometheus uses…",
      {
        pull: "Pull model — app exposes /metrics, Prometheus scrapes",
        push: "Push model",
        stream: "Streaming",
      },
      "pull",
      "Prometheus pulls metrics — app exposes /metrics endpoint, scraped at intervals.",
    ),
    reviewQuestion(
      "rq-histogram",
      "prometheus",
      "Histograms are best for…",
      {
        distribution: "Latency distributions — p50/p95/p99 percentiles",
        count: "Counts",
        current: "Current values",
      },
      "distribution",
      "Histograms track distributions — latency percentiles for SLA monitoring.",
    ),
    reviewQuestion(
      "rq-correlation",
      "correlation",
      "Trace ID correlation means…",
      {
        link: "slog logs include trace_id — link log entries to trace spans",
        separate: "Separate systems",
        manual: "Manual correlation",
      },
      "link",
      "trace_id in logs connects log entries to trace spans — one request's full journey.",
    ),
    reviewQuestion(
      "rq-vendor",
      "otel",
      "OpenTelemetry is vendor-neutral because…",
      {
        otlp: "OTLP export to any backend — Jaeger, Tempo, Datadog",
        locked: "Locks to one vendor",
        open: "Open source only",
      },
      "otlp",
      "OTLP protocol exports to any backend — switch observability vendors without code changes.",
    ),
  ],

  summary: [
    "OpenTelemetry: traces (request flow), metrics (aggregates), logs — vendor-neutral.",
    "Traces show WHERE time goes — parent/child spans across services.",
    "Prometheus: pull model, /metrics endpoint — counters, gauges, histograms.",
    "Histograms track latency distributions — p50/p95/p99 for SLA.",
    "slog + trace_id correlates logs with traces — full request journey.",
    "OTel auto-instruments HTTP/gRPC/DB — minimal code for basic tracing.",
    "Three pillars: metrics (is it down?), traces (why slow?), logs (what happened?).",
    "Avoid high-cardinality labels — user_id explodes metrics.",
  ],

  sources: [
    { label: "opentelemetry.io — Go instrumentation", url: "https://opentelemetry.io/docs/languages/go/" },
    { label: "prometheus.io — Go client", url: "https://prometheus.io/docs/guides/go-application/" },
    { label: "pkg.go.dev — prometheus/client_golang", url: "https://pkg.go.dev/github.com/prometheus/client_golang/prometheus" },
    { label: "go.dev — Observability", url: "https://go.dev/doc/observability" },
  ],
};
