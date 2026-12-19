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
  topicId: "go-stdlib-design",
  title: "Standard library design: batteries included, io, bufio, embed",
  mystery:
    "A Go service needs to read a compressed file, write logs, and serve embedded HTML — all with zero external dependencies. The standard library handles it. Why does Go ship so much in the box?",
  minutes: 15,
  lang: "go",
  requires: ["go-interfaces", "go-small-interfaces"],

  shortAnswer:
    "Go's standard library is famously comprehensive — 'batteries included' covers HTTP, JSON, testing, concurrency, compression. Design follows interface-driven principles (io.Reader/Writer), bufio adds buffering, and go:embed bakes files into binaries.",

  ideas: [
    { id: "batteries", text: "Batteries included — net/http, encoding/json, testing, compress/* all in stdlib" },
    { id: "iface-design", text: "Interface-driven design — io.Reader/Writer as universal abstractions" },
    { id: "io-utils", text: "io package: Copy, ReadAll, MultiReader/Writer, LimitReader, Discard" },
    { id: "bufio", text: "bufio buffers small reads/writes into chunks — fewer syscalls, must Flush writers" },
    { id: "go-embed", text: "go:embed bakes files into binary at compile time — single-file deployment" },
    { id: "compress", text: "compress/gzip, compress/zlib, compress/flate — streaming compression in stdlib" },
  ],

  misconceptions: [
    {
      id: "need-deps",
      belief: "You need external packages for common tasks",
      correction: "Go stdlib covers HTTP, JSON, compression, crypto, testing — check stdlib first before adding deps.",
    },
    {
      id: "embed-runtime",
      belief: "go:embed loads files at runtime",
      correction: "Files embed at COMPILE time — binary is self-contained but changes need rebuild.",
    },
    {
      id: "bufio-auto",
      belief: "bufio flushes automatically",
      correction: "bufio.Writer needs explicit Flush() — data sits in buffer until flushed or full.",
    },
    {
      id: "readall-ok",
      belief: "io.ReadAll is fine for any size",
      correction: "ReadAll loads everything into memory — for large files/network, use io.Copy streaming.",
    },
  ],

  sections: [
    {
      id: "batteries",
      title: "Batteries included: what's in the box",
      simpler:
        "Go's standard library is a fully-stocked kitchen — HTTP server, JSON parser, compression, crypto, testing — you rarely need to shop externally for basics.",
      blocks: [
        text(
          "bat-1",
          `**Go's philosophy**: the standard library should cover common needs — 'batteries included'.

**What's included**:
- \`net/http\` — HTTP server AND client
- \`encoding/json\`, \`encoding/xml\`, \`encoding/gob\` — serialization
- \`compress/gzip\`, \`compress/zlib\`, \`compress/flate\` — compression
- \`crypto/*\` — TLS, hashes, encryption
- \`testing\` — test framework
- \`database/sql\` — SQL interface
- \`html/template\`, \`text/template\` — templating
- \`log/slog\` — structured logging (Go 1.21+)
- \`embed\` — file embedding

**When to use external**: web frameworks (routing sugar), ORMs, specific protocols. But the core is always stdlib.

**Interface-driven design**: stdlib packages accept io.Reader/io.Writer — your code works with any implementation. This is why \`http.Get\` returns a Body that's an io.ReadCloser — you can wrap it, compress it, buffer it.`,
        ),
        code(
          "bat-code",
          "go",
          `package main

import (
    "compress/gzip"
    "encoding/json"
    "fmt"
    "net/http"
)

func main() {
    // HTTP client — stdlib
    resp, _ := http.Get("https://api.example.com/data")
    defer resp.Body.Close()

    // JSON decode — stdlib
    var data map[string]any
    json.NewDecoder(resp.Body).Decode(&data)

    // gzip — stdlib
    gz, _ := gzip.NewReader(resp.Body)
    defer gz.Close()
}`,
          "HTTP + JSON + gzip all in stdlib — no external deps needed",
        ),
        question(
          "batteries-q",
          "batteries",
          "Go's 'batteries included' means…",
          {
            stdlib: "net/http, json, testing, compression all ship in standard library",
            few: "Minimal stdlib",
            deps: "Must install everything",
          },
          "stdlib",
          "Go ships comprehensive stdlib — HTTP, JSON, compression, crypto, testing. Check stdlib before adding dependencies.",
        ),
        question(
          "check-q",
          "batteries",
          "Before adding an external dependency for JSON parsing, you should…",
          {
            stdlib: "Check encoding/json first — it's in stdlib",
            install: "Install a JSON library",
            custom: "Write your own",
          },
          "stdlib",
          "encoding/json handles most JSON needs — stdlib first, external only for specific features (JSON5, streaming, etc.).",
        ),
      ],
    },
    {
      id: "io-bufio",
      title: "io utilities and bufio buffering",
      simpler:
        "io is the universal plumbing — Reader/Writer interfaces everything connects through. bufio is a bucket that fills before pouring — batches small operations into efficient chunks.",
      blocks: [
        text(
          "io-1",
          `**io package** — universal I/O abstractions:

\`\`\`go
io.Copy(dst Writer, src Reader)      // stream — constant memory
io.ReadAll(r Reader) []byte          // everything at once (careful!)
io.MultiReader(r1, r2) Reader        // concatenate
io.MultiWriter(w1, w2) Writer        // tee — write to both
io.LimitReader(r, n) Reader          // max n bytes
io.Discard                            // throwaway writer
\`\`\`\n
**bufio** — buffered I/O:

\`\`\`go
r := bufio.NewReader(file)   // batches small reads
w := bufio.NewWriter(file)   // batches small writes
w.Flush()                     // MUST flush — sends buffered data
\`\`\`

bufio.Reader reads ahead in chunks — thousands of tiny reads become few large ones. bufio.Writer accumulates writes — Flush() sends them.

**Scanner pattern**: \`bufio.Scanner\` reads line by line — common for parsing:

\`\`\`go
scanner := bufio.NewScanner(file)
for scanner.Scan() {
    line := scanner.Text()
}
if err := scanner.Err(); err != nil { ... }
\`\`\``,
        ),
        code(
          "io-code",
          "go",
          `package main

import (
    "bufio"
    "fmt"
    "io"
    "os"
    "strings"
)

func main() {
    // io.Copy — stream without loading all
    n, _ := io.Copy(io.Discard, strings.NewReader("hello"))
    fmt.Println(n) // 5

    // bufio.Scanner — line by line
    scanner := bufio.NewScanner(strings.NewReader("line1\\nline2\\n"))
    for scanner.Scan() {
        fmt.Println(scanner.Text())
    }

    // bufio.Writer — batch writes
    w := bufio.NewWriter(os.Stdout)
    fmt.Fprintln(w, "buffered")
    w.Flush() // must flush!
}`,
          "io.Copy streams; bufio.Scanner reads lines; bufio.Writer needs Flush",
        ),
        question(
          "bufio-q",
          "bufio",
          "bufio.Writer requires what before data is sent?",
          {
            flush: "Flush() — buffered data sits until flushed or buffer fills",
            close: "Close()",
            nothing: "Nothing — automatic",
          },
          "flush",
          "bufio.Writer accumulates writes — Flush() sends them. Forgetting Flush means data never written (common bug).",
        ),
        question(
          "io-q",
          "io-utils",
          "io.Copy is preferred over io.ReadAll for large files because…",
          {
            stream: "It streams in fixed buffer — constant memory regardless of size",
            fast: "It's faster",
            simple: "Simpler",
          },
          "stream",
          "io.Copy uses ~32KB buffer — works for any size without loading all into memory. ReadAll loads everything.",
        ),
        realCase(
          "bufio-forget",
          "The log file that was always empty",
          "A service wrote logs via bufio.Writer but never called Flush — the log file stayed empty until process exit.",
          "No logs written during runtime — debugging production issues was impossible.",
          "bufio.Writer buffers data — without Flush(), nothing reaches the file.",
          "Added defer w.Flush() after creating writer — logs now written immediately on buffer fill or function return.",
        ),
      ],
    },
    {
      id: "embed",
      title: "go:embed: files in the binary",
      simpler:
        "go:embed is packing a lunchbox — you put files in at compile time, and the binary carries them everywhere. No external files needed at runtime.",
      blocks: [
        text(
          "embed-1",
          `**go:embed** (Go 1.16+): embeds files/directories into the binary at compile time.

\`\`\`go
import "embed"

//go:embed hello.txt
var hello string        // file contents as string

//go:embed logo.png
var logo []byte         // as bytes

//go:embed templates/*
var templates embed.FS  // filesystem
\`\`\`

**Types**: string (text files), []byte (binary), embed.FS (multiple files — implements fs.FS).

**Usage**: \`templates.ReadFile("templates/index.html")\`, \`http.FS(templates)\` for file server.

**Compile-time**: files baked into binary — change requires rebuild. Binary is self-contained — deploy anywhere, no external files.

**Restrictions**: can't embed files outside module, can't embed .gitignore'd files (unless //go:embed with explicit pattern), patterns support * and **.`,
        ),
        code(
          "embed-code",
          "go",
          `package main

import (
    "embed"
    "fmt"
    "net/http"
)

//go:embed static/*
var static embed.FS

func main() {
    // Serve embedded files
    http.Handle("/static/", http.StripPrefix("/static/",
        http.FileServer(http.FS(static))))

    // Or read directly
    data, _ := static.ReadFile("static/index.html")
    fmt.Println(string(data))
}`,
          "go:embed bakes files into binary — deploy single executable anywhere",
        ),
        question(
          "embed-q",
          "go-embed",
          "go:embed embeds files at…",
          {
            compile: "Compile time — binary contains files, no runtime disk reads",
            runtime: "Runtime — reads from disk",
            startup: "Startup only",
          },
          "compile",
          "//go:embed is compile-time — files baked into binary. Self-contained deployment, but changes require rebuild.",
        ),
        question(
          "embed-q2",
          "go-embed",
          "embed.FS is used for…",
          {
            multiple: "Multiple files — implements fs.FS for ReadFile, http.FS, etc.",
            single: "Single files only",
            strings: "Only strings",
          },
          "multiple",
          "embed.FS holds multiple embedded files — ReadFile, Open, http.FS(fileServer) all work with it.",
        ),
        realCase(
          "embed-deploy",
          "The deployment that forgot the HTML files",
          "A Go service served HTML templates from disk — worked in dev, failed in production container.",
          "404s on all pages — templates weren't copied into the Docker image.",
          "External file dependencies — deployment forgot to include template files.",
          "Switched to go:embed — templates baked into binary, single-file deployment works everywhere.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Common tasks — check stdlib first (HTTP, JSON, compression, crypto)",
      "Streaming I/O — io.Copy for large data, io.ReadAll for small",
      "Buffered I/O — bufio for files/network with many small operations",
      "Self-contained binaries — go:embed for assets/templates",
      "Line-by-line parsing — bufio.Scanner",
    ],
    avoid: [
      "io.ReadAll on unbounded input — memory risk",
      "bufio.Writer without Flush — data loss",
      "External deps when stdlib suffices",
      "Embedding huge files — increases binary size",
    ],
  },

  explain: {
    prompt: "Explain go:embed and when it's better than external files.",
    modelAnswer:
      "go:embed bakes files into the binary at compile time — templates, static assets, configs become part of the executable. Better than external files for single-binary deployment (containers, CLI tools, air-gapped environments) — no missing file issues, atomic updates with the binary. Trade-off: changes require rebuild, and binary size grows.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-batteries",
      "batteries",
      "Go stdlib includes…",
      {
        comprehensive: "HTTP, JSON, compression, crypto, testing — most common needs",
        minimal: "Minimal set",
        none: "Nothing useful",
      },
      "comprehensive",
      "Batteries included — net/http, encoding/json, compress/*, crypto/*, testing all in stdlib.",
    ),
    reviewQuestion(
      "rq-io",
      "io-utils",
      "io.Copy is preferred for large data because…",
      {
        stream: "Streams in fixed buffer — constant memory",
        fast: "Faster",
        simple: "Simpler",
      },
      "stream",
      "io.Copy uses ~32KB buffer — works for any size without loading all into memory.",
    ),
    reviewQuestion(
      "rq-bufio",
      "bufio",
      "bufio.Writer requires…",
      {
        flush: "Flush() to send buffered data — forgetting loses data",
        close: "Close()",
        auto: "Automatic flush",
      },
      "flush",
      "bufio batches writes — Flush() sends them. Without it, data sits in buffer until full or process exits.",
    ),
    reviewQuestion(
      "rq-embed",
      "go-embed",
      "go:embed works at…",
      {
        compile: "Compile time — files baked into binary",
        runtime: "Runtime",
        startup: "Startup",
      },
      "compile",
      "//go:embed is compile-time — self-contained binaries, but changes need rebuild.",
    ),
    reviewQuestion(
      "rq-iface",
      "iface-design",
      "Interface-driven stdlib design means…",
      {
        reader: "Packages accept io.Reader/Writer — work with any implementation",
        concrete: "Concrete types only",
        any: "Uses interface{} everywhere",
      },
      "reader",
      "Stdlib functions take io.Reader/Writer — your code works with files, network, buffers interchangeably.",
    ),
    reviewQuestion(
      "rq-scanner",
      "bufio",
      "bufio.Scanner is for…",
      {
        lines: "Line-by-line reading — tokenizes input efficiently",
        bytes: "Byte-by-byte",
        files: "File operations",
      },
      "lines",
      "bufio.Scanner reads tokens (default: lines) — common for parsing files, network streams.",
    ),
  ],

  summary: [
    "Batteries included — HTTP, JSON, compression, crypto, testing in stdlib.",
    "Interface-driven design — io.Reader/Writer as universal abstractions.",
    "io.Copy streams constant memory; io.ReadAll loads all (small data only).",
    "bufio buffers I/O — Writer needs explicit Flush().",
    "bufio.Scanner reads line-by-line — parsing pattern.",
    "go:embed bakes files into binary at compile time — self-contained deploys.",
    "embed.FS for multiple files — ReadFile, http.FS compatible.",
    "Check stdlib before adding dependencies.",
  ],

  sources: [
    { label: "go.dev — Standard library tour", url: "https://go.dev/tour/welcome/1" },
    { label: "pkg.go.dev — io package", url: "https://pkg.go.dev/io" },
    { label: "pkg.go.dev — bufio package", url: "https://pkg.go.dev/bufio" },
    { label: "pkg.go.dev — embed package", url: "https://pkg.go.dev/embed" },
    { label: "go.dev — Effective Go", url: "https://go.dev/doc/effective_go" },
  ],
};
