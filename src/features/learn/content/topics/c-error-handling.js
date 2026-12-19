import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

const jsModel = (id, caption, source, output) => ({
  id,
  type: "code",
  lang: "js",
  runnable: true,
  caption,
  source,
  output,
});

export default {
  topicId: "c-error-handling",
  title: "C error handling: return values, errno, and goto cleanup",
  mystery:
    "A function opens three files and allocates two buffers. On the third fopen it fails — two files are open and two buffers are allocated. The 'return -1' that follows leaks all four. C has no exceptions and no finally — so how does production C clean up on every failure path?",
  minutes: 30,
  lang: "c",
  requires: ["c-file-io", "c-malloc"],

  shortAnswer:
    "C reports errors through return values and errno — there are no exceptions. Conventions: 0/-1 for status, NULL for pointers, -1 for ssize_t. perror/strerror translate errno into messages. The cleanup problem is solved with goto: a single err label frees everything acquired, and every failure jumps there. Result-type patterns (struct { int err; T value; }) carry errors and values together when -1 isn't expressive enough.",

  ideas: [
    { id: "return-conventions", text: "0 success / -1 failure for int, NULL for pointers, -1 for ssize_t — check every return" },
    { id: "errno-strerror", text: "errno holds the error code; strerror(errno) gives the message, perror prints 'prefix: message'" },
    { id: "goto-cleanup", text: "goto err with a single cleanup label frees all acquired resources on any failure path" },
    { id: "check-everything", text: "Every fallible call needs a check — unchecked errors compound into corruption" },
    { id: "result-type", text: "When -1 isn't enough, return a struct carrying both error and value — the result-type pattern" },
  ],

  misconceptions: [
    {
      id: "exceptions",
      belief: "C has try/catch for errors like other languages",
      correction: "C has no exceptions — errors are return values and errno. You must check every call yourself.",
    },
    {
      id: "goto-bad",
      belief: "goto is always bad practice",
      correction: "goto for cleanup (jumping forward to a single err label) is the idiomatic C error pattern — it's goto used well that's rare.",
    },
    {
      id: "check-some",
      belief: "You only need to check important calls",
      correction: "Every fallible call needs a check — fopen, malloc, read, write. Unchecked errors become corruption far from the cause.",
    },
    {
      id: "errno-enough",
      belief: "errno alone tells you what went wrong",
      correction: "errno only covers system/library calls that set it — your own functions signal errors through return values you define.",
    },
    {
      id: "cleanup-later",
      belief: "You can clean up at the end regardless of errors",
      correction: "Early returns skip the end — every exit path needs the cleanup, which is exactly what goto err solves.",
    },
  ],

  sections: [
    {
      id: "conventions",
      title: "Return-value conventions",
      simpler: "C functions report failure the way a smoke detector reports fire — with a specific signal you must check. 0 means 'all good', -1 means 'something failed', NULL means 'no pointer to give you'.",
      blocks: [
        text(
          "conv-text",
          "The conventions: int functions return 0 on success, -1 on failure (POSIX), or a positive count/size. Pointer functions return NULL on failure. ssize_t (read/write) returns -1 on error, byte count otherwise — and can return short counts without error. FILE* functions return NULL/EOF. The caller MUST check — C won't throw, won't warn at runtime, won't retry. Your own functions should follow the same convention and document what -1/NULL means.",
        ),
        code(
          "conv-code",
          "c",
          `ssize_t n = read(fd, buf, sizeof(buf));
if (n < 0) {              /* real error — check errno */
    perror("read");
    return -1;
}
if (n == 0) { /* clean EOF */ }
/* n > 0: got n bytes — may be short, that's normal */

FILE *f = fopen(path, "r");
if (f == NULL) {          /* NULL = failure */
    fprintf(stderr, "cannot open %s: %s\\n", path, strerror(errno));
    return -1;
}`,
          "The checks every call needs",
        ),
        jsModel(
          "conv-model",
          "Return conventions as a contract",
          `// Model: functions return {ok, value} or {ok:false, err}.
function openFile(path) {
  if (!path) return { ok: false, err: "ENOENT" };
  return { ok: true, value: "fd-3" };
}
function readFile(f) {
  if (!f.ok) return { ok: false, err: "EBADF" };  // can't read a failed open
  return { ok: true, value: 4096 };
}
const f = openFile(null);
console.log(["open:", JSON.stringify(f)].join(" "));
const r = readFile(f);
console.log(["read after failed open:", JSON.stringify(r)].join(" "));`,
          ["open: {\"ok\":false,\"err\":\"ENOENT\"}", "read after failed open: {\"ok\":false,\"err\":\"EBADF\"}"],
        ),
        question(
          "q-retval",
          "return-conventions",
          "A POSIX function returns -1. This means…",
          { eof: "End of file", fail: "Failure — check errno for the reason", zero: "Read 0 bytes", retry: "Try again" },
          "fail",
          "-1 is the error sentinel for int/ssize_t returns; errno says which error occurred.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-short-read",
          "return-conventions",
          "read() returns 3 when you asked for 10. This means…",
          { err: "An error occurred", short: "3 bytes read — short reads are normal, not errors", eof: "EOF reached", retry: "Retry needed" },
          "short",
          "read can return fewer bytes than requested without error — loop until you get what you need or hit 0/error.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "errno-perror",
      title: "errno, perror, strerror",
      simpler: "errno is the error code the system leaves behind; strerror translates it to English; perror prints 'what you were doing: the error'. Three tiny tools that turn silent failures into readable messages.",
      blocks: [
        text(
          "err-text",
          "When a system call fails it sets errno (a thread-local int) to a code like ENOENT or EACCES. strerror(errno) returns the message string; perror(\"prefix\") prints 'prefix: message' to stderr in one call. fprintf(stderr, \"...%s\", strerror(errno)) gives you control. errno is only meaningful right after a failure — check immediately, don't store it, and reset to 0 before calls that might succeed to avoid stale values.",
        ),
        code(
          "err2-code",
          "c",
          `#include <errno.h>
#include <string.h>
#include <stdio.h>

FILE *f = fopen("missing.txt", "r");
if (!f) {
    perror("fopen");   /* prints: fopen: No such file or directory */
}

int fd = open("/root/x", O_RDONLY);
if (fd < 0) {
    fprintf(stderr, "open failed: %s (errno=%d)\\n",
            strerror(errno), errno);
}`,
          "Three ways to report errno",
        ),
        jsModel(
          "errno-model",
          "errno as a sticky error flag",
          `// Model: failed calls set errno; strerror maps code to message.
let errno = 0;
const errors = { ENOENT: "No such file or directory", EACCES: "Permission denied", EBADF: "Bad file descriptor" };
function strerror(e) { return errors[e] || "Unknown error " + e; }
function open(path) {
  errno = 0;
  if (!path) { errno = "ENOENT"; return null; }
  if (path === "/root/x") { errno = "EACCES"; return null; }
  return "fd";
}
let f = open(null);   // ENOENT: no such file
console.log(["open:", f === null ? "NULL — " + strerror(errno) : "ok"].join(" "));
f = open("/root/x");
console.log(["open:", f === null ? "NULL — " + strerror(errno) : "ok"].join(" "));
f = open("ok.txt");
console.log(["open:", f === null ? "NULL — " + strerror(errno) : "ok (errno still " + errno + ")"].join(" "));`,
          ["open: NULL — No such file or directory", "open: NULL — Permission denied", "open: ok (errno still 0)"],
        ),
        question(
          "q-strerror",
          "errno-strerror",
          "strerror(errno) returns…",
          { code: "The errno number", msg: "The human-readable message for the current errno", ptr: "A string pointer", null: "NULL" },
          "msg",
          "strerror maps the errno code to its message — 'No such file or directory' for ENOENT.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-errno-stale",
          "errno-strerror",
          "Why reset errno = 0 before a call?",
          { style: "Style", stale: "So you know THIS call set it — errno keeps its old value on success", speed: "Speed", req: "Required" },
          "stale",
          "Successful calls don't clear errno; without resetting you might read a stale error from an earlier failure.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "goto-cleanup",
      title: "Cleanup with goto",
      simpler: "goto err is the fire escape plan: every failure jumps to one exit where you free everything acquired so far. Instead of repeating cleanup at each failure point, you write it once at the bottom.",
      blocks: [
        text(
          "goto-text",
          "The pattern: declare all resources, on each failure 'goto err' (or err1/err2 for ordered cleanup), and at the bottom have labels that free in reverse order. C's goto shines here because cleanup is the one place jumping forward is clearer than nested ifs. Linux kernel style uses it everywhere. The alternative — nested if/else or early returns with duplicated frees — either leaks or is unreadable.",
        ),
        code(
          "goto-code",
          "c",
          `int process(const char *path) {
    FILE *f = NULL;
    char *buf = NULL;
    int *items = NULL;

    f = fopen(path, "r");
    if (!f) goto err_f;              /* nothing to clean yet */

    buf = malloc(4096);
    if (!buf) goto err_buf;          /* free f */

    items = calloc(100, sizeof(int));
    if (!items) goto err_items;      /* free buf, f */

    /* ... work ... */

    free(items); free(buf); fclose(f);
    return 0;

err_items: free(buf); fclose(f); return -1;
err_buf:   fclose(f);        return -1;
err_f:     return -1;
}`,
          "Single cleanup path, reverse order",
        ),
        jsModel(
          "goto-model",
          "Cleanup as a finally-style pattern",
          `// Model: acquire resources, release in reverse on any failure.
function process(failAt) {
  const acquired = [];
  const acquire = (name) => { if (failAt === name) return false; acquired.push(name); return true; };
  if (!acquire("fopen")) return "fail at fopen — nothing to free";
  if (!acquire("malloc")) return "fail at malloc — free: " + acquired.reverse().join(",");
  if (!acquire("calloc")) return "fail at calloc — free: " + acquired.reverse().join(",");
  return "success — free: " + acquired.reverse().join(",");
}
console.log(process("calloc"));
console.log(process(null));`,
          ["fail at calloc — free: malloc,fopen", "success — free: calloc,malloc,fopen"],
        ),
        compare(
          "goto-compare",
          `if (!f) { fclose(f); return -1; }   // BUG: fclose(NULL)? and leaks buf
if (!buf) { free(buf); fclose(f); return -1; }
/* every new resource means editing every earlier check */`,
          `if (!f) goto err_f;
if (!buf) goto err_buf;
if (!items) goto err_items;
/* cleanup lives once at the bottom */`,
          "Early returns force you to repeat and update cleanup at every failure point — one missed free is a leak. goto err centralizes it.",
        ),
        realCase(
          "goto-case",
          "The parser that leaked on bad input",
          "A config parser allocates a buffer, opens a file, and builds a list — with early returns on each validation failure.",
          "Malformed configs leak the buffer and file handle; a restart-loop hits the fd limit.",
          "Each early return freed only what it remembered — the buffer allocated two checks earlier was forgotten.",
          "Restructure to goto err with reverse-order cleanup; run under ASan/valgrind to confirm zero leaks on error paths.",
        ),
        question(
          "q-goto-clean",
          "goto-cleanup",
          "Why is 'goto err' considered good C style here?",
          { bad: "goto is always bad", cleanup: "It centralizes cleanup — one exit frees everything in reverse order", fast: "It's faster", std: "Required by standard" },
          "cleanup",
          "Forward goto to a single cleanup label avoids duplicating frees at every failure point — the idiomatic C error pattern.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-cleanup-order",
          "goto-cleanup",
          "Resources should be freed in…",
          { order: "Any order", reverse: "Reverse order of acquisition", forward: "Forward order", random: "Random" },
          "reverse",
          "Free in reverse — like closing doors you opened, last-in-first-out keeps dependencies intact.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "result-type",
      title: "Result types and error propagation",
      simpler: "When -1 isn't expressive enough, return a small struct that carries both the error and the value — like a package that says 'here's your stuff, and by the way it arrived damaged'.",
      blocks: [
        text(
          "res-text",
          "Sometimes you need more than success/failure: which error, what partial value, an error object. The result-type pattern returns a struct { int err; T value; } or uses a tagged union — the caller checks err then uses value. This is how modern C (and C++) handles rich errors without exceptions. Combined with goto cleanup for resources, it gives you exception-like ergonomics in plain C.",
        ),
        code(
          "res-code",
          "c",
          `struct Result {
    int err;          /* 0 = ok, else error code */
    int value;
};

struct Result parse_port(const char *s) {
    struct Result r = { .err = 0, .value = 0 };
    char *end;
    long v = strtol(s, &end, 10);
    if (end == s) { r.err = EINVAL; return r; }
    if (v < 1 || v > 65535) { r.err = ERANGE; return r; }
    r.value = (int)v;
    return r;
}

struct Result r = parse_port(user_input);
if (r.err) { fprintf(stderr, "bad port: %s\\n", strerror(r.err)); }
else { connect(r.value); }`,
          "Error and value in one return",
        ),
        jsModel(
          "res-model",
          "Result type as {ok, value} or {ok:false, err}",
          `function parsePort(s) {
  const n = parseInt(s, 10);
  if (isNaN(n)) return { ok: false, err: "EINVAL" };
  if (n < 1 || n > 65535) return { ok: false, err: "ERANGE" };
  return { ok: true, value: n };
}
for (const s of ["8080", "abc", "99999"]) {
  const r = parsePort(s);
  console.log(["'" + s + "':", r.ok ? "port " + r.value : "error " + r.err].join(" "));
}`,
          ["'8080': port 8080", "'abc': error EINVAL", "'99999': error ERANGE"],
        ),
        question(
          "q-result",
          "result-type",
          "A result-type return gives you…",
          { bool: "Just true/false", both: "Both an error code and a value in one struct", ptr: "A pointer", null: "NULL on error" },
          "both",
          "The struct carries err + value together — richer than a bare -1, no exceptions needed.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-propagate",
          "result-type",
          "When a function calls another that returns a Result, on error it should…",
          { ignore: "Ignore it", propagate: "Propagate the error upward (return it or cleanup+return)", retry: "Retry forever", log: "Only log" },
          "propagate",
          "Errors must travel up the call chain — each layer either handles or propagates after cleanup.",
          { kind: "choice", difficulty: 1 },
        ),
        realCase(
          "res-case",
          "The API that couldn't say why",
          "A library function returns -1 for every failure — file not found, permission denied, and corrupt data all look identical to callers.",
          "Callers can't tell a retryable error from a fatal one; support tickets say 'it just failed'.",
          "A single -1 collapses all error information; the caller has no way to distinguish causes.",
          "Return a Result struct with an error code, or set errno consistently — give callers enough to act on.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every function that can fail — check returns, propagate errors",
      "Multi-resource functions — goto err for reverse-order cleanup",
      "APIs needing rich errors — result-type structs",
    ],
    avoid: [
      "Assuming success — unchecked errors compound silently",
      "Early returns without cleanup — they leak acquired resources",
      "Bare -1 when callers need to distinguish error causes",
    ],
  },

  explain: {
    prompt: "Explain how C handles errors without exceptions: return conventions, errno, goto cleanup, and result types.",
    modelAnswer:
      "C signals errors through return values — 0/-1 for status, NULL for pointers — and the caller must check every call since there's no exception mechanism. errno holds the system error code; strerror/perror translate it to messages. The cleanup problem (multiple resources, many failure points) is solved with goto err jumping to a single label that frees everything in reverse order — the idiomatic C pattern. When -1 isn't expressive enough, a result-type struct { err, value } carries both error and payload, giving exception-like ergonomics in plain C.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-ret",
      "return-conventions",
      "POSIX functions signal failure with…",
      { zero: "0", neg: "-1 (and NULL for pointers)", eof: "EOF only", null: "NULL always" },
      "neg",
      "-1 for int/ssize_t returns, NULL for pointers — check every call.",
    ),
    reviewQuestion(
      "rq-short",
      "return-conventions",
      "read() returning fewer bytes than requested is…",
      { err: "Always an error", normal: "Normal — short reads happen; loop for more", eof: "Always EOF", fail: "Failure" },
      "normal",
      "Short reads are normal; only -1 is an error, 0 is EOF.",
    ),
    reviewQuestion(
      "rq-strerror",
      "errno-strerror",
      "strerror(errno) gives you…",
      { code: "The error number", msg: "The human-readable error message", null: "NULL", ptr: "A pointer" },
      "msg",
      "It maps the errno code to its text description.",
    ),
    reviewQuestion(
      "rq-goto",
      "goto-cleanup",
      "goto err is used for…",
      { bad: "Random jumps", cleanup: "Centralizing cleanup on failure paths", speed: "Speed", loops: "Loops" },
      "cleanup",
      "One label frees all acquired resources in reverse — no duplicated frees.",
    ),
    reviewQuestion(
      "rq-result",
      "result-type",
      "A result-type return carries…",
      { bool: "Just success/failure", both: "Error code and value together", ptr: "A pointer", null: "NULL" },
      "both",
      "The struct holds err + value — richer error reporting without exceptions.",
    ),
    reviewQuestion(
      "rq-propagate",
      "result-type",
      "On error, a calling function should…",
      { ignore: "Ignore it", propagate: "Clean up and propagate the error upward", retry: "Retry", log: "Only log" },
      "propagate",
      "Errors travel up the chain after local cleanup.",
    ),
  ],

  summary: [
    "C errors = return values (0/-1, NULL) + errno — no exceptions",
    "Check every fallible call; short reads are normal, -1 is error, 0 is EOF",
    "strerror/perror translate errno to messages",
    "goto err centralizes reverse-order cleanup on all failure paths",
    "Result-type structs carry err+value for rich errors",
  ],

  sources: [
    { label: "cppreference: errno", url: "https://en.cppreference.com/w/c/error/errno" },
    { label: "cppreference: perror", url: "https://en.cppreference.com/w/c/error/perror" },
    { label: "man7.org: errno(3)", url: "https://man7.org/linux/man-pages/man3/errno.3.html" },
    { label: "Beej's Guide: error handling", url: "https://beej.us/guide/bgnet/html/" },
  ],
};
