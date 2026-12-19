import { text, question, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "go-toolchain",
  title: "The go tool and project layout",
  mystery:
    "A new Go project has four folders — cmd, internal, pkg, api — and no README explaining why. Six months later a teammate puts a shared helper in pkg/ 'because it's public', and now two internal packages import it through an awkward path. What rule was the folder layout trying to teach?",
  minutes: 15,
  lang: "go",
  requires: ["go-basics"],

  shortAnswer:
    "The go command wraps build, run, test, vet, fmt and mod behind one binary; go.mod declares the module path and Go version; gopls is the official language server. The standard layout — cmd/ for binaries, internal/ for private code, pkg/ for public libraries — is convention that the compiler partially enforces: internal/ packages can't be imported from outside the module.",

  ideas: [
    { id: "go-command", text: "One go binary covers build, run, test, vet, fmt and module commands" },
    { id: "gomod", text: "go.mod declares the module path, Go version, and requirements; go.sum pins hashes" },
    { id: "gopls", text: "gopls is the official language server — autocomplete, navigation, refactors, formatting" },
    { id: "layout", text: "cmd/ binaries, internal/ private, pkg/ public is convention — internal/ is enforced by the compiler" },
  ],

  misconceptions: [
    {
      id: "go-get-old",
      belief: "go get installs binaries and packages the old dep-tool way",
      correction: "Since Go 1.17+, go get only adds/updates module requirements. go install pkg@version installs binaries; go run pkg runs them.",
    },
    {
      id: "pkg-required",
      belief: "You must put shared code in pkg/ — it's required",
      correction: "pkg/ is convention for public libraries. Many projects skip it entirely; internal/ is the part that's actually enforced.",
    },
    {
      id: "internal-optional",
      belief: "internal/ is just a naming convention anyone can import",
      correction: "The compiler enforces it: packages under internal/ can only be imported by code rooted at the parent of internal/ — it's a real visibility boundary.",
    },
    {
      id: "mod-init-enough",
      belief: "go mod init is all you need for dependencies",
      correction: "go mod tidy reconciles imports with go.mod/go.sum — run it after adding imports, and commit both files.",
    },
  ],

  sections: [
    {
      id: "go-command",
      title: "One binary, every job",
      simpler:
        "The go command is a multitool: build, run, test, vet, fmt, mod — no Makefile needed for the basics. It finds packages by directory and figures out the rest.",
      blocks: [
        text(
          "cmd-1",
          `The \`go\` command covers the daily loop:

- \`go run .\` — compile+run current package; \`go run ./cmd/server\` a specific one
- \`go build ./...\` — compile everything; \`go build -o bin/app ./cmd/app\`
- \`go test ./...\` — all packages' tests
- \`go vet ./...\` — static analysis
- \`gofmt -w .\` or \`go fmt ./...\` — formatting (gofmt is canonical, editors run it on save)
- \`go mod tidy\` — sync go.mod/go.sum with your imports
- \`go doc fmt.Println\` — documentation in the terminal

\`./...\` means 'this directory and all subdirectories' — the wildcard that makes monorepo-ish layouts work.`,
        ),
        terminal(
          "cmd-terminal",
          "The daily loop",
          [
            "go mod init example.com/shop",
            "go run ./cmd/api",
            "go build -o bin/api ./cmd/api",
            "go test ./...",
            "go vet ./...",
            "go mod tidy",
          ],
          "Each command resolves packages by path — ./... covers the whole module",
        ),
        question(
          "cmd-q",
          "go-command",
          "You added a new import but go.mod doesn't list it. What fixes it?",
          {
            tidy: "go mod tidy — reconciles go.mod/go.sum with your imports",
            init: "go mod init again",
            manual: "Edit go.mod by hand only",
          },
          "tidy",
          "go mod tidy scans your imports and adds missing requirements (and drops unused ones). Manual edits work but tidy is the canonical fix.",
        ),
      ],
    },
    {
      id: "gomod-gopls",
      title: "go.mod and gopls",
      simpler:
        "go.mod is the project's ID card — its name (module path), Go version, and shopping list of dependencies. gopls is the language server that makes your editor understand Go like an IDE does.",
      blocks: [
        text(
          "mod-1",
          `**go.mod** declares:

\`\`\`
module example.com/shop       // the module's import path root

go 1.23                        // minimum language version

require (
    github.com/gin-gonic/gin v1.10.0
)
\`\`\`

The module path is the prefix of every import in your project — \`example.com/shop/internal/cart\`. **go.sum** records cryptographic hashes of every dependency version — commit both files; they make builds reproducible and tamper-evident.

**gopls** (go.dev/gopls) is the official language server used by VS Code, Neovim, Emacs: autocomplete, go-to-definition, find-references, rename refactoring, diagnostics, formatting on save. Install the editor extension; it bundles gopls.`,
        ),
        code(
          "mod-code",
          "go",
          `// Import paths resolve through the module path
// module example.com/shop means:
//   example.com/shop/cmd/api      -> ./cmd/api
//   example.com/shop/internal/cart -> ./internal/cart

import (
    "example.com/shop/internal/cart"   // your own package
    "github.com/google/uuid"           // external dep
)

func main() {
    id := uuid.NewString()
    _ = cart.New(id)
}`,
          "Imports are paths rooted at the module path — no GOPATH, no node_modules",
        ),
        question(
          "mod-q",
          "gomod",
          "Why commit go.sum alongside go.mod?",
          {
            hash: "It pins cryptographic hashes of dependencies — reproducible, tamper-evident builds",
            speed: "It makes downloads faster",
            version: "It stores the Go version",
          },
          "hash",
          "go.sum records content hashes for every module version. go.mod says what you want; go.sum proves you got exactly that.",
        ),
        realCase(
          "gopls-refactor",
          "The rename that missed 40 files",
          "A team renamed a struct field with sed across the repo. It missed generated files and files where the field appeared in struct literals with field names.",
          "Build broke in CI with 'unknown field' errors across packages.",
          "Text search can't understand Go syntax — it doesn't know which identifiers are fields vs variables vs strings.",
          "Switched to gopls-powered rename (F2 in VS Code): it rewrites every reference semantically, including literals, across the whole module.",
        ),
      ],
    },
    {
      id: "layout",
      title: "Standard workspace layout",
      simpler:
        "Go projects converge on a layout: cmd/ holds the binaries, internal/ holds code only your module may use, pkg/ holds public libraries. It's convention — except internal/, which the compiler enforces.",
      blocks: [
        text(
          "layout-1",
          `The conventional tree:

\`\`\`
myapp/
  cmd/
    api/main.go        // binary entry points — one dir per binary
    worker/main.go
  internal/
    cart/              // private to this module — NOT importable outside
    db/
  pkg/                 // optional: public library code
    money/
  go.mod
  go.sum
\`\`\`

**internal/** is the enforced rule: code under \`example.com/shop/internal/\` can only be imported by packages inside \`example.com/shop/\`. Try importing it from another module and the compiler rejects it — a real visibility boundary, not a suggestion.

**cmd/** keeps main packages thin: parse flags, wire dependencies, call Run(). Logic lives in importable packages so it can be tested.`,
        ),
        code(
          "layout-code",
          "go",
          `// internal/cart/calc.go — package cart
package cart

func Total(items []int) int { /* ... */ }

// cmd/api/main.go — thin entry point
package main

import (
    "example.com/shop/internal/cart" // allowed: inside the module
)

func main() {
    // wire config, db, server; call cart.Total(...)
}`,
          "internal/ packages import freely inside the module — the boundary is enforced",
        ),
        question(
          "layout-q",
          "layout",
          "A separate module tries to import example.com/shop/internal/cart. Result?",
          {
            reject: "Compile error — internal/ is only importable within the parent tree",
            allow: "It works — internal is just a name",
            warn: "A deprecation warning",
          },
          "reject",
          "The compiler enforces internal/: only code rooted at example.com/shop (the parent of internal/) may import it. It's Go's private-package mechanism.",
        ),
        question(
          "layout-q2",
          "layout",
          "What's the purpose of keeping main packages in cmd/ thin?",
          {
            test: "Logic in importable packages can be unit-tested; main() can't be imported",
            speed: "It compiles faster",
            style: "It's required by the spec",
          },
          "test",
          "package main can't be imported by tests. Thin mains delegate to real packages, which tests import directly.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Starting a new Go project or onboarding to one",
      "Choosing where code should live (cmd/internal/pkg)",
      "Setting up editor tooling (gopls)",
    ],
    avoid: [
      "Module versioning and dependency security — go-modules topic",
      "Build/deploy flags and cross-compilation — go-build-deploy",
    ],
  },

  explain: {
    prompt: "Explain what internal/ does that pkg/ doesn't, and why cmd/ mains should stay thin.",
    modelAnswer:
      "internal/ is enforced by the compiler: packages under it can only be imported within the module tree — a real privacy boundary. pkg/ is pure convention for public code. cmd/ mains should stay thin because package main can't be imported by tests; keeping logic in importable packages makes it testable and reusable.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-tidy",
      "gomod",
      "After adding imports, the canonical command to sync go.mod/go.sum is…",
      {
        tidy: "go mod tidy",
        init: "go mod init",
        get: "go get .",
      },
      "tidy",
      "tidy reconciles requirements with actual imports — adds missing, drops unused.",
    ),
    reviewQuestion(
      "rq-gosum",
      "gomod",
      "go.sum's role is…",
      {
        hash: "Cryptographic hashes of dependency versions for reproducible builds",
        speed: "Caching downloads",
        version: "Storing the Go version",
      },
      "hash",
      "go.mod declares intent; go.sum proves integrity — commit both.",
    ),
    reviewQuestion(
      "rq-gopls",
      "gopls",
      "gopls provides…",
      {
        ide: "Autocomplete, navigation, refactoring, diagnostics in your editor",
        build: "Faster compilation",
        test: "Automatic test generation",
      },
      "ide",
      "gopls is the official Go language server — IDE features, not a build tool.",
    ),
    reviewQuestion(
      "rq-internal",
      "layout",
      "internal/ differs from pkg/ because…",
      {
        enforce: "The compiler blocks external imports of internal/ — pkg/ is convention only",
        public: "pkg/ is private, internal/ is public",
        speed: "internal/ compiles faster",
      },
      "enforce",
      "internal/ is a compiler-enforced visibility boundary; pkg/ is just a naming convention.",
    ),
    reviewQuestion(
      "rq-thinmain",
      "layout",
      "Why keep logic out of package main?",
      {
        test: "main can't be imported — logic in packages is testable and reusable",
        size: "Binaries get smaller",
        spec: "The spec requires it",
      },
      "test",
      "package main can't be imported by other packages or tests — thin mains delegate to real packages.",
    ),
  ],

  summary: [
    "The go command covers build/run/test/vet/fmt/mod — one binary, no Makefile needed.",
    "go.mod declares module path + Go version + requirements; go.sum pins hashes — commit both.",
    "gopls is the official language server for editor IDE features.",
    "Layout: cmd/ binaries, internal/ compiler-enforced private, pkg/ conventional public.",
    "internal/ can only be imported within its parent tree — a real boundary, not a suggestion.",
    "Keep mains thin: package main can't be imported or tested directly.",
    "go mod tidy reconciles go.mod/go.sum with your imports.",
  ],

  sources: [
    { label: "go.dev — Managing dependencies (modules)", url: "https://go.dev/doc/modules/managing-dependencies" },
    { label: "go.dev — Organizing a Go module", url: "https://go.dev/doc/modules/layout" },
    { label: "go.dev — gopls documentation", url: "https://go.dev/gopls" },
    { label: "pkg.go.dev — cmd/go", url: "https://pkg.go.dev/cmd/go" },
    { label: "go.dev — go mod tidy", url: "https://pkg.go.dev/cmd/go#hdr-Update_dependencies" },
  ],
};
