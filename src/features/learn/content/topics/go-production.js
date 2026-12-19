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
  topicId: "go-production",
  title: "Production Go: build, profiling, deploy, observability",
  mystery:
    "Your Go service runs fine on your laptop but the Docker image is 900MB and crashes on the Alpine container with 'no such file'. One env var and a multi-stage build fix it. Meanwhile pprof shows your 'fast' endpoint allocating 2GB/hour. How do you ship Go to production without surprises?",
  minutes: 30,
  lang: "go",
  requires: ["go-testing", "go-stdlib", "go-modules"],

  shortAnswer:
    "Production Go: build with flags (-ldflags, CGO_ENABLED=0 for static binaries), multi-stage Docker builds for minimal images, cross-compilation via GOOS/GOARCH, pprof for CPU/memory profiling, go tool trace for execution analysis, OpenTelemetry/Prometheus for observability, and golangci-lint/govulncheck for quality and security.",

  ideas: [
    { id: "build-flags", text: "go build -ldflags strips symbols; CGO_ENABLED=0 makes static binaries that run anywhere" },
    { id: "cross-compile", text: "GOOS/GOARCH cross-compile — build Linux binaries on Mac/Windows without Docker" },
    { id: "profiling", text: "pprof profiles CPU/memory/heap/goroutines; go tool trace shows execution timeline" },
    { id: "docker", text: "Multi-stage Docker builds — compile in builder stage, copy binary to minimal runtime image" },
    { id: "observability", text: "OpenTelemetry for traces/metrics; Prometheus for metrics; structured logs correlate them" },
    { id: "quality", text: "golangci-lint + staticcheck for linting; govulncheck scans for known vulnerabilities" },
  ],

  misconceptions: [
    {
      id: "default-build",
      belief: "go build produces a production-ready binary",
      correction: "Default build includes symbols and may need CGO — use -ldflags '-s -w' to strip, CGO_ENABLED=0 for static.",
    },
    {
      id: "pprof-everywhere",
      belief: "pprof should run in production constantly",
      correction: "pprof adds overhead — enable on demand via endpoint or debug flags, not always-on. Sample strategically.",
    },
    {
      id: "docker-fat",
      belief: "Docker images should contain the full Go toolchain",
      correction: "Multi-stage builds compile in a builder stage and copy only the binary to a minimal image — 900MB becomes 20MB.",
    },
    {
      id: "lint-optional",
      belief: "Linting is optional for Go — it compiles so it's fine",
      correction: "golangci-lint catches bugs the compiler misses — unused vars, error handling, security issues. CI should run it.",
    },
  ],

  sections: [
    {
      id: "build",
      title: "Building for production",
      simpler:
        "go build is like packing a suitcase — you want the essentials only. -ldflags strips the 'debug labels', CGO_ENABLED=0 makes it work everywhere, and multi-stage Docker builds pack only the binary.",
      blocks: [
        text(
          "build-1",
          `**Build flags**:

\`\`\`bash
# Strip symbols and debug info — smaller binary
go build -ldflags="-s -w" -o myapp

# Static binary — no CGO, runs on any Linux
go build -ldflags="-s -w" -trimpath
CGO_ENABLED=0 go build -o myapp
\`\`\`

- \`-ldflags="-s -w"\` — strip symbol table and DWARF debug info
- \`-trimpath\` — remove filesystem paths for reproducible builds
- \`CGO_ENABLED=0\` — pure Go, no C dependencies — static binary

**Cross-compilation**: Go compiles to any platform without Docker:

\`\`\`bash
GOOS=linux GOARCH=amd64 go build -o myapp-linux
GOOS=linux GOARCH=arm64 go build -o myapp-arm64  # Raspberry Pi, Graviton
GOOS=windows GOARCH=amd64 go build -o myapp.exe
\`\`\`

CGO_ENABLED=0 required for cross-compilation — no C toolchain needed.\n\n**Escape analysis**: \`go build -gcflags='-m'\` shows which variables escape to heap — helps optimize allocations. Most escapes are necessary; look for surprising ones.`,
        ),
        code(
          "build-code",
          "dockerfile",
          `# Multi-stage Docker build
FROM golang:1.22 AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o myapp .

FROM gcr.io/distroless/static-debian12
COPY --from=builder /app/myapp /myapp
ENTRYPOINT ["/myapp"]
# Final image: ~20MB vs ~900MB with toolchain`,
          "Multi-stage: compile in builder, copy only binary to distroless",
        ),
        question(
          "build-q",
          "build-flags",
          "Why use CGO_ENABLED=0 for production builds?",
          {
            static: "Pure Go binary — no C library dependencies, runs on any Linux including Alpine/distroless",
            speed: "It's faster",
            size: "Smaller code",
          },
          "static",
          "CGO_ENABLED=0 produces a static binary with no libc dependency — runs on Alpine, distroless, scratch containers where glibc isn't available.",
        ),
        question(
          "cross-q",
          "cross-compile",
          "How do you build a Linux ARM64 binary on your Mac?",
          {
            goos: "GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build — no Docker needed",
            docker: "Must use Docker",
            vm: "Need a Linux VM",
          },
          "goos",
          "Go cross-compiles natively — GOOS/GOARCH env vars target any platform. CGO_ENABLED=0 avoids needing a C toolchain for the target.",
        ),
      ],
    },
    {
      id: "profiling",
      title: "Profiling: pprof and execution tracing",
      simpler:
        "pprof is a fitness tracker for your Go program — it shows where CPU time and memory actually go. go tool trace is a heart monitor showing the exact timeline of every goroutine.",
      blocks: [
        text(
          "prof-1",
          `**pprof** profiles CPU, memory, heap, goroutines, block/mutex contention:

\`\`\`go
import _ "net/http/pprof" // registers /debug/pprof/ on DefaultServeMux

// Or in tests:
go test -cpuprofile=cpu.out -memprofile=mem.out
\`\`\`

Profiles:
- \`/debug/pprof/cpu?seconds=30\` — CPU usage over 30s
- \`/debug/pprof/heap\` — current heap
- \`/debug/pprof/goroutine?debug=2\` — all goroutine stacks
- \`/debug/pprof/block\`, \`/debug/pprof/mutex\` — contention

Analyze: \`go tool pprof http://localhost:8080/debug/pprof/heap\` — interactive: \`top\`, \`list Func\`, \`web\`.

**Escape analysis**: \`go build -gcflags='-m -m'\` shows why variables escape to heap — look for \`moved to heap: X\` you didn't expect.

**go tool trace**: execution timeline — goroutine scheduling, GC pauses, syscalls:

\`\`\`bash
go test -trace=trace.out ./...
go tool trace trace.out  # visual timeline
\`\`\`

Shows exactly when goroutines ran, blocked, or were preempted — for concurrency debugging.`,
        ),
        code(
          "prof-code",
          "go",
          `package main

import (
    "net/http"
    _ "net/http/pprof" // side-effect: registers pprof handlers
    "time"
)

func main() {
    go func() {
        // pprof available at :6060/debug/pprof/
        http.ListenAndServe("localhost:6060", nil)
    }()
    // ... your app
    time.Sleep(time.Hour)
}

// In tests:
// go test -cpuprofile cpu.out .
// go tool pprof cpu.out
// > top10
// > list MyHotFunction`,
          "pprof endpoint gives live profiles; -cpuprofile for tests",
        ),
        question(
          "pprof-q",
          "profiling",
          "What does pprof's heap profile show?",
          {
            alloc: "Current heap allocations — what's using memory right now, with allocation sites",
            cpu: "CPU usage",
            goroutines: "Goroutine count",
          },
          "alloc",
          "Heap profile shows live allocations by call site — find what's consuming memory. CPU profile shows where time goes; goroutine profile shows all stacks.",
        ),
        question(
          "trace-q",
          "profiling",
          "go tool trace shows…",
          {
            timeline: "Execution timeline — when goroutines ran, blocked, GC pauses, syscalls",
            cpu: "CPU usage only",
            memory: "Memory usage",
          },
          "timeline",
          "Trace captures the full execution timeline — goroutine scheduling, blocking, GC. Visual tool shows exactly what happened when — for concurrency debugging.",
        ),
        question(
          "escape-q",
          "profiling",
          "Escape analysis tells you…",
          {
            heap: "Which variables escape to heap allocation vs stay on stack — optimization opportunities",
            speed: "How fast code runs",
            memory: "Total memory usage",
          },
          "heap",
          "-gcflags='-m' shows escape decisions — variables that escape to heap allocate. Look for unexpected escapes in hot paths.",
        ),
      ],
    },
    {
      id: "observability",
      title: "Observability: OpenTelemetry, Prometheus, linting",
      simpler:
        "Observability is your app's dashboard — traces show request journeys, metrics show trends, logs tell the story. golangci-lint and govulncheck are the security guards.",
      blocks: [
        text(
          "obs-1",
          `**OpenTelemetry**: traces, metrics, logs — vendor-neutral observability:

\`\`\`go
import (
    "go.opentelemetry.io/otel"
    "go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp"
)

// Set up tracer provider → OTLP exporter → Jaeger/Tempo/Datadog
\`\`\`

Spans track request flow across services — find slow DB calls, downstream latency.

**Prometheus**: metrics via \`prometheus/client_golang\` — counters, gauges, histograms exposed at \`/metrics\`:

\`\`\`go
var requests = prometheus.NewCounterVec(
    prometheus.CounterOpts{Name: "http_requests_total"},
    []string{"method", "path", "status"},
)
\`\`\`

**Structured logging** (slog) correlates with traces via trace IDs — one request's journey across logs, metrics, traces.

**golangci-lint**: aggregates 50+ linters — errcheck, govet, staticcheck, gosec:

\`\`\`bash
golangci-lint run ./...
# or go run github.com/golangci/golangci-lint/cmd/golangci-lint@latest run
\`\`\`

**staticcheck**: standalone static analysis — catches bugs compiler misses.

**govulncheck**: scans for known vulnerabilities in dependencies:

\`\`\`bash
govulncheck ./...
# reports CVEs affecting your dependency versions
\`\`\``,
        ),
        code(
          "obs-code",
          "go",
          `package main

import (
    "github.com/prometheus/client_golang/prometheus"
    "github.com/prometheus/client_golang/prometheus/promhttp"
)

var requestDuration = prometheus.NewHistogramVec(
    prometheus.HistogramOpts{
        Name:    "http_request_duration_seconds",
        Buckets: prometheus.DefBuckets,
    },
    []string{"handler"},
)

func init() {
    prometheus.MustRegister(requestDuration)
}

// middleware records duration
func metricsMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        next.ServeHTTP(w, r)
        requestDuration.WithLabelValues(r.URL.Path).
            Observe(time.Since(start).Seconds())
    })
}`,
          "Prometheus histograms track latency distributions per endpoint",
        ),
        question(
          "otel-q",
          "observability",
          "What does OpenTelemetry provide that logging alone doesn't?",
          {
            traces: "Distributed traces — request journey across services, plus metrics and logs unified",
            faster: "Faster logging",
            simpler: "Simpler setup",
          },
          "traces",
          "OpenTelemetry unifies traces (request flow), metrics (aggregated data), and logs (events) — vendor-neutral, shows cross-service latency and dependencies.",
        ),
        question(
          "lint-q",
          "quality",
          "govulncheck does what?",
          {
            cve: "Scans dependencies for known vulnerabilities (CVEs) — reports which affect your versions",
            lint: "Lints your code",
            test: "Runs tests",
          },
          "cve",
          "govulncheck checks your dependency tree against the Go vulnerability database — tells you which CVEs actually affect your code paths.",
        ),
        realCase(
          "docker-size",
          "The 900MB container that wouldn't start",
          "A Go service's Docker image was 900MB — included the full Go toolchain and compiled with CGO.",
          "Container startup took 30s; the image exceeded registry limits and deployment failed.",
          "Single-stage Dockerfile copied the entire build environment including Go toolchain.",
          "Multi-stage build: compile with CGO_ENABLED=0 in builder, copy binary to distroless — image dropped to 20MB, startup to <1s.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every production build — -ldflags, CGO_ENABLED=0, -trimpath",
      "Cross-compilation — GOOS/GOARCH without Docker",
      "Multi-stage Docker — minimal images, distroless base",
      "pprof for CPU/memory issues — enable on demand",
    ],
    avoid: [
      "pprof always-on — overhead, enable strategically",
      "Single-stage Docker with toolchain — massive images",
      "Skipping linting — compiler doesn't catch everything",
      "CGO_ENABLED=1 without need — adds libc dependency",
    ],
  },

  explain: {
    prompt: "Explain multi-stage Docker builds for Go and why they matter.",
    modelAnswer:
      "Multi-stage Docker builds compile in a builder stage (with Go toolchain) then copy only the binary to a minimal runtime stage (distroless/alpine). The final image contains just the executable — ~20MB vs ~900MB. This means faster pulls, smaller attack surface, faster startups, and no toolchain in production. Combined with CGO_ENABLED=0, the binary is fully static.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-build",
      "build-flags",
      "CGO_ENABLED=0 produces…",
      {
        static: "Static binary — no libc dependency, runs anywhere",
        fast: "Faster binary",
        small: "Smaller source",
      },
      "static",
      "CGO_ENABLED=0 = pure Go, no C libraries — static binary works on Alpine, distroless, scratch containers.",
    ),
    reviewQuestion(
      "rq-cross",
      "cross-compile",
      "Cross-compilation uses…",
      {
        goosarch: "GOOS/GOARCH env vars — no Docker or VM needed",
        docker: "Docker containers",
        vm: "Virtual machines",
      },
      "goosarch",
      "GOOS=linux GOARCH=arm64 go build — Go compiles for any platform natively (with CGO_ENABLED=0).",
    ),
    reviewQuestion(
      "rq-pprof",
      "profiling",
      "pprof profiles include…",
      {
        cpuheap: "CPU, heap, goroutine, block, mutex — multiple profile types",
        cpu: "CPU only",
        memory: "Memory only",
      },
      "cpuheap",
      "pprof offers CPU, heap, goroutine stacks, block/mutex contention — /debug/pprof/ exposes them all.",
    ),
    reviewQuestion(
      "rq-docker",
      "docker",
      "Multi-stage Docker builds…",
      {
        minimal: "Compile in builder stage, copy only binary to minimal runtime — ~20MB images",
        faster: "Faster compilation",
        secure: "More secure code",
      },
      "minimal",
      "Builder stage has toolchain; runtime stage gets only the binary — tiny images, small attack surface.",
    ),
    reviewQuestion(
      "rq-otel",
      "observability",
      "OpenTelemetry provides…",
      {
        unified: "Traces + metrics + logs unified — vendor-neutral observability",
        logs: "Logging only",
        metrics: "Metrics only",
      },
      "unified",
      "OTel unifies traces (request flow), metrics (aggregates), logs (events) — works with any backend.",
    ),
    reviewQuestion(
      "rq-vuln",
      "quality",
      "govulncheck scans for…",
      {
        cves: "Known vulnerabilities (CVEs) in your dependencies",
        bugs: "Bugs in your code",
        lint: "Style issues",
      },
      "cves",
      "govulncheck checks deps against Go vulnerability DB — reports CVEs affecting your code paths.",
    ),
  ],

  summary: [
    "go build -ldflags='-s -w' strips symbols; -trimpath for reproducible builds.",
    "CGO_ENABLED=0 = static binary — runs on Alpine/distroless/scratch.",
    "GOOS/GOARCH cross-compiles without Docker — build Linux on Mac.",
    "pprof profiles CPU/heap/goroutines/block/mutex — enable on demand, not always-on.",
    "go tool trace shows execution timeline — goroutine scheduling, GC, blocking.",
    "Multi-stage Docker: compile in builder, copy binary to distroless — ~20MB images.",
    "OpenTelemetry unifies traces/metrics/logs; Prometheus for metrics.",
    "golangci-lint + staticcheck for linting; govulncheck for CVEs — run in CI.",
  ],

  sources: [
    { label: "go.dev — Build constraints and flags", url: "https://pkg.go.dev/cmd/go#hdr-Build_constraints" },
    { label: "go.dev — Profiling Go programs", url: "https://go.dev/doc/diagnosing" },
    { label: "go.dev — pprof package", url: "https://pkg.go.dev/net/http/pprof" },
    { label: "go.dev — Execution tracer", url: "https://go.dev/doc/go1.22#go-tool-trace" },
    { label: "go.dev — Cross-compilation", url: "https://go.dev/doc/install/source#environment" },
    { label: "opentelemetry.io — Go instrumentation", url: "https://opentelemetry.io/docs/languages/go/" },
    { label: "prometheus.io — Go client", url: "https://prometheus.io/docs/guides/go-application/" },
    { label: "golangci-lint.run", url: "https://golangci-lint.run/" },
    { label: "go.dev — govulncheck", url: "https://pkg.go.dev/golang.org/x/vuln/cmd/govulncheck" },
    { label: "go.dev — distroless containers", url: "https://github.com/GoogleContainerTools/distroless" },
  ],
};
