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
  topicId: "go-code-quality",
  title: "Code quality: golangci-lint, staticcheck, and govulncheck",
  mystery:
    "Your Go code compiles — but golangci-lint finds 47 issues: unchecked errors, unused variables, security problems the compiler misses. And govulncheck reports your dependencies have 3 known CVEs. How do these tools catch what the compiler can't?",
  minutes: 15,
  lang: "go",
  requires: ["go-modules", "go-testing"],

  shortAnswer:
    "golangci-lint aggregates 50+ linters (errcheck, govet, staticcheck, gosec) — catches bugs the compiler misses. staticcheck does standalone static analysis. govulncheck scans dependencies for known CVEs — reports which actually affect your code paths.",

  ideas: [
    { id: "golangci", text: "golangci-lint aggregates 50+ linters — errcheck, govet, staticcheck, gosec" },
    { id: "staticcheck", text: "staticcheck: standalone static analysis — bugs compiler misses" },
    { id: "govulncheck", text: "govulncheck scans deps for CVEs — reports which affect your code paths" },
    { id: "errcheck", text: "errcheck: unchecked errors — common Go bug source" },
    { id: "ci-integration", text: "Run linters in CI — fail builds on issues, not just warnings" },
    { id: "config", text: ".golangci.yml configures which linters run — start strict, relax selectively" },
  ],

  misconceptions: [
    {
      id: "compiles-ok",
      belief: "If it compiles, it's fine",
      correction: "Compiler catches syntax/types — linters catch unchecked errors, bugs, security issues, style problems it misses.",
    },
    {
      id: "lint-optional",
      belief: "Linting is optional for Go",
      correction: "golangci-lint in CI catches real bugs — unchecked errors cause production issues. Treat as required.",
    },
    {
      id: "all-linters",
      belief: "Enable all linters for maximum safety",
      correction: "Some linters conflict or are too noisy — start with sensible defaults, add selectively.",
    },
    {
      id: "vuln-all",
      belief: "govulncheck means all CVEs are exploitable",
      correction: "govulncheck reports CVEs affecting YOUR code paths — some may be unreachable. Prioritize reachable ones.",
    },
  ],

  sections: [
    {
      id: "linting",
      title: "golangci-lint and staticcheck",
      simpler:
        "golangci-lint is a team of inspectors — each linter checks a different aspect (errors, style, security). staticcheck is the senior inspector who finds subtle bugs.",
      blocks: [
        text(
          "lint-1",
          `**golangci-lint**: aggregates 50+ linters in one tool:

\`\`\`bash
golangci-lint run ./...
# or via go tool (Go 1.24+)
go tool golangci-lint run ./...
\`\`\`

**Key linters**:
- **errcheck** — unchecked errors (most common Go bug)
- **govet** — suspicious constructs (printf, copylocks)
- **staticcheck** — static analysis bugs
- **gosec** — security issues (SQL injection, hardcoded creds)
- **ineffassign** — useless assignments
- **unused** — unused code
- **gocritic** — style and performance suggestions

**staticcheck** standalone:

\`\`\`bash
staticcheck ./...
\`\`\`

Catches bugs compiler misses — unreachable code, suspicious patterns, deprecated APIs.

**Config** (.golangci.yml):

\`\`\`yaml
linters:
  enable:
    - errcheck
    - govet
    - staticcheck
    - gosec
  disable:
    - gochecknoglobals  # too noisy for some projects
\`\`\`

**In CI**: fail on issues — \`golangci-lint run --timeout=5m\` returns non-zero on findings.`,
        ),
        code(
          "lint-code",
          "go",
          `package main

import (
    "fmt"
    "os"
)

func main() {
    // errcheck catches this — unchecked error
    f, _ := os.Open("file.txt") // BUG: error ignored!
    defer f.Close()

    // govet catches this — printf format
    fmt.Printf("%d", "not a number") // BUG: wrong verb

    // staticcheck catches this — useless assignment
    x := 1
    x = 2 // x=1 never used
    fmt.Println(x)
}`,
          "Linters catch what compiler misses — unchecked errors, bad printf, dead code",
        ),
        question(
          "errcheck-q",
          "errcheck",
          "errcheck catches…",
          {
            unchecked: "Unchecked errors — f, _ := os.Open() ignores the error",
            style: "Style issues",
            security: "Security",
          },
          "unchecked",
          "errcheck finds ignored errors — most common Go bug. Always check or explicitly ignore with //nolint.",
        ),
        question(
          "ci-q",
          "ci-integration",
          "Linters should run in CI because…",
          {
            catch: "They catch bugs the compiler misses — fail builds on issues",
            style: "For style",
            optional: "Optional",
          },
          "catch",
          "CI runs linters on every PR — catches unchecked errors, security issues, bugs before merge. Treat as required checks.",
        ),
        realCase(
          "unchecked-error",
          "The file that didn't exist",
          "A service ignored os.Open errors — worked in dev (file existed), crashed in prod (didn't).",
          "Nil pointer dereference on f.Read() — f was nil because Open failed.",
          "f, _ := os.Open() ignored error — f is nil on failure, dereference panics.",
          "errcheck in CI caught it — now errors are checked or explicitly ignored with //nolint:errcheck.",
        ),
      ],
    },
    {
      id: "vuln",
      title: "govulncheck: dependency vulnerabilities",
      simpler:
        "govulncheck is a security scanner for your dependencies — it checks if known CVEs in your dependency tree actually affect YOUR code paths, not just that they're present.",
      blocks: [
        text(
          "vuln-1",
          `**govulncheck** scans dependencies for known vulnerabilities:

\`\`\`bash
govulncheck ./...
# or via go tool
go tool govulncheck ./...
\`\`\`

**How it works**: checks your module's dependencies against Go vulnerability database — reports CVEs that affect YOUR code paths (not just present in deps).

**Output**: vulnerability ID, affected package, whether your code calls the vulnerable function.

**vs go list -m all**: go list shows versions; govulncheck shows which CVEs actually matter.

**In CI**: run on every build — new CVEs discovered daily, dependencies need monitoring.

**Remediation**: update affected dependency — \`go get -u vulnerable/package\` or \`go mod tidy\` after updates.

**govulncheck vs npm audit**: similar concept — scans deps for known CVEs, reports severity and reachability.`,
        ),
        code(
          "vuln-code",
          "bash",
          `# Scan for vulnerabilities
govulncheck ./...

# Output example:
# Vulnerability GO-2024-1234: package golang.org/x/net has CVE-2024-1234
#   Called from: your/package/file.go:42
#   Fixed in: golang.org/x/net v0.20.0

# Fix: update dependency
go get golang.org/x/net@v0.20.0
go mod tidy

# Verify fix
govulncheck ./... # no more findings`,
          "govulncheck finds CVEs affecting your code — update deps to fix",
        ),
        question(
          "vuln-q",
          "govulncheck",
          "govulncheck reports…",
          {
            reachable: "CVEs affecting YOUR code paths — not just present in deps",
            all: "All CVEs in deps",
            none: "Nothing",
          },
          "reachable",
          "govulncheck checks reachability — reports CVEs your code actually calls, not just vulnerable deps present.",
        ),
        question(
          "vuln-fix-q",
          "govulncheck",
          "To fix a govulncheck finding…",
          {
            update: "Update the vulnerable dependency — go get package@fixed-version",
            ignore: "Ignore it",
            delete: "Delete dependency",
          },
          "update",
          "Update affected dep — go get package@version-with-fix, then go mod tidy. Verify with govulncheck again.",
        ),
        realCase(
          "dep-cve",
          "The dependency with a known CVE",
          "A service used an old version of a crypto library — had a known CVE for timing attacks.",
          "Potential timing attack vulnerability — keys could leak via response timing.",
          "Dependency version had CVE — nobody checked for updates.",
          "govulncheck in CI caught it — updated to fixed version, vulnerability eliminated.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every Go project — golangci-lint in CI",
      "Security scanning — govulncheck for dependency CVEs",
      "Bug prevention — errcheck for unchecked errors",
      "Code review — staticcheck for subtle bugs",
      "CI/CD — fail builds on lint/vuln findings",
    ],
    avoid: [
      "Skipping linting — compiler doesn't catch everything",
      "Enabling all linters blindly — some conflict/too noisy",
      "Ignoring govulncheck findings — reachable CVEs are real risks",
      "Linting only locally — CI catches what dev machines miss",
    ],
  },

  explain: {
    prompt: "Explain the difference between golangci-lint, staticcheck, and govulncheck.",
    modelAnswer:
      "golangci-lint aggregates 50+ linters — errcheck (unchecked errors), govet (suspicious constructs), staticcheck (static analysis), gosec (security). staticcheck standalone does deep static analysis for subtle bugs. govulncheck scans dependencies for known CVEs that affect YOUR code paths. Run all three in CI — they catch bugs, security issues, and vulnerabilities the compiler misses.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-golangci",
      "golangci",
      "golangci-lint aggregates…",
      {
        linters: "50+ linters — errcheck, govet, staticcheck, gosec",
        one: "One linter",
        compiler: "Compiler checks",
      },
      "linters",
      "golangci-lint runs 50+ linters in one tool — errors, style, security, bugs.",
    ),
    reviewQuestion(
      "rq-staticcheck",
      "staticcheck",
      "staticcheck catches…",
      {
        bugs: "Subtle bugs compiler misses — unreachable code, suspicious patterns",
        style: "Style only",
        security: "Security only",
      },
      "bugs",
      "staticcheck does deep static analysis — finds bugs the compiler can't (unreachable code, deprecated APIs).",
    ),
    reviewQuestion(
      "rq-govuln",
      "govulncheck",
      "govulncheck reports…",
      {
        reachable: "CVEs affecting YOUR code paths — not just present in deps",
        all: "All CVEs",
        none: "Nothing",
      },
      "reachable",
      "govulncheck checks reachability — CVEs your code actually calls, not just vulnerable deps.",
    ),
    reviewQuestion(
      "rq-errcheck",
      "errcheck",
      "errcheck catches…",
      {
        unchecked: "Unchecked errors — ignored error returns",
        style: "Style",
        security: "Security",
      },
      "unchecked",
      "errcheck finds ignored errors — most common Go bug. Check or //nolint explicitly.",
    ),
    reviewQuestion(
      "rq-ci",
      "ci-integration",
      "Linters in CI…",
      {
        catch: "Catch bugs before merge — fail builds on findings",
        optional: "Optional",
        slow: "Slow down CI",
      },
      "catch",
      "CI runs linters on every PR — catches issues before they reach production.",
    ),
    reviewQuestion(
      "rq-config",
      "config",
      ".golangci.yml configures…",
      {
        linters: "Which linters run — enable/disable selectively",
        style: "Code style",
        deps: "Dependencies",
      },
      "linters",
      "Config file selects linters — start with defaults, enable/disable as needed.",
    ),
  ],

  summary: [
    "golangci-lint: 50+ linters — errcheck, govet, staticcheck, gosec.",
    "staticcheck: standalone static analysis — subtle bugs compiler misses.",
    "govulncheck: scans deps for CVEs affecting YOUR code paths.",
    "errcheck: unchecked errors — most common Go bug.",
    "Run in CI — fail builds on findings, not just warnings.",
    ".golangci.yml configures linters — start strict, relax selectively.",
    "Compiles ≠ correct — linters catch what compiler misses.",
    "govulncheck for CVEs, golangci-lint for code quality — both needed.",
  ],

  sources: [
    { label: "golangci-lint.run — docs", url: "https://golangci-lint.run/" },
    { label: "staticcheck.dev — docs", url: "https://staticcheck.dev/" },
    { label: "go.dev — govulncheck", url: "https://pkg.go.dev/golang.org/x/vuln/cmd/govulncheck" },
    { label: "go.dev — Go vulnerability database", url: "https://vuln.go.dev/" },
    { label: "github.com/golangci/golangci-lint", url: "https://github.com/golangci/golangci-lint" },
  ],
};
