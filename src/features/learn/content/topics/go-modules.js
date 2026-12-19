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
  topicId: "go-modules",
  title: "Go modules and dependency management",
  mystery:
    "Two developers run go build on the same commit and get different binaries — one works, one crashes. Same code, same go.mod. What file did they forget, and why does Go's dependency story feel stricter than npm's?",
  minutes: 25,
  lang: "go",
  requires: ["go-toolchain","go-errors"],

  shortAnswer:
    "Go modules (go.mod/go.sum) pin exact dependency versions with cryptographic hashes. go mod tidy cleans unused deps, go mod vendor copies deps into the repo for reproducible offline builds, GOPROXY controls where modules download from, and semantic import versioning (/v2) keeps compatibility explicit.",

  ideas: [
    { id: "gomod", text: "go.mod declares module path + dependencies; go.sum records cryptographic hashes for verification" },
    { id: "semver-imports", text: "Semantic import versioning: /v2+ suffix for breaking changes — v0/v1 need no suffix" },
    { id: "goproxy", text: "GOPROXY controls module download source — proxy.golang.org default, direct for private" },
    { id: "tidy-vendor", text: "go mod tidy removes unused/adds missing deps; go mod vendor copies deps into vendor/ for offline builds" },
    { id: "goprivate", text: "GOPRIVATE/GONOSUMDB bypass proxy+sumdb for private modules" },
    { id: "goflags", text: "GOFLAGS sets persistent flags — GOFLAGS=-mod=vendor enforces vendoring" },
  ],

  misconceptions: [
    {
      id: "sum-optional",
      belief: "go.sum is optional — you can delete it",
      correction: "go.sum verifies module integrity — deleting it means go mod download re-fetches and re-verifies, and builds may fail or fetch different code.",
    },
    {
      id: "vendor-committed",
      belief: "vendor/ should never be committed",
      correction: "For applications, committing vendor/ gives reproducible builds and works offline/air-gapped. Libraries typically don't vendor.",
    },
    {
      id: "latest-ok",
      belief: "go get package@latest is fine for production",
      correction: "@latest gets the newest version — could be a breaking change or compromised release. Pin versions, update deliberately.",
    },
    {
      id: "mod-cache-clean",
      belief: "The module cache is per-project",
      correction: "GOPATH/pkg/mod is shared across all projects — one download serves every project using that version.",
    },
  ],

  sections: [
    {
      id: "gomod-sum",
      title: "go.mod and go.sum",
      simpler:
        "go.mod is the shopping list — what you need. go.sum is the receipt with fingerprints — proof you got exactly what was ordered, not a knockoff.",
      blocks: [
        text(
          "mod-1",
          `**go.mod** declares the module and its requirements:

\`\`\`go
module github.com/me/myapp

go 1.22

require (
    github.com/gin-gonic/gin v1.9.1
    github.com/stretchr/testify v1.8.4
)
\`\`\`

- \`module\` — the module's canonical path (usually your repo URL)
- \`go\` — minimum Go version
- \`require\` — direct dependencies with versions

**go.sum** records cryptographic hashes of every module version downloaded — verification that the code matches what the author published. Commit both files.

**Reproducible builds**: same go.mod + go.sum = same dependencies everywhere. This is stricter than npm's package-lock in that hashes are verified, not just versions recorded.`,
        ),
        code(
          "mod-code",
          "bash",
          `# Initialize a module
go mod init github.com/me/myapp

# Add a dependency
go get github.com/gin-gonic/gin@v1.9.1

# Update go.mod/go.sum after code changes
go mod tidy

# What changed?
git diff go.mod go.sum`,
          "go mod init creates go.mod; go get adds deps; tidy cleans up",
        ),
        question(
          "gomod-q",
          "gomod",
          "What's the difference between go.mod and go.sum?",
          {
            declhash: "go.mod declares requirements; go.sum records cryptographic hashes for verification",
            same: "They're the same file",
            optional: "go.sum is optional",
          },
          "declhash",
          "go.mod says what you need; go.sum proves you got exactly that — hashes prevent tampered or corrupted modules.",
        ),
        question(
          "tidy-q",
          "tidy-vendor",
          "When should you run go mod tidy?",
          {
            after: "After changing imports — it adds missing and removes unused dependencies",
            never: "Never — it breaks things",
            daily: "Daily regardless",
          },
          "after",
          "go mod tidy syncs go.mod with actual imports — run after adding/removing dependencies or changing imports. Commit the result.",
        ),
      ],
    },
    {
      id: "versions",
      title: "Semantic import versioning and the proxy",
      simpler:
        "Go modules use /v2, /v3 in the import path for breaking changes — like versioning your apartment number when you move buildings. GOPROXY is the warehouse that stores all modules.",
      blocks: [
        text(
          "ver-1",
          `**Semantic import versioning**: for v2+, the major version goes in the module path:

\`\`\`go
import "github.com/me/lib/v2"  // breaking changes need /v2
\`\`\`

v0 and v1 need no suffix — they're implicitly compatible. This makes breaking changes explicit in the import path — you can't accidentally mix v1 and v2.

**GOPROXY**: where modules download from. Default \`https://proxy.golang.org\` — a CDN caching all public modules. Benefits: faster, works behind firewalls, provides availability even if origin is down.

\`\`\`bash
GOPROXY=https://proxy.golang.org,direct  # proxy first, direct fallback
GOPROXY=off                            # no downloads — cache only
\`\`\`

**Module cache**: \`$(go env GOPATH)/pkg/mod\` — shared across all projects. \`go clean -modcache\` clears it.

**go mod vendor**: copies all deps into \`vendor/\` — builds use vendored code, no network needed. Commit vendor/ for applications.

**Tool dependencies** (Go 1.24+): \`go get -tool github.com/golangci/golangci-lint/cmd/golangci-lint\` tracks tools in go.mod — reproducible tool versions across the team.`,
        ),
        code(
          "ver-code",
          "bash",
          `# Semantic import versioning
go get github.com/me/lib/v2@v2.1.0

# Vendor dependencies for reproducible builds
go mod vendor
# creates vendor/ — committed to repo

# Private modules bypass proxy
GOPRIVATE=github.com/mycompany/*
# also sets GONOSUMDB, GONOSUMCHECK implicitly

# Tool dependencies (Go 1.24+)
go get -tool github.com/golangci/golangci-lint/cmd/golangci-lint
# tracked in go.mod, run with: go tool golangci-lint`,
          "SIV makes breaking changes explicit; vendor for offline builds; GOPRIVATE for private repos",
        ),
        question(
          "siv-q",
          "semver-imports",
          "Why does Go put /v2 in the import path for major version 2?",
          {
            explicit: "Breaking changes are explicit — v1 and v2 can coexist, no accidental mixing",
            required: "Go requires it",
            cache: "For caching",
          },
          "explicit",
          "Semantic import versioning makes breaking changes visible in the import path — github.com/me/lib and github.com/me/lib/v2 are different modules.",
        ),
        question(
          "proxy-q",
          "goproxy",
          "What does GOPROXY=https://proxy.golang.org,direct mean?",
          {
            fallback: "Try proxy first, fall back to direct VCS if proxy fails",
            either: "Use either randomly",
            only: "Only use proxy",
          },
          "fallback",
          "The comma-separated list is a fallback chain — proxy.golang.org first (fast, cached), direct (git clone from origin) if proxy unavailable.",
        ),
        question(
          "vendor-q",
          "tidy-vendor",
          "When should you commit vendor/?",
          {
            apps: "For applications — reproducible builds, works offline/air-gapped",
            never: "Never commit it",
            always: "Always for libraries too",
          },
          "apps",
          "Applications benefit from vendoring — reproducible builds without network. Libraries typically don't vendor (consumers resolve deps themselves).",
        ),
      ],
    },
    {
      id: "private-flags",
      title: "Private modules, GOPRIVATE, and GOFLAGS",
      simpler:
        "GOPRIVATE tells Go 'these repos are private — skip the public proxy and checksum database, fetch directly'. GOFLAGS sets persistent flags so you don't repeat -mod=vendor every time.",
      blocks: [
        text(
          "priv-1",
          `**GOPRIVATE**: glob patterns for private module paths — bypasses proxy and checksum DB:

\`\`\`bash
GOPRIVATE=github.com/mycompany/*
go env -w GOPRIVATE=github.com/mycompany/*  # persist
\`\`\`

Sets \`GONOSUMDB\` and \`GONOSUMCHECK\` implicitly — private code shouldn't go through public sum.golang.org. Still needs authentication (SSH keys, .netrc, or GOPRIVATE with git credentials).

**GOFLAGS**: persistent command flags:

\`\`\`bash
GOFLAGS=-mod=vendor        # always use vendor/
GOFLAGS=-race             # always run tests with race detector
GOFLAGS=-trimpath         # reproducible builds
\`\`\`

\`go env -w GOFLAGS=-mod=vendor\` persists across sessions. Useful for team-wide settings without Makefiles.

**go env -w**: writes to \`$(go env GOENV)\` config file — persists env vars and flags across all Go commands.`,
        ),
        code(
          "priv-code",
          "bash",
          `# Set private module patterns (persist)
go env -w GOPRIVATE=github.com/mycompany/*,gitlab.com/internal/*

# These now bypass proxy.golang.org and sum.golang.org
# Fetches directly via git — needs SSH key or credentials

# Persistent flags
go env -w GOFLAGS=-mod=vendor
# every go build/test now uses vendor/ automatically

# Check current settings
go env GOPRIVATE GOFLAGS GONOSUMDB GONOSUMCHECK`,
          "GOPRIVATE bypasses public infrastructure for private repos; GOFLAGS persists flags",
        ),
        question(
          "goprivate-q",
          "goprivate",
          "What does GOPRIVATE actually do?",
          {
            bypass: "Bypasses proxy.golang.org and sum.golang.org for matching paths — fetches directly",
            auth: "Handles authentication automatically",
            speed: "Makes builds faster",
          },
          "bypass",
          "GOPRIVATE tells Go to skip the public proxy and checksum DB for private paths — modules fetch directly via git. You still need auth credentials.",
        ),
        question(
          "goflags-q",
          "goflags",
          "GOFLAGS=-mod=vendor does what?",
          {
            enforce: "Every go command uses vendor/ automatically — no -mod flag needed",
            speed: "Makes builds faster",
            clean: "Cleans vendor/",
          },
          "enforce",
          "GOFLAGS injects flags into every go command — -mod=vendor means all builds use vendored deps without remembering the flag.",
        ),
        realCase(
          "vendor-offline",
          "The deploy that failed without internet",
          "A Go service deployed to an air-gapped environment — go mod download failed because the build environment had no internet access.",
          "Deployment failed; the binary couldn't be built.",
          "Dependencies weren't vendored — go mod download needed network access.",
          "Ran go mod vendor, committed vendor/, set GOFLAGS=-mod=vendor — builds now work offline with zero network dependency.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every Go project — go.mod/go.sum are mandatory",
      "Applications that need reproducible/offline builds — vendor/",
      "Private modules — GOPRIVATE to bypass public infrastructure",
      "Team-wide settings — GOFLAGS via go env -w",
    ],
    avoid: [
      "Deleting go.sum — breaks verification",
      "go get @latest in production — pin versions deliberately",
      "Committing vendor/ for libraries — consumers resolve deps",
    ],
  },

  explain: {
    prompt: "Explain semantic import versioning and why Go requires /v2 in the path.",
    modelAnswer:
      "Semantic import versioning puts the major version in the module path for v2+ — github.com/me/lib/v2. This makes breaking changes explicit: v1 and v2 are different modules that can coexist, and you can't accidentally import incompatible versions. v0 and v1 need no suffix. It's stricter than npm's approach where major versions are invisible in the package name.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-gomod",
      "gomod",
      "go.mod contains…",
      {
        decl: "Module path, Go version, and require directives with versions",
        code: "Source code",
        hashes: "File hashes",
      },
      "decl",
      "go.mod declares module identity and dependencies; go.sum has the verification hashes.",
    ),
    reviewQuestion(
      "rq-siv",
      "semver-imports",
      "Semantic import versioning means…",
      {
        path: "Major version v2+ goes in the import path — breaking changes are explicit",
        tag: "Version in git tags only",
        semver: "Standard semver without path changes",
      },
      "path",
      "/v2 in the module path makes incompatible versions distinct modules — prevents accidental mixing.",
    ),
    reviewQuestion(
      "rq-proxy",
      "goproxy",
      "GOPROXY controls…",
      {
        source: "Where modules download from — proxy.golang.org default with direct fallback",
        build: "Build flags",
        cache: "Cache location",
      },
      "source",
      "GOPROXY is a fallback chain for module downloads — proxy first (fast/cached), direct VCS if needed.",
    ),
    reviewQuestion(
      "rq-tidy",
      "tidy-vendor",
      "go mod tidy…",
      {
        sync: "Syncs go.mod with actual imports — adds missing, removes unused",
        speed: "Makes builds faster",
        clean: "Deletes go.sum",
      },
      "sync",
      "Tidy reconciles declared deps with actual imports — run after dependency changes, commit the result.",
    ),
    reviewQuestion(
      "rq-goprivate",
      "goprivate",
      "GOPRIVATE bypasses…",
      {
        public: "proxy.golang.org and sum.golang.org for matching private paths",
        auth: "Authentication",
        all: "All network access",
      },
      "public",
      "Private paths skip public proxy and checksum DB — fetch directly via git (still needs credentials).",
    ),
    reviewQuestion(
      "rq-vendor",
      "tidy-vendor",
      "go mod vendor is useful for…",
      {
        offline: "Reproducible offline builds — deps copied into vendor/",
        speed: "Faster compilation",
        size: "Smaller binaries",
      },
      "offline",
      "Vendor copies all deps into the repo — builds work without network, essential for air-gapped environments.",
    ),
  ],

  summary: [
    "go.mod declares module + deps; go.sum records hashes — commit both.",
    "go mod tidy syncs go.mod with imports; run after dep changes.",
    "Semantic import versioning: /v2+ in path for breaking changes — explicit compatibility.",
    "GOPROXY controls download source — proxy.golang.org default, direct fallback.",
    "go mod vendor copies deps for reproducible offline builds — commit for apps.",
    "GOPRIVATE bypasses proxy+sumdb for private modules — still needs auth.",
    "GOFLAGS persists flags — GOFLAGS=-mod=vendor enforces vendoring.",
    "Pin versions — @latest in production risks breaking changes.",
  ],

  sources: [
    { label: "go.dev — Modules reference", url: "https://go.dev/ref/mod" },
    { label: "go.dev — Semantic import versioning", url: "https://go.dev/doc/modules/major-version" },
    { label: "go.dev — Module proxy protocol", url: "https://go.dev/ref/mod#goproxy-protocol" },
    { label: "go.dev — go mod vendor", url: "https://pkg.go.dev/cmd/go#hdr-Vendor_Dependencies" },
    { label: "go.dev — go get -tool (Go 1.24)", url: "https://go.dev/doc/go1.24#tool-dependencies" },
    { label: "go.dev — GOPRIVATE and friends", url: "https://go.dev/ref/mod#private-modules" },
    { label: "pkg.go.dev — cmd/go", url: "https://pkg.go.dev/cmd/go" },
  ],
};
