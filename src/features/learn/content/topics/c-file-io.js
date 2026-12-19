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

const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "c-file-io",
  title: "C file I/O: FILE*, buffering, and file descriptors",
  mystery:
    "fwrite writes 100 bytes to a file, then the program crashes before fclose. The file on disk is empty — not partial, completely empty. Where did the 100 bytes go, and why didn't the crash lose them permanently?",
  minutes: 30,
  lang: "c",
  requires: ["c-stdlib", "c-strings"],

  shortAnswer:
    "stdio FILE* streams buffer I/O: data accumulates in a user-space buffer and flushes to the OS in chunks. fclose/fflush push it out; a crash loses unflushed data. fopen modes control text vs binary and read/write/append. fseek/ftell/rewind move the position — ftell fails on pipes. POSIX file descriptors (open/read/write/close) are the unbuffered layer underneath; fileno(FILE*) bridges them.",

  ideas: [
    { id: "buffered-io", text: "stdio buffers writes in user space; fflush/fclose flush to the OS — crashes lose buffered data" },
    { id: "fopen-modes", text: "fopen modes: r/w/a plus + for update, b for binary (no-op on Linux, matters on Windows)" },
    { id: "fseek-ftell", text: "fseek moves the position, ftell reports it, rewind resets to start — ftell fails on non-seekable streams" },
    { id: "fd-vs-file", text: "POSIX fds are unbuffered kernel handles; FILE* adds stdio buffering on top — fileno() bridges them" },
    { id: "error-check", text: "fopen/fread/fwrite return values must be checked; ferror/ferror clear the error flag" },
  ],

  misconceptions: [
    {
      id: "write-immediate",
      belief: "fwrite/fprintf writes to disk immediately",
      correction: "stdio buffers in user space — data reaches the OS only on flush, fclose, or buffer-full. A crash loses unflushed bytes.",
    },
    {
      id: "text-binary",
      belief: "Text and binary mode differ on all platforms",
      correction: "On Linux/POSIX 'b' is a no-op — bytes are bytes. On Windows text mode translates \\n to \\r\\n; use binary for portable byte-exact I/O.",
    },
    {
      id: "ftell-anywhere",
      belief: "ftell works on any open file",
      correction: "ftell fails on pipes, sockets and terminals — non-seekable streams have no position to report.",
    },
    {
      id: "fd-buffered",
      belief: "POSIX read/write are buffered like stdio",
      correction: "fd I/O is unbuffered — every read/write is a syscall. FILE* adds the buffering layer on top.",
    },
    {
      id: "fclose-optional",
      belief: "fclose is optional cleanup",
      correction: "fclose flushes the buffer — skipping it loses unflushed data. It's required, not cosmetic.",
    },
  ],

  sections: [
    {
      id: "buffered",
      title: "stdio buffering",
      simpler: "stdio is a mailroom that batches letters — you drop mail in the outbox (buffer) and the mailroom delivers in bundles. If the building burns down before delivery, the outbox contents are lost.",
      blocks: [
        text(
          "buf-text",
          "Every FILE* has a buffer (typically 4-8KB). fprintf/fwrite copy data into it; when it fills, or on fflush/fclose, the buffer is written to the OS with one write() syscall. This turns thousands of tiny writes into a few big ones — much faster. The cost: data isn't durable until flushed. setvbuf can change the buffer size or make it unbuffered (_IONBF) for interactive or crash-sensitive code.",
        ),
        code(
          "buf-code",
          "c",
          `FILE *f = fopen("log.txt", "w");
fprintf(f, "line one\\n");     /* sits in the buffer */
fprintf(f, "line two\\n");     /* still buffered */
fflush(f);                     /* NOW it's on its way to the OS */
/* without fflush or fclose, a crash loses both lines */
fclose(f);                     /* flushes + closes */`,
          "When bytes actually reach the OS",
        ),
        jsModel(
          "buf-model",
          "A write buffer that flushes in chunks",
          `// Model stdio's buffer: writes accumulate, flush on full/fflush/close.
const BUFFER = 8;
let buf = [];
let flushed = [];
function fwriteByte(b) {
  buf.push(b);
  if (buf.length === BUFFER) flush();
}
function flush() { flushed.push(...buf); buf = []; }
function fprintf(s) { for (const c of s) fwriteByte(c); }
function fclose() { flush(); return "closed"; }
fprintf("abcdefghij");   // 10 bytes: buffer(8) flushes, 2 remain
console.log(["flushed so far:", flushed.join("")].join(" "));
console.log(["still buffered:", buf.join("")].join(" "));
fclose();
console.log(["after fclose:", flushed.join("")].join(" "));
// crash before fclose would lose the last 2 bytes`,
          ["flushed so far: abcdefgh", "still buffered: ij", "after fclose: abcdefghij"],
        ),
        question(
          "q-flush",
          "buffered-io",
          "After fprintf(f, \"data\") with no fflush/fclose, where is the data?",
          { disk: "On disk", buf: "In the stdio buffer — not yet sent to the OS", nowhere: "Lost", mem: "In kernel memory" },
          "buf",
          "stdio holds it in user-space buffer until flush/close/buffer-full — a crash loses it.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-fclose",
          "buffered-io",
          "Why is fclose(f) not optional?",
          { style: "Style only", flush: "It flushes the buffer — skipping it loses unflushed data", fd: "It frees a file descriptor only", warn: "It warns" },
          "flush",
          "fclose pushes buffered data to the OS and releases the FILE* — skipping it loses bytes and leaks the handle.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "modes-seek",
      title: "Modes and seeking",
      simpler: "fopen modes are the file's rulebook: r reads, w writes (truncates!), a appends, + allows both. fseek/ftell/rewind are the bookmark — move it, read where it is, jump back to start.",
      blocks: [
        text(
          "mode-text",
          "fopen(path, mode): 'r' read (must exist), 'w' write (creates/truncates to zero!), 'a' append (writes always go to end), 'r+'/'w+'/'a+' update modes allow reading too. 'b' requests binary — ignored on POSIX, translates newlines on Windows. SEEK_SET/SEEK_CUR/SEEK_END position for fseek; ftell returns the position as long; rewind(f) = fseek(f,0,SEEK_SET) plus clears error. ftell fails (-1) on pipes and terminals.",
        ),
        code(
          "mode-code",
          "c",
          `FILE *f = fopen("data.bin", "rb");   /* binary read */
if (!f) { perror("fopen"); return -1; }

fseek(f, 0, SEEK_END);          /* jump to end */
long size = ftell(f);           /* file size in bytes */
rewind(f);                      /* back to start */

/* 'w' TRUNCATES — dangerous on existing files */
FILE *out = fopen("out.txt", "w");  /* file now empty */

/* 'a' always appends regardless of fseek */
FILE *log = fopen("log.txt", "a");`,
          "Modes that bite",
        ),
        realCase(
          "mode-case",
          "The config file that emptied itself",
          "A tool opens its config with fopen(path, \"w\") to 'prepare' it for writing, then crashes before writing.",
          "The config is now zero bytes — 'w' truncated it on open, not on write.",
          "The developer assumed 'w' only truncates when you write; it truncates at fopen.",
          "Open with 'r+' to update without truncating, or write to a temp file and rename — atomic and safe.",
        ),
        question(
          "q-w-trunc",
          "fopen-modes",
          "fopen(path, \"w\") on an existing file…",
          { append: "Appends to it", trunc: "Truncates it to zero bytes immediately", fail: "Fails", read: "Opens read-only" },
          "trunc",
          "'w' creates-or-truncates at open time — the file is emptied before any write happens.",
          { kind: "find-bug", difficulty: 1 },
        ),
        question(
          "q-ftell-pipe",
          "fseek-ftell",
          "ftell(f) returns -1 when f is…",
          { file: "A regular file", pipe: "A pipe, socket or terminal — non-seekable", mem: "Memory stream", null: "NULL" },
          "pipe",
          "ftell needs a seekable position; pipes and terminals don't have one.",
          { kind: "choice", difficulty: 2 },
        ),
        jsModel(
          "mode-model",
          "File position as an index",
          `// Model: a file is bytes + a position pointer.
const file = [..."hello world".split("")];
let pos = 0;
function fseek(offset, whence) {
  if (whence === 0) pos = offset;                    // SEEK_SET
  else if (whence === 1) pos += offset;              // SEEK_CUR
  else pos = file.length + offset;                  // SEEK_END
}
function ftell() { return pos; }
function rewind() { pos = 0; }
fseek(6, 0);
console.log(["after fseek(6):", file[pos]].join(" "));            // 'w'
fseek(-5, 1);
console.log(["after fseek(-5,CUR):", file[pos]].join(" "));       // 'o' of world? pos=1 -> 'e'
rewind();
console.log(["after rewind:", file[pos]].join(" "));              // 'h'`,
          ["after fseek(6): w", "after fseek(-5,CUR): e", "after rewind: h"],
        ),
      ],
    },
    {
      id: "fds",
      title: "POSIX descriptors vs FILE*",
      simpler: "FILE* is a buffered courier on top of the postal service; the file descriptor is the raw mailbox number the courier uses. You can talk to the mailbox directly (unbuffered) or through the courier (buffered).",
      blocks: [
        text(
          "fd-text",
          "Underneath stdio, POSIX gives raw file descriptors: ints from open(2)/socket(2)/pipe(2). read(fd, buf, n), write(fd, buf, n), close(fd) are unbuffered syscalls — every call hits the kernel. FILE* wraps an fd with stdio's buffer via fileno(f). You need raw fds for select/poll/epoll (can't wait on FILE*), non-blocking I/O, and sockets; you need FILE* for convenient formatted I/O. Mixing them on the same file requires care — fd writes bypass the FILE* buffer.",
        ),
        code(
          "fd-code",
          "c",
          `#include <fcntl.h>
#include <unistd.h>

int fd = open("data.bin", O_RDONLY);   /* raw fd, unbuffered */
char buf[4096];
ssize_t n = read(fd, buf, sizeof(buf)); /* one syscall */
close(fd);

/* bridge: get the fd behind a FILE* */
FILE *f = fopen("x.txt", "r");
int fd2 = fileno(f);                   /* for select/poll on it */`,
          "Two layers of the same file",
        ),
        compare(
          "fd-compare",
          `FILE *f = fopen("x", "w");
fprintf(f, "buffered");     // sits in stdio buffer
write(fileno(f), "raw", 3); // bypasses buffer — ORDER MAY INTERLEAVE WRONG`,
          `FILE *f = fopen("x", "w");
fprintf(f, "buffered");
fflush(f);                  // push buffer first
write(fileno(f), "raw", 3); // now ordering is correct`,
          "fd writes skip the stdio buffer — flush first or your output interleaves unpredictably.",
        ),
        terminal(
          "fd-terminal",
          "See the descriptors",
          [
            "ls -l /proc/self/fd/    # your process's open fds",
            "echo hi > /tmp/x && cat /tmp/x",
          ],
          "stdin=0 stdout=1 stderr=2 plus any open files — small ints the kernel tracks",
        ),
        question(
          "q-fd-unbuffered",
          "fd-vs-file",
          "POSIX read()/write() on an fd are…",
          { buffered: "Buffered like stdio", unbuf: "Unbuffered — each call is a syscall to the kernel", slow: "Always slower", file: "FILE* only" },
          "unbuf",
          "fd I/O has no user-space buffer — every call is a syscall. FILE* adds buffering on top.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-fd-why",
          "fd-vs-file",
          "You need raw fds (not FILE*) when…",
          { print: "Printing formatted text", poll: "Using select/poll/epoll — they wait on fds, not FILE*", close: "Closing files", open: "Opening files" },
          "poll",
          "Multiplexing and non-blocking I/O work on fds; FILE*'s buffer would hide data from the readiness check.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "errors",
      title: "Checking I/O errors",
      simpler: "Every file operation can fail — fopen returns NULL, fread returns short, ferror flags problems. Ignoring return values is how 'the file was empty' bugs hide for months.",
      blocks: [
        text(
          "err-text",
          "Check every call: fopen returns NULL on failure (errno/perror say why); fread/fwrite return items transferred — a short count means EOF or error; ferror(f) tests the error flag and clearerr(f) resets it; feof(f) distinguishes clean EOF from error. perror(str) prints 'str: errno-message' — cheap diagnostics. fclose returns EOF on flush failure — even close can fail.",
        ),
        code(
          "err-code",
          "c",
          `FILE *f = fopen("in.txt", "r");
if (!f) { perror("fopen in.txt"); return -1; }

size_t n = fread(buf, 1, sizeof(buf), f);
if (n < sizeof(buf) && ferror(f)) {
    perror("fread");          /* real error, not just EOF */
}
if (feof(f)) { /* clean end of file */ }

if (fclose(f) == EOF) perror("fclose");  /* flush can fail too */`,
          "The full error-check pattern",
        ),
        realCase(
          "err-case",
          "The import that silently truncated",
          "A CSV importer reads with fscanf and never checks ferror; a disk-full write earlier left a truncated file.",
          "Half the rows import 'successfully' — the read hit EOF mid-record and the code treated it as a clean end.",
          "fread/fscanf return short counts on both EOF and error; without checking ferror you can't tell them apart.",
          "Check ferror after short reads and validate row counts — a truncated file must fail loudly, not import partial data.",
        ),
        jsModel(
          "err-model",
          "Short reads: EOF vs error",
          `// Model fread's contract: returns count; short count needs ferror to explain.
function fread(file, size) {
  if (file.error) return { got: size - 3, error: true };
  if (file.pos >= file.data.length) return { got: 0, error: false, eof: true };
  const got = Math.min(size, file.data.length - file.pos);
  file.pos += got;
  return { got, error: false, eof: file.pos >= file.data.length };
}
const good = { data: [1,2,3,4,5], pos: 0 };
const bad = { data: [1,2,3], pos: 0, error: true };
console.log(["good file:", JSON.stringify(fread(good, 10))].join(" "));   // eof, not error
console.log(["bad file:", JSON.stringify(fread(bad, 10))].join(" "));    // error flag set`,
          ["good file: {\"got\":5,\"error\":false,\"eof\":true}", "bad file: {\"got\":7,\"error\":true}"],
        ),
        question(
          "q-ferror",
          "error-check",
          "fread returns fewer items than requested. This means…",
          { eof: "Always EOF", either: "EOF or error — check ferror(f) to tell which", fail: "Always a failure", retry: "Retry automatically" },
          "either",
          "Short reads happen on both clean EOF and errors; ferror distinguishes them.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-perror",
          "error-check",
          "perror(\"fopen\") prints…",
          { custom: "Just 'fopen'", errno: "'fopen: <errno description>' — your prefix plus the system error", null: "Nothing", errno2: "The errno number only" },
          "errno",
          "perror prefixes your string with the current errno's message — the cheapest error diagnostic in C.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any file reading/writing — check fopen, fread/fwrite returns, ferror",
      "Choosing 'w' vs 'r+' vs 'a' — truncation happens at open",
      "Deciding stdio vs raw fds — multiplexing needs fds, formatted I/O wants FILE*",
    ],
    avoid: [
      "Assuming writes are durable before fflush/fclose",
      "ftell on pipes/sockets/terminals — they aren't seekable",
      "Mixing fd writes with buffered FILE* I/O without flushing",
    ],
  },

  explain: {
    prompt: "Explain stdio buffering, fopen modes, and the difference between FILE* and POSIX file descriptors.",
    modelAnswer:
      "stdio FILE* streams buffer writes in user space (typically 4-8KB): fprintf/fwrite fill the buffer and flush to the OS on buffer-full, fflush, or fclose — so unflushed data is lost on crash and fclose is required, not optional. fopen modes control behavior: 'w' truncates at open, 'a' appends, 'b' is binary (no-op on POSIX). fseek/ftell/rewind move the position but fail on non-seekable streams. Underneath, POSIX fds (open/read/write/close) are unbuffered syscalls — needed for select/poll and non-blocking I/O; fileno() bridges FILE* to fd. Always check return values and ferror to distinguish EOF from real errors.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-buffer",
      "buffered-io",
      "stdio buffers writes so that…",
      { fast: "It's faster — many small writes become few big syscalls", disk: "It writes to disk faster", mem: "It uses less memory", safe: "It's safer" },
      "fast",
      "Buffering batches tiny writes into larger syscalls — the speed win, at the cost of durability until flush.",
    ),
    reviewQuestion(
      "rq-w",
      "fopen-modes",
      "fopen(path, \"w\") does what to an existing file?",
      { append: "Appends", trunc: "Truncates to zero at open", fail: "Fails", read: "Opens read-only" },
      "trunc",
      "'w' creates or truncates immediately — before any write.",
    ),
    reviewQuestion(
      "rq-ftell",
      "fseek-ftell",
      "ftell fails on…",
      { file: "Regular files", pipe: "Pipes, sockets, terminals — non-seekable streams", mem: "All files", null: "NULL files" },
      "pipe",
      "Non-seekable streams have no position to report — ftell returns -1.",
    ),
    reviewQuestion(
      "rq-fd",
      "fd-vs-file",
      "POSIX read()/write() on fds are…",
      { buffered: "Buffered", unbuf: "Unbuffered syscalls", file: "FILE* operations", slow: "Always slower" },
      "unbuf",
      "Each fd call hits the kernel directly — no user-space buffer.",
    ),
    reviewQuestion(
      "rq-ferror",
      "error-check",
      "A short fread means…",
      { eof: "Always EOF", either: "EOF or error — check ferror", fail: "Always error", retry: "Auto-retry" },
      "either",
      "ferror(f) tells you whether it was a real error or clean EOF.",
    ),
    reviewQuestion(
      "rq-fileno",
      "fd-vs-file",
      "fileno(FILE*) gives you…",
      { name: "The filename", fd: "The underlying file descriptor for select/poll", size: "The file size", pos: "The position" },
      "fd",
      "It exposes the fd so you can multiplex or do raw I/O on the same file.",
    ),
  ],

  summary: [
    "stdio buffers writes — fflush/fclose required for durability",
    "'w' truncates at open; 'a' appends; 'b' is binary (no-op on POSIX)",
    "fseek/ftell/rewind for positioning — fail on pipes/terminals",
    "FILE* = buffered stdio; fd = unbuffered syscall layer; fileno bridges",
    "Check fopen/fread/fwrite returns and ferror — short reads mean EOF or error",
  ],

  sources: [
    { label: "cppreference: C file I/O", url: "https://en.cppreference.com/w/c/io" },
    { label: "man7.org: stdio(3)", url: "https://man7.org/linux/man-pages/man3/stdio.3.html" },
    { label: "man7.org: fopen(3)", url: "https://man7.org/linux/man-pages/man3/fopen.3.html" },
    { label: "man7.org: open(2)", url: "https://man7.org/linux/man-pages/man2/open.2.html" },
  ],
};
