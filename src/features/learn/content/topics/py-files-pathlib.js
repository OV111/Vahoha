// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-files-pathlib",
  title: "Files and pathlib: reading, writing, paths",
  mystery: "A script built paths with f\"data/{user}/report.csv\". It worked on Linux, crashed on Windows with FileNotFoundError, and silently created 'C:\\\\data' on one machine. What single change fixes all three?",
  minutes: 30,
  lang: "python",
  requires: ["py-modules"],

  shortAnswer:
    "open() with a with block is the safe way to read/write files — it closes them even on errors. pathlib.Path replaces string path surgery with / joins, .name/.suffix/.stem properties and methods like read_text(), write_text(), mkdir(), glob() — and it's cross-platform by construction.",

  ideas: [
    { id: "with-closes", text: "with open(...) guarantees close() on exit — exceptions, returns and breaks included" },
    { id: "modes-matter", text: "'r'/'w'/'a' text modes vs 'rb'/'wb' binary; 'w' TRUNCATES — 'x' fails if the file exists" },
    { id: "pathlib-objects", text: "Path joins with /, never string concatenation — separators and '..' handled per-OS" },
    { id: "path-methods", text: "name/stem/suffix/parent/parts properties; exists/is_file/is_dir checks; mkdir/glob/iterdir methods" },
    { id: "read-write-helpers", text: "path.read_text()/write_text() are the 90% case; open() for line-by-line or binary" },
  ],

  misconceptions: [
    {
      id: "w-doesnt-truncate",
      belief: "open(path, 'w') appends to the file",
      correction: "'w' truncates to zero bytes before writing — it destroys existing content. Append mode is 'a'. 'x' is exclusive-create: fails if the file exists.",
    },
    {
      id: "string-paths",
      belief: "Building paths with f-strings and os.sep is fine",
      correction: "String paths break on separators, '..', trailing slashes and Windows vs POSIX. Path objects handle all of it and read better: Path('data') / user / 'report.csv'.",
    },
    {
      id: "manual-close",
      belief: "You must call f.close() yourself or data is lost",
      correction: "Writes flush on close; forgetting close loses buffered data. with open() handles it — and also closes on exceptions, which manual close often misses.",
    },
  ],

  sections: [
    {
      id: "with-open",
      title: "open() and the with block",
      simpler:
        "open() returns a file object; with open(...) as f borrows it and automatically closes it when the block ends — success or crash. That guarantee is why with is the only correct way to open files.",
      blocks: [
        {
          id: "with-1",
          type: "text",
          body: `\`open(path, mode)\` returns a file object — but files are finite resources (OS file descriptors). The \`with\` statement calls \`__enter__\` on entry and \`__exit__\` on exit, and file objects' \`__exit__\` closes the file:

\`\`\`python
with open("data.txt", "r", encoding="utf-8") as f:
    text = f.read()
# f is closed here — guaranteed, even if read() raised
\`\`\`

Modes: \`'r'\` read (default, fails if missing), \`'w'\` write+truncate, \`'a'\` append, \`'x'\` exclusive create, \`'+'\` read+write. Add \`'b'\` for binary (\`'rb'\`, \`'wb'\`). Always pass \`encoding="utf-8"\` for text — the platform default varies.

Reading: \`f.read()\` all, \`f.readline()\` one, \`for line in f\` iterate lazily (the memory-efficient way), \`f.readlines()\` list of lines.`,
        },
        {
          id: "with-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `with open("notes.txt", "w", encoding="utf-8") as f:
    f.write("line one\n")
    f.write("line two\n")
# closed automatically

with open("notes.txt", "r", encoding="utf-8") as f:
    for line in f:              # lazy: one line at a time
        print(line.strip())     # prints: line one / line two`,
        },
        {
          id: "with-modes",
          type: "compare",
          wrong: `with open("config.json", "w") as f:
    json.dump(settings, f)   # truncates config.json FIRST`,
          right: `with open("config.json.tmp", "w") as f:
    json.dump(settings, f)
# then os.replace(tmp, "config.json") — atomic-ish rename`,
          why: "'w' truncates immediately — a crash mid-write leaves a corrupt file. Write to a temp file and rename for crash safety.",
        },
        {
          id: "q-with",
          type: "question",
          ideaId: "with-closes",
          kind: "choice",
          prompt: "Why is `with open(...) as f` better than `f = open(...)` + `f.close()`?",
          options: [
            { id: "guaranteed", text: "close() runs even if an exception escapes the block" },
            { id: "faster", text: "It's faster" },
            { id: "required", text: "open() doesn't work without with" },
          ],
          answerId: "guaranteed",
          why: "__exit__ runs on every exit path — return, break, exception. Manual close is skipped on exceptions.",
          difficulty: 1,
        },
        {
          id: "q-mode-w",
          type: "question",
          ideaId: "modes-matter",
          kind: "find-bug",
          prompt: "AI wanted to APPEND a log line. What does this do?",
          code: `with open("app.log", "w") as f:
    f.write("new entry\n")`,
          options: [
            { id: "truncate", text: "Erases the whole log, then writes only 'new entry'" },
            { id: "append", text: "Appends to the end" },
            { id: "err", text: "PermissionError" },
          ],
          answerId: "truncate",
          why: "'w' truncates on open. For appending use 'a'; for fail-if-exists use 'x'.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "pathlib",
      title: "pathlib: paths as objects",
      simpler:
        "Stop concatenating path strings. Path('data') / 'reports' / 'q4.csv' builds a path object that knows its parts, joins with the right separator per OS, and has methods for everything you'd do with os.path.",
      blocks: [
        {
          id: "path-1",
          type: "text",
          body: `\`pathlib.Path\` represents filesystem paths as objects:

- Join with \`/\`: \`Path('data') / 'reports' / 'q4.csv'\` — never \`+ '/' +\`
- Properties: \`.name\` (q4.csv), \`.stem\` (q4), \`.suffix\` (.csv), \`.parent\`, \`.parts\`, \`.is_absolute()\`
- Checks: \`.exists()\`, \`.is_file()\`, \`.is_dir()\`
- Methods: \`.mkdir(parents=True, exist_ok=True)\`, \`.glob('*.csv')\`, \`.iterdir()\`, \`.read_text()\`, \`.write_text()\`, \`.unlink()\`, \`.rename()\`

\`Path.home()\`, \`Path.cwd()\` give anchor points. Two flavors: \`Path\` (OS-native) and \`PurePath\`/\`PurePosixPath\`/\`PureWindowsPath\` for path math without touching the filesystem.`,
        },
        {
          id: "path-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from pathlib import Path

p = Path("data") / "reports" / "2026" / "q4.csv"
print(p.name, p.stem, p.suffix)   # prints: q4.csv q4 .csv
print(p.parent)                   # prints: data/reports/2026

# the 90% file helpers:
text = p.read_text(encoding="utf-8")          # whole file as str
p.write_text("new", encoding="utf-8")         # overwrite

# iterate matching files lazily:
for f in Path("data").rglob("*.csv"):
    print(f)                                   # every .csv under data/`,
        },
        {
          id: "path-compare",
          type: "compare",
          wrong: `import os
path = "data" + "/" + user_id + "/report.csv"   # breaks: separators, '..', quoting`,
          right: `from pathlib import Path
path = Path("data") / user_id / "report.csv"   # correct per-OS, handles ..`,
          why: "Path objects build paths semantically — separators, '..', and quoting handled correctly on every OS.",
        },
        {
          id: "q-pathlib",
          type: "question",
          ideaId: "pathlib-objects",
          kind: "predict",
          prompt: "p = Path('data/reports/q4.csv'). p.suffix and p.stem are?",
          options: [
            { id: "ok", text: ".csv and q4" },
            { id: "full", text: "q4.csv and data/reports/q4" },
            { id: "err", text: "AttributeError" },
          ],
          answerId: "ok",
          why: ".suffix is the last extension, .stem is the filename without it.",
          difficulty: 1,
        },
        {
          id: "q-glob",
          type: "question",
          ideaId: "path-methods",
          kind: "choice",
          prompt: "You need every .py file under a directory tree, recursively. Best pathlib call?",
          options: [
            { id: "rglob", text: "Path(root).rglob('*.py')" },
            { id: "glob", text: "Path(root).glob('*.py')" },
            { id: "walk", text: "os.walk + manual join" },
          ],
          answerId: "rglob",
          why: "rglob('*.py') recurses; glob('*.py') is one level only (glob('**/*.py') also recurses).",
          difficulty: 1,
        },
      ],
    },
    {
      id: "file-ops",
      title: "Reading strategies and safe writes",
      simpler:
        "Choose how you read by size: read() for small files, iterate lines for big ones, read_bytes() for binary. For writes that must not corrupt on crash, write a temp file and rename.",
      blocks: [
        {
          id: "ops-1",
          type: "text",
          body: `Reading strategies:

- \`f.read()\` / \`path.read_text()\` — whole file as str; fine for small/medium files
- \`for line in f\` — lazy line iteration; THE way for huge files (constant memory)
- \`f.read(n)\` — read n bytes/chars at a time for chunked processing
- \`f.read_bytes()\` / \`read_text(encoding=...)\` — explicit binary/text

Safe writes: writing directly with 'w' truncates first — a crash mid-write leaves a corrupt file. The pattern: write to \`name.tmp\`, flush/close, then \`os.replace(tmp, name)\` (atomic on POSIX and Windows). For appends ('a') corruption is less catastrophic but partial lines still happen.`,
        },
        {
          id: "ops-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import os
from pathlib import Path

def atomic_write(path, data):
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(data, encoding="utf-8")
    os.replace(tmp, path)        # atomic rename — readers see old or new, never half

atomic_write(Path("config.json"), "{}")

# chunked read of a huge file:
with open("big.log", "rb") as f:
    while chunk := f.read(1024 * 1024):   # 1MB at a time
        process(chunk)`,
        },
        {
          id: "ops-enc",
          type: "text",
          body: `Encoding is not optional in production: \`open()\` without \`encoding=\` uses the platform default (cp1252 on Windows, often utf-8 elsewhere). A file written as utf-8 read as cp1252 produces mojibake or UnicodeDecodeError. Always pass \`encoding="utf-8"\` for text files — or better, let pathlib's \`read_text(encoding=...)\`/\`write_text(encoding=...)\` make it explicit.`,
        },
        {
          id: "q-atomic",
          type: "question",
          ideaId: "modes-matter",
          kind: "choice",
          prompt: "Why write to a temp file then os.replace() instead of writing in place?",
          options: [
            { id: "atomic", text: "Readers see either the old or new file — never a half-written one" },
            { id: "faster", text: "It's faster" },
            { id: "required", text: "Windows requires it" },
          ],
          answerId: "atomic",
          why: "os.replace is atomic on modern filesystems — the rename either happens fully or not at all, so concurrent readers never see a torn file.",
          difficulty: 2,
        },
        {
          id: "q-encoding",
          type: "question",
          ideaId: "read-write-helpers",
          kind: "find-bug",
          prompt: "AI read a utf-8 CSV on a Windows machine and got mojibake. What's missing?",
          code: `with open("data.csv") as f:
    rows = f.read()`,
          options: [
            { id: "encoding", text: "encoding='utf-8' — platform default isn't utf-8 everywhere" },
            { id: "binary", text: "It should open in 'rb' mode" },
            { id: "newline", text: "It needs newline=''" },
          ],
          answerId: "encoding",
          why: "open() defaults to the platform encoding (cp1252 on Windows). Explicit encoding='utf-8' makes behavior identical everywhere.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "with open(...) for every file read/write — never bare open()",
      "for line in f for large files; read()/read_text() for small ones",
      "pathlib.Path with / joins and .name/.suffix/.parent for all path handling",
      "encoding='utf-8' explicitly on every text open",
      "tmp-file + os.replace for writes that must not corrupt on crash",
    ],
    avoid: [
      "f-string path concatenation — use Path / joins",
      "open(path, 'w') when you mean append ('a') or create-only ('x')",
      "read() on files larger than memory — iterate lines or chunks",
      "Relying on platform-default encoding",
    ],
  },

  explain: {
    prompt: "Explain why `with open()` is mandatory, how pathlib.Path differs from string paths, and the safe-write pattern.",
    modelAnswer:
      "with open() uses the context manager protocol: __enter__ opens the file and __exit__ closes it on EVERY exit path — return, break, or exception — so file descriptors never leak and buffered writes always flush. pathlib.Path replaces error-prone string surgery: Path('data') / name builds paths with correct per-OS separators, handles '..' and quoting, and exposes .name/.stem/.suffix/.parent plus methods like read_text(), write_text(), mkdir(), glob(). For writes that must survive crashes, write to a temp file and os.replace() it into place — the rename is atomic so readers see old-or-new, never a torn file. Always pass encoding='utf-8' explicitly since platform defaults differ.",
  },

  reviewQuestions: [
    {
      id: "r-with",
      ideaId: "with-closes",
      kind: "choice",
      prompt: "What guarantees a file closes with `with open(...) as f`?",
      options: [
        { id: "exit", text: "__exit__ runs on every exit path including exceptions" },
        { id: "gc", text: "Garbage collection" },
        { id: "flush", text: "The write flushes automatically" },
      ],
      answerId: "exit",
      why: "The with statement calls __exit__ on all paths — that's the guarantee manual close() lacks.",
      difficulty: 1,
    },
    {
      id: "r-mode",
      ideaId: "modes-matter",
      kind: "choice",
      prompt: "open(path, 'x') does what?",
      options: [
        { id: "exclusive", text: "Creates the file, failing if it already exists" },
        { id: "append", text: "Appends" },
        { id: "truncate", text: "Truncates" },
      ],
      answerId: "exclusive",
      why: "'x' is exclusive creation — FileExistsError if present. 'w' truncates, 'a' appends.",
      difficulty: 1,
    },
    {
      id: "r-pathlib",
      ideaId: "pathlib-objects",
      kind: "predict",
      prompt: "Path('a/b/c.txt').parent.name =",
      options: [
        { id: "b", text: "'b'" },
        { id: "a", text: "'a'" },
        { id: "c", text: "'c.txt'" },
      ],
      answerId: "b",
      why: ".parent is 'a/b'; its .name is 'b'.",
      difficulty: 1,
    },
    {
      id: "r-encoding",
      ideaId: "read-write-helpers",
      kind: "choice",
      prompt: "The safest default for text file encoding in cross-platform code:",
      options: [
        { id: "utf8", text: "Always pass encoding='utf-8' explicitly" },
        { id: "default", text: "Rely on the platform default" },
        { id: "ascii", text: "encoding='ascii'" },
      ],
      answerId: "utf8",
      why: "Platform defaults differ (cp1252 on Windows); explicit utf-8 is deterministic.",
      difficulty: 1,
    },
  ],

  summary: [
    "with open() guarantees close on every path — always use it",
    "Modes: r/w/a/x and b suffix; 'w' truncates, 'a' appends, 'x' fails if exists",
    "pathlib.Path with / joins beats string concatenation; has name/stem/suffix/mkdir/glob",
    "Iterate lines for big files; read()/read_text() for small",
    "encoding='utf-8' explicitly; tmp+os.replace for crash-safe writes",
  ],

  sources: [
    { label: "Python docs: Input and Output — Reading and Writing Files", url: "https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files" },
    { label: "Python docs: pathlib — Object-oriented filesystem paths", url: "https://docs.python.org/3/library/pathlib.html" },
    { label: "Real Python: Python Pathlib Module: Taming the File System", url: "https://realpython.com/python-pathlib/" },
    { label: "PEP 519 — A Context Manager for pathlib", url: "https://peps.python.org/pep-0519/" },
  ],
};
