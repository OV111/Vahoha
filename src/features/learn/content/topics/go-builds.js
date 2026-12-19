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
  topicId: "go-builds",
  title: "Production builds: flags, static binaries, Docker, cross-compilation",
  mystery:
    "Your Go binary is 50MB with debug symbols and needs glibc — crashes on Alpine. One env var (CGO_ENABLED=0) and two flags (-ldflags, -trimpath) make it 15MB, fully static, and reproducible. How does Go build for anywhere?",
  minutes: 15,
  lang: "go",
  requires: ["go-modules", "go-toolchain"],

  shortAnswer:
    "Production builds: -ldflags='-s -w' strips symbols, CGO_ENABLED=0 makes static binaries, -trimpath for reproducibility, GOOS/GOARCH cross-compiles without Docker, multi-stage Docker builds copy only the binary to minimal images.",

  ideas: [
    { id: "ldflags", text: "go build -ldflags='-s -w' strips symbol table and DWARF — smaller binary" },
    { id: "cgo", text: "CGO_ENABLED=0 = pure Go static binary — no libc, runs anywhere" },
    { id: "trimpath", text: "-trimpath removes filesystem paths — reproducible builds" },
    { id: "cross-compile", text: "GOOS/GOARCH cross-compiles — build Linux on Mac/Windows without Docker" },
    { id: "multi-stage", text: "Multi-stage Docker: compile in builder, copy binary to distroless — ~20MB images" },
    { id: "build-info", text: "go version -m shows build info — module versions, build flags, VCS revision" },
  ],

  misconceptions: [
    {
      id: "default-prod",
      belief: "go build produces production-ready binaries",
      correction: "Default includes symbols and CGO deps — use -ldflags='-s -w', CGO_ENABLED=0, -trimpath for production.",
    },
    {
      id: "docker-compile",
      belief: "You need Docker to cross-compile Go",
      correction: "Go cross-compiles natively — GOOS/GOARCH env vars target any platform. No Docker needed.",
    },
    {
      id: "fat-image",
      belief: "Docker images should include Go toolchain",
      correction: "Multi-stage builds copy only binary to minimal base — toolchain stays in builder stage.",
    },
    {
      id: "cgo-needed",
      belief: "CGO is required for Go",
      correction: "CGO_ENABLED=0 disables C interop — pure Go, fully static. Most apps don't need CGO.",
    },
  ],

  sections: [
    {
      id: "flags",
      title: "Build flags for production",
      simpler:
        "go build flags are packing instructions — -ldflags strips the 'assembly labels', CGO_ENABLED=0 removes C dependencies, -trimpath makes it reproducible.",
      blocks: [
        text(
          "flags-1",
          `**Production build command**:

\`\`\`bash
CGO_ENABLED=0 go build \\
  -ldflags="-s -w" \\
  -trimpath \\
  -o myapp .
\`\`\`

**Flags explained**:
- \`-ldflags="-s -w"\` — strip symbol table (-s) and DWARF debug info (-w) — smaller binary, harder to reverse-engineer
- \`-trimpath\` — remove filesystem paths from binary — reproducible builds (same source = same binary)
- \`CGO_ENABLED=0\` — pure Go, no C library dependency — static binary runs anywhere

**go version -m**: shows build info — module versions, build flags, VCS revision:

\`\`\`bash
go version -m myapp
# shows: go1.22, module deps, build settings, vcs.revision
\`\`\`

**Build info**: embedded automatically — useful for debugging 'which version is this?'`,
        ),
        code(
          "flags-code",
          "bash",
          `# Development build — symbols, debug info
go build -o myapp .

# Production build — stripped, static, reproducible
CGO_ENABLED=0 go build \\
  -ldflags="-s -w" \\
  -trimpath \\
  -o myapp .

# Check what's in the binary
go version -m myapp
file myapp  # 'statically linked' if CGO_ENABLED=0

# Size comparison
ls -lh myapp  # dev ~50MB, prod ~15MB`,
          "Production flags strip symbols, remove paths, disable CGO",
        ),
        question(
          "ldflags-q",
          "ldflags",
          "-ldflags='-s -w' does what?",
          {
            strip: "Strips symbol table and DWARF debug info — smaller binary",
            speed: "Faster execution",
            compress: "Compresses",
          },
          "strip",
          "-s strips symbol table, -w strips DWARF debug info — smaller binary, less reverse-engineering surface.",
        ),
        question(
          "cgo-q",
          "cgo",
          "CGO_ENABLED=0 produces…",
          {
            static: "Static binary — no libc dependency, runs anywhere",
            fast: "Faster binary",
            small: "Smaller source",
          },
          "static",
          "CGO_ENABLED=0 = pure Go — no C library dependency. Static binary runs on Alpine, distroless, scratch.",
        ),
      ],
    },
    {
      id: "cross-docker",
      title: "Cross-compilation and multi-stage Docker",
      simpler:
        "Cross-compilation is like mailing a package — GOOS/GOARCH tells Go which country's format to use. Multi-stage Docker is packing only the essentials — compile in the big workshop, ship just the product.",
      blocks: [
        text(
          "cross-1",
          `**Cross-compilation**: Go compiles to any platform without Docker:

\`\`\`bash
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -o myapp-linux
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -o myapp-arm64  # Graviton, RPi
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -o myapp.exe
GOOS=darwin GOARCH=arm64 CGO_ENABLED=0 go build -o myapp-mac
\`\`\`

CGO_ENABLED=0 required — no C toolchain for target needed.

**Multi-stage Dockerfile**:

\`\`\`dockerfile
FROM golang:1.22 AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -trimpath -o myapp .

FROM gcr.io/distroless/static-debian12
COPY --from=builder /app/myapp /myapp
ENTRYPOINT ["/myapp"]
\`\`\`

Builder stage has toolchain; final stage gets only binary — ~20MB vs ~900MB.`,
        ),
        code(
          "cross-code",
          "bash",
          `# Cross-compile for multiple platforms
for platform in linux/amd64 linux/arm64 darwin/arm64 windows/amd64; do
  GOOS=\${platform%/*} GOARCH=\${platform#*/} CGO_ENABLED=0 \\
    go build -ldflags="-s -w" -o myapp-\${platform%/*}-\${platform#*/} .
done

# Docker multi-stage — builder compiles, distroless ships binary only
# Final image: ~20MB, no shell, minimal attack surface`,
          "GOOS/GOARCH cross-compiles natively; multi-stage Docker for minimal images",
        ),
        question(
          "cross-q",
          "cross-compile",
          "How do you build a Linux ARM64 binary on Mac?",
          {
            goos: "GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build — no Docker",
            docker: "Must use Docker",
            vm: "Need Linux VM",
          },
          "goos",
          "Go cross-compiles natively — GOOS/GOARCH env vars. CGO_ENABLED=0 avoids needing C toolchain for target.",
        ),
        question(
          "docker-q",
          "multi-stage",
          "Multi-stage Docker builds…",
          {
            minimal: "Compile in builder, copy only binary to minimal base — ~20MB images",
            faster: "Faster compilation",
            secure: "More secure code",
          },
          "minimal",
          "Builder has toolchain; runtime gets only binary — tiny images, small attack surface, fast pulls.",
        ),
        realCase(
          "docker-size",
          "The 900MB container that wouldn't start",
          "A Go service's Docker image was 900MB — included full Go toolchain and CGO deps.",
          "Container startup took 30s; image exceeded registry limits.",
          "Single-stage Dockerfile copied entire build environment.",
          "Multi-stage: CGO_ENABLED=0 compile in builder, copy binary to distroless — 20MB, <1s startup.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every production build — -ldflags, CGO_ENABLED=0, -trimpath",
      "Cross-compilation — GOOS/GOARCH for any platform",
      "Minimal Docker images — multi-stage, distroless base",
      "Reproducible builds — -trimpath removes paths",
      "Debugging deploys — go version -m for build info",
    ],
    avoid: [
      "Default go build for production — includes symbols, CGO deps",
      "Docker for cross-compilation — GOOS/GOARCH is native",
      "Single-stage Docker with toolchain — massive images",
      "CGO_ENABLED=1 without need — adds libc dependency",
    ],
  },

  explain: {
    prompt: "Explain multi-stage Docker builds and why they matter for Go.",
    modelAnswer:
      "Multi-stage Docker builds compile in a builder stage (with Go toolchain) then copy only the binary to a minimal runtime stage (distroless/alpine). The final image contains just the executable — ~20MB vs ~900MB. Combined with CGO_ENABLED=0, the binary is fully static — runs anywhere. This means faster pulls, smaller attack surface, faster startups, and no toolchain in production.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-ldflags",
      "ldflags",
      "-ldflags='-s -w' strips…",
      {
        symbols: "Symbol table and DWARF debug info",
        code: "Code",
        imports: "Imports",
      },
      "symbols",
      "-s strips symbols, -w strips DWARF — smaller binary, less reverse-engineering.",
    ),
    reviewQuestion(
      "rq-cgo",
      "cgo",
      "CGO_ENABLED=0 produces…",
      {
        static: "Static binary — no libc, runs anywhere",
        fast: "Faster",
        small: "Smaller source",
      },
      "static",
      "Pure Go — no C library dependency. Static binary works on Alpine, distroless, scratch.",
    ),
    reviewQuestion(
      "rq-trimpath",
      "trimpath",
      "-trimpath does what?",
      {
        paths: "Removes filesystem paths — reproducible builds",
        compress: "Compresses",
        strip: "Strips symbols",
      },
      "paths",
      "-trimpath removes local paths — same source builds identical binary everywhere.",
    ),
    reviewQuestion(
      "rq-cross",
      "cross-compile",
      "Cross-compilation uses…",
      {
        goos: "GOOS/GOARCH env vars — no Docker needed",
        docker: "Docker",
        vm: "VM",
      },
      "goos",
      "GOOS=linux GOARCH=arm64 go build — Go compiles for any platform natively.",
    ),
    reviewQuestion(
      "rq-docker",
      "multi-stage",
      "Multi-stage Docker builds…",
      {
        minimal: "Copy only binary to minimal base — ~20MB images",
        faster: "Faster compile",
        secure: "Secure code",
      },
      "minimal",
      "Builder compiles, runtime gets only binary — tiny images, small attack surface.",
    ),
    reviewQuestion(
      "rq-version",
      "build-info",
      "go version -m shows…",
      {
        info: "Build info — module versions, flags, VCS revision",
        size: "Binary size",
        deps: "Dependencies only",
      },
      "info",
      "Build info embedded in binary — shows Go version, deps, build flags, git commit.",
    ),
  ],

  summary: [
    "go build -ldflags='-s -w' strips symbols; -trimpath for reproducible builds.",
    "CGO_ENABLED=0 = static binary — runs on Alpine/distroless/scratch.",
    "GOOS/GOARCH cross-compiles without Docker — any platform.",
    "Multi-stage Docker: compile in builder, copy binary to distroless — ~20MB.",
    "go version -m shows build info — versions, flags, VCS revision.",
    "-trimpath removes paths — same source = same binary.",
    "Distroless base — no shell, minimal attack surface.",
    "CGO_ENABLED=1 adds libc dependency — avoid unless needed.",
  ],

  sources: [
    { label: "go.dev — Build flags", url: "https://pkg.go.dev/cmd/go#hdr-Build_constraints" },
    { label: "go.dev — Cross-compilation", url: "https://go.dev/doc/install/source#environment" },
    { label: "go.dev — Debugging Go binaries", url: "https://go.dev/doc/gdb" },
    { label: "github.com/GoogleContainerTools/distroless", url: "https://github.com/GoogleContainerTools/distroless" },
    { label: "go.dev — Build info", url: "https://go.dev/doc/go1.18#go-version-m" },
  ],
};
