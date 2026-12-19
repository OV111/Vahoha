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
  topicId: "go-module-proxy",
  title: "Module proxy, private modules, and tool dependencies",
  mystery:
    "Your CI can't reach github.com but go mod download works fine — everything comes from proxy.golang.org, a CDN caching all public Go modules. And 'go get -tool' (Go 1.24) puts linters in go.mod like real dependencies. How does Go's module infrastructure actually work?",
  minutes: 15,
  lang: "go",
  requires: ["go-modules", "go-toolchain"],

  shortAnswer:
    "GOPROXY controls where modules download — proxy.golang.org (CDN) with direct fallback. GOPRIVATE bypasses proxy+sumdb for private repos. GOFLAGS persists flags via go env -w. go get -tool (Go 1.24+) tracks tool dependencies in go.mod for reproducible tool versions.",

  ideas: [
    { id: "goproxy", text: "GOPROXY: module download source — proxy.golang.org default, comma-separated fallback chain" },
    { id: "module-cache", text: "Module cache (GOPATH/pkg/mod) stores downloads — shared across projects" },
    { id: "goprivate", text: "GOPRIVATE bypasses proxy+sumdb for private paths — still needs git auth" },
    { id: "goflags", text: "GOFLAGS sets persistent flags — GOFLAGS=-mod=vendor via go env -w" },
    { id: "tool-deps", text: "go get -tool (Go 1.24+) tracks tools in go.mod — reproducible versions" },
    { id: "sumdb", text: "sum.golang.org checksum database — verifies module integrity transparently" },
  ],

  misconceptions: [
    {
      id: "proxy-required",
      belief: "You must use proxy.golang.org",
      correction: "GOPROXY=direct fetches from VCS — proxy is convenience, not requirement. GOPROXY=off uses cache only.",
    },
    {
      id: "goprivate-auth",
      belief: "GOPRIVATE handles authentication",
      correction: "GOPRIVATE only bypasses proxy/sumdb — you still need SSH keys or .netrc for private repos.",
    },
    {
      id: "tool-in-go-mod",
      belief: "go get -tool pollutes go.mod with tool deps",
      correction: "Go 1.24 tool deps are tracked separately in go.mod — they're reproducible, not runtime deps.",
    },
    {
      id: "goflags-shell",
      belief: "GOFLAGS is a shell environment variable",
      correction: "go env -w GOFLAGS persists in Go's config file — applies to all go commands, not just shell sessions.",
    },
  ],

  sections: [
    {
      id: "proxy",
      title: "GOPROXY and the module cache",
      simpler:
        "GOPROXY is the warehouse that stores all Go modules — proxy.golang.org is a CDN caching everything, so builds work even if GitHub is down. The module cache is your local storage room.",
      blocks: [
        text(
          "proxy-1",
          `**GOPROXY** controls where modules download from — comma-separated fallback chain:

\`\`\`bash
GOPROXY=https://proxy.golang.org,direct  # default: proxy first, direct fallback
GOPROXY=direct                          # skip proxy, fetch from VCS
GOPROXY=off                             # no downloads — cache only
\`\`\`

**proxy.golang.org**: public CDN caching all Go modules — faster, works behind firewalls, available even if origin is down.

**Module cache**: \`$(go env GOPATH)/pkg/mod\` — stores downloaded modules, shared across ALL projects. \`go clean -modcache\` clears it.

**Checksum DB**: sum.golang.org verifies module integrity — go.sum records hashes, sumdb confirms they match upstream.

**GOPROXY=off**: useful for reproducible builds — only cached modules allowed, no network.`,
        ),
        code(
          "proxy-code",
          "bash",
          `# Check current settings
go env GOPROXY GOPATH GOMODCACHE GOFLAGS

# Module cache location
# typically ~/go/pkg/mod on Unix, %USERPROFILE%\\go\\pkg\\mod on Windows

# Download specific version
go mod download github.com/gin-gonic/gin@v1.9.1

# List cached modules
ls $(go env GOMODCACHE)

# Verify integrity
go mod verify`,
          "GOPROXY is fallback chain; module cache is shared storage",
        ),
        question(
          "proxy-q",
          "goproxy",
          "GOPROXY=https://proxy.golang.org,direct means…",
          {
            fallback: "Try proxy first, fall back to direct VCS if unavailable",
            either: "Random choice",
            only: "Only proxy",
          },
          "fallback",
          "Comma-separated = fallback chain — proxy.golang.org first (fast CDN), direct git if proxy fails.",
        ),
        question(
          "cache-q",
          "module-cache",
          "The Go module cache is…",
          {
            shared: "Shared across all projects — one download serves every project",
            perproject: "Per-project",
            temp: "Temporary",
          },
          "shared",
          "GOPATH/pkg/mod is global — downloading a module once serves all projects using that version.",
        ),
      ],
    },
    {
      id: "private",
      title: "Private modules and GOPRIVATE",
      simpler:
        "GOPRIVATE is a 'skip the public warehouse' list — for your company's private repos, Go fetches directly via git instead of the public proxy. You still need SSH keys or credentials.",
      blocks: [
        text(
          "priv-1",
          `**GOPRIVATE**: glob patterns for private module paths — bypasses proxy and checksum DB:

\`\`\`bash
GOPRIVATE=github.com/mycompany/*
go env -w GOPRIVATE=github.com/mycompany/*  # persist
\`\`\`

Sets \`GONOSUMDB\` and \`GONOSUMCHECK\` implicitly — private code shouldn't go through public sum.golang.org.

**Still needs auth**: GOPRIVATE only changes WHERE modules fetch from — you need SSH keys, .netrc, or git credentials for private repos.

**Multiple patterns**: comma-separated — \`github.com/mycompany/*,gitlab.com/internal/*\`

**GOFLAGS**: persistent flags:

\`\`\`bash
GOFLAGS=-mod=vendor        # always use vendor/
GOFLAGS=-race             # always race detector
GOFLAGS=-trimpath         # reproducible builds
\`\`\`

\`go env -w GOFLAGS=-mod=vendor\` persists in Go config — applies to all commands.

**go env -w**: writes to \`$(go env GOENV)\` — persistent env vars across sessions.`,
        ),
        code(
          "priv-code",
          "bash",
          `# Private module patterns (persist)
go env -w GOPRIVATE=github.com/mycompany/*,gitlab.com/internal/*

# These bypass proxy.golang.org and sum.golang.org
# Fetch directly via git — needs SSH key or .netrc

# Persistent flags
go env -w GOFLAGS=-mod=vendor
# every go build/test uses vendor/ automatically

# Check settings
go env GOPRIVATE GOFLAGS GONOSUMDB GONOSUMCHECK`,
          "GOPRIVATE bypasses public infra for private paths; GOFLAGS persists flags",
        ),
        question(
          "goprivate-q",
          "goprivate",
          "GOPRIVATE bypasses…",
          {
            public: "proxy.golang.org and sum.golang.org for matching private paths",
            auth: "Authentication",
            all: "All network",
          },
          "public",
          "GOPRIVATE skips public proxy and checksum DB for private paths — fetches directly via git (still needs credentials).",
        ),
        question(
          "goflags-q",
          "goflags",
          "go env -w GOFLAGS=-mod=vendor does what?",
          {
            persist: "Persists flag in Go config — all go commands use vendor/",
            shell: "Sets shell env var",
            temp: "Temporary",
          },
          "persist",
          "go env -w writes to Go's config file — GOFLAGS applies to every go command, not just current shell.",
        ),
        realCase(
          "private-modules",
          "The private repo that leaked to public proxy",
          "A company tried go get on an internal module — it went to proxy.golang.org and failed (or worse, cached publicly).",
          "Build failed; potential code exposure if proxy cached it.",
          "Private paths weren't in GOPRIVATE — Go tried public proxy/sumdb.",
          "Set GOPRIVATE=github.com/company/* — private modules fetch directly via SSH, bypassing public infrastructure.",
        ),
      ],
    },
    {
      id: "tools",
      title: "Tool dependencies (go get -tool)",
      simpler:
        "go get -tool puts development tools (linters, generators) in go.mod like real dependencies — versioned, reproducible, shared across the team. 'go tool golangci-lint' runs the pinned version.",
      blocks: [
        text(
          "tool-1",
          `**go get -tool** (Go 1.24+): tracks tool dependencies in go.mod:

\`\`\`bash
go get -tool github.com/golangci/golangci-lint/cmd/golangci-lint
go get -tool golang.org/x/tools/cmd/stringer
\`\`\`

Adds to go.mod as tool dependencies — versioned like regular deps. Team members get same tool versions automatically.

**Running tools**: \`go tool <name>\`:

\`\`\`bash
go tool golangci-lint run ./...
go tool stringer -type=Status
\`\`\`

**Why it matters**: before Go 1.24, tools installed via \`go install\` at latest version — team members got different versions, CI differed from local. Now pinned in go.mod.

**go.mod format**: tool deps appear in a separate \`tool\` directive — not imported by your code, just tracked for versioning.

**go install vs go get -tool**: install puts binary in GOPATH/bin (unpinned); get -tool tracks in go.mod (pinned, reproducible).`,
        ),
        code(
          "tool-code",
          "bash",
          `# Add tool dependency (Go 1.24+)
go get -tool github.com/golangci/golangci-lint/cmd/golangci-lint

# go.mod now has:
# tool github.com/golangci/golangci-lint/cmd/golangci-lint

# Run pinned version
go tool golangci-lint run ./...

# Update tool
go get -tool github.com/golangci/golangci-lint/cmd/golangci-lint@latest

# List tools
go tool`,
          "go get -tool pins tool versions in go.mod — reproducible across team",
        ),
        question(
          "tool-q",
          "tool-deps",
          "go get -tool (Go 1.24+) does what?",
          {
            pin: "Tracks tool deps in go.mod — versioned, reproducible across team",
            install: "Installs globally",
            run: "Runs the tool",
          },
          "pin",
          "Tool deps go in go.mod — pinned versions, everyone gets same tool. Run with 'go tool <name>'.",
        ),
        question(
          "tool-q2",
          "tool-deps",
          "go tool golangci-lint vs go install golangci-lint…",
          {
            pinned: "go tool uses go.mod version (pinned); go install gets latest (unpinned)",
            same: "Same thing",
            faster: "go tool is faster",
          },
          "pinned",
          "go tool runs the go.mod-pinned version — reproducible. go install fetches latest — versions drift across team/CI.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Module downloads — GOPROXY for proxy/direct/off control",
      "Private repos — GOPRIVATE to bypass public infrastructure",
      "Team-wide settings — go env -w for GOPRIVATE, GOFLAGS",
      "Reproducible tools — go get -tool (Go 1.24+) for pinned versions",
      "Offline builds — GOPROXY=off or vendor/",
    ],
    avoid: [
      "GOPRIVATE expecting auth — still needs SSH/credentials",
      "go install for team tools — versions drift, use go get -tool",
      "GOFLAGS as shell var — use go env -w for persistence",
      "proxy.golang.org for private code — use GOPRIVATE",
    ],
  },

  explain: {
    prompt: "Explain GOPROXY, GOPRIVATE, and go get -tool in the Go module workflow.",
    modelAnswer:
      "GOPROXY controls module download source — proxy.golang.org (CDN) with direct fallback. GOPRIVATE bypasses proxy+sumdb for private repos (still needs git auth). go env -w persists GOFLAGS/GOPRIVATE across sessions. go get -tool (Go 1.24+) tracks development tools in go.mod — pinned versions everyone gets via 'go tool <name>'.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-proxy",
      "goproxy",
      "GOPROXY controls…",
      {
        source: "Module download source — proxy.golang.org default, fallback chain",
        build: "Build flags",
        cache: "Cache location",
      },
      "source",
      "GOPROXY is a fallback chain — proxy first (fast CDN), direct VCS if needed.",
    ),
    reviewQuestion(
      "rq-cache",
      "module-cache",
      "Go module cache is…",
      {
        shared: "Shared across all projects — GOPATH/pkg/mod",
        perproject: "Per-project",
        temp: "Temporary",
      },
      "shared",
      "Module cache is global — one download serves every project using that version.",
    ),
    reviewQuestion(
      "rq-goprivate",
      "goprivate",
      "GOPRIVATE bypasses…",
      {
        public: "proxy.golang.org and sum.golang.org for private paths",
        auth: "Authentication",
        all: "All network",
      },
      "public",
      "Private paths skip public proxy/checksum — fetch directly via git (still needs credentials).",
    ),
    reviewQuestion(
      "rq-goflags",
      "goflags",
      "go env -w GOFLAGS persists…",
      {
        config: "In Go config file — applies to all commands",
        shell: "Shell env var",
        temp: "Temporary",
      },
      "config",
      "go env -w writes to Go config — GOFLAGS applies to every go command persistently.",
    ),
    reviewQuestion(
      "rq-tool",
      "tool-deps",
      "go get -tool (Go 1.24+)…",
      {
        pin: "Tracks tools in go.mod — pinned versions, 'go tool <name>' runs",
        install: "Global install",
        latest: "Always latest",
      },
      "pin",
      "Tool deps in go.mod — reproducible versions across team/CI vs go install's floating latest.",
    ),
    reviewQuestion(
      "rq-sumdb",
      "sumdb",
      "sum.golang.org provides…",
      {
        verify: "Checksum verification — confirms modules match upstream",
        proxy: "Module proxy",
        cache: "Caching",
      },
      "verify",
      "Sum DB verifies module integrity — go.sum records hashes, sumdb confirms they match.",
    ),
  ],

  summary: [
    "GOPROXY: module download source — proxy.golang.org default, comma-separated fallback.",
    "Module cache (GOPATH/pkg/mod) shared across all projects.",
    "GOPROXY=off for offline builds — cache only, no network.",
    "GOPRIVATE bypasses proxy+sumdb for private paths — still needs git auth.",
    "go env -w persists GOPRIVATE/GOFLAGS across sessions.",
    "GOFLAGS=-mod=vendor enforces vendoring for all commands.",
    "go get -tool (Go 1.24+) tracks tools in go.mod — pinned, reproducible.",
    "go tool <name> runs the go.mod-pinned version.",
  ],

  sources: [
    { label: "go.dev — Module reference (GOPROXY)", url: "https://go.dev/ref/mod#goproxy-protocol" },
    { label: "go.dev — Private modules", url: "https://go.dev/ref/mod#private-modules" },
    { label: "go.dev — go get -tool (Go 1.24)", url: "https://go.dev/doc/go1.24#tool-dependencies" },
    { label: "pkg.go.dev — cmd/go", url: "https://pkg.go.dev/cmd/go" },
    { label: "go.dev — Checksum database", url: "https://go.dev/ref/mod#checksum-database" },
  ],
};
