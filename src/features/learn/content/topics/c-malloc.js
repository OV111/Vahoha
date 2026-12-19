import { text, question, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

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
  topicId: "c-malloc",
  title: "C memory allocation: malloc, calloc, realloc, free",
  mystery:
    "malloc(1000 * sizeof(int)) asks for 4000 bytes — but if you write malloc(n * sizeof(int)) with n = 1,000,000 on a 32-bit int, the multiplication overflows to a small number and malloc happily returns a tiny block. The program then writes a million ints into it. Where did the size check go wrong?",
  minutes: 30,
  lang: "c",
  requires: ["c-memory-layout", "c-pointer-bugs"],

  shortAnswer:
    "malloc returns uninitialized heap memory or NULL; calloc zero-fills; realloc resizes preserving contents; free releases the block. Every malloc needs exactly one free, on every path. The size argument is in bytes — multiply element count by sizeof(type) carefully, watch for integer overflow in the multiplication, and always check for NULL before use.",

  ideas: [
    { id: "malloc-null", text: "malloc returns uninitialized memory or NULL on failure — always check before dereferencing" },
    { id: "calloc-zero", text: "calloc(n, size) allocates n*size zeroed bytes — use it when zero-init matters" },
    { id: "realloc-move", text: "realloc may move the block — the old pointer is invalid after the call; assign back to the same variable" },
    { id: "free-rules", text: "free exactly once per successful allocation, on every path; free(NULL) is a no-op; never use after free" },
    { id: "size-overflow", text: "n * sizeof(T) can overflow int — compute sizes in size_t and check before allocating" },
  ],

  misconceptions: [
    {
      id: "malloc-always",
      belief: "malloc always succeeds",
      correction: "malloc returns NULL on failure (out of memory, huge size). Dereferencing NULL is a crash — check first.",
    },
    {
      id: "calloc-slower-only",
      belief: "calloc is just malloc plus memset — always use malloc",
      correction: "calloc can be faster (fresh zero pages from the OS) and guarantees zeroed memory; use it when you need zeros.",
    },
    {
      id: "realloc-same",
      belief: "realloc always extends in place",
      correction: "realloc may move the block — the old address is freed. Always use the returned pointer and never keep the old one.",
    },
    {
      id: "free-null-crash",
      belief: "free(NULL) crashes",
      correction: "free(NULL) is defined as a no-op — it's the standard idiom for 'maybe allocated, maybe not'.",
    },
    {
      id: "free-twice-ok",
      belief: "Freeing twice is harmless",
      correction: "Double-free is undefined behavior — heap corruption or abort. Track ownership carefully.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "The four functions",
      simpler: "malloc is renting a storage unit of exactly N bytes — uninitialized, may fail. calloc is the same unit but pre-cleaned to zeros. realloc is moving to a bigger unit while keeping your stuff. free is returning the key — once, on every path.",
      blocks: [
        text(
          "bas-text",
          "void *malloc(size_t n) reserves n uninitialized bytes and returns a pointer, or NULL on failure. void *calloc(size_t count, size_t size) allocates count*size zeroed bytes — the multiplication is done in size_t so it can't overflow int. void *realloc(void *p, size_t n) resizes an existing block, preserving min(old,new) bytes — and may move it. void free(void *p) releases the block; free(NULL) does nothing.",
        ),
        code(
          "bas-code",
          "c",
          `int *p = malloc(10 * sizeof(int));   /* uninitialized! */
if (p == NULL) { /* handle */ }

int *z = calloc(10, sizeof(int));    /* all zeros guaranteed */
if (z == NULL) { /* handle */ }

p = realloc(p, 20 * sizeof(int));    /* may move — assign back! */
if (p == NULL) { /* old pointer still valid here */ }

free(p);
p = NULL;                            /* don't leave it dangling */`,
          "The basic pattern",
        ),
        jsModel(
          "bas-model",
          "An allocator as a byte pool",
          `// Model malloc/calloc/realloc/free over a byte pool.
let pool = new Array(1024).fill(0);
let top = 0;
const allocs = new Map();
function malloc(n) {
  if (top + n > pool.length) return null;
  const a = top; top += n; allocs.set(a, n); return a;
}
function calloc(count, size) {
  const a = malloc(count * size);
  if (a !== null) for (let i = 0; i < count * size; i++) pool[a + i] = 0;
  return a;
}
function realloc(p, n) {
  const a = malloc(n);
  if (a === null) return null;         // old block still valid
  const old = allocs.get(p) || 0;
  for (let i = 0; i < Math.min(old, n); i++) pool[a + i] = pool[p + i];
  allocs.delete(p); allocs.set(a, n);
  return a;
}
function free(p) { allocs.delete(p); }
let p = malloc(8);
console.log(["malloc(8) ->", p !== null ? "ok at " + p : "NULL"].join(" "));
p = realloc(p, 16);
console.log(["realloc(16) ->", p !== null ? "moved to " + p : "NULL"].join(" "));
free(p);
console.log(["live allocations:", allocs.size].join(" "));`,
          ["malloc(8) -> ok at 0", "realloc(16) -> moved to 8", "live allocations: 0"],
        ),
        question(
          "q-malloc-null",
          "malloc-null",
          "malloc returns NULL when…",
          { never: "Never — it always succeeds", fail: "The request can't be satisfied (out of memory or absurd size)", zero: "You ask for 0 bytes", fast: "The system is fast" },
          "fail",
          "malloc returns NULL on failure; the caller must check before dereferencing — that's the contract.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-calloc",
          "calloc-zero",
          "calloc(10, sizeof(int)) guarantees…",
          { uninit: "Uninitialized memory like malloc", zero: "All 40 bytes are zero", fast: "Faster than malloc always", stack: "Stack allocation" },
          "zero",
          "calloc zero-fills the whole block; malloc leaves it uninitialized. calloc's internal multiply is overflow-safe.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "realloc-free",
      title: "realloc and free",
      simpler: "realloc is asking the landlord for a bigger unit — they may move you to a new one and bring your furniture, or they may say no and you keep the old one. free is handing back the key: once, completely, on every path.",
      blocks: [
        text(
          "rf-text",
          "realloc(p, n) resizes the block p points to. If it can extend in place it does; otherwise it allocates a new block, copies min(old_size, n) bytes, and frees the old one — the returned pointer may differ from p. Critical: if realloc fails it returns NULL but p is STILL VALID — don't free it or lose it. Assign the result back only after checking: tmp = realloc(p, n); if (tmp) p = tmp;.",
        ),
        code(
          "rf-code",
          "c",
          `/* WRONG — leaks the old block on failure */
p = realloc(p, huge);
if (p == NULL) { /* old pointer lost! leak + can't recover */ }

/* RIGHT — keep p until realloc succeeds */
void *tmp = realloc(p, huge);
if (tmp != NULL) {
    p = tmp;              /* success: p may have moved */
} /* else: p still valid, handle error */

/* free rules */
free(p);      /* once per successful malloc/calloc/realloc */
p = NULL;     /* prevent double-free and dangling use */
free(NULL);   /* no-op — safe idiom */`,
          "realloc failure keeps the old block",
        ),
        jsModel(
          "rf-model",
          "realloc may move — model it",
          `let pool = new Array(64).fill(0);
let top = 0;
function malloc(n) { if (top + n > 64) return null; const a = top; top += n; return a; }
// block at 0, size 8
let p = malloc(8);
console.log(["p =", p].join(" "));
// realloc to 16: needs 16 contiguous — 'moves' to 16
function realloc(p, n) {
  const a = malloc(n);
  if (a === null) return null;
  // copy old bytes (we don't track size here; assume fits)
  for (let i = 0; i < n && p + i < pool.length; i++) pool[a + i] = pool[p + i];
  return a;   // caller must use returned pointer
}
p = realloc(p, 16);
console.log(["after realloc, p =", p, "(old address invalid)"].join(" "));
// failure case: realloc to huge returns NULL, old p must be kept
const before = p;
const fail = realloc(before, 1000);
console.log(["huge realloc:", fail === null ? "NULL — old pointer still valid" : "moved"].join(" "));`,
          ["p = 0", "after realloc, p = 8 (old address invalid)", "huge realloc: NULL — old pointer still valid"],
        ),
        question(
          "q-realloc-fail",
          "realloc-move",
          "realloc(p, n) returns NULL. What happened to p?",
          { freed: "p was freed — it's gone", valid: "p is still valid — realloc failed and left the old block untouched", moved: "p moved to a new address", corrupt: "p is corrupted" },
          "valid",
          "On failure realloc returns NULL and the original block is unchanged — p remains a valid allocation you can still use or free.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-double-free",
          "free-rules",
          "free(p); free(p); is…",
          { ok: "Safe — second free is ignored", ub: "Undefined behavior — double free corrupts the heap", warn: "A warning", null: "free(NULL)" },
          "ub",
          "Double-free is UB — the allocator may abort or corrupt its free list. Set p = NULL after free to make accidents safe.",
          { kind: "find-bug", difficulty: 1 },
        ),
      ],
    },
    {
      id: "size-overflow",
      title: "Size calculations and overflow",
      simpler: "malloc takes bytes, not elements. n * sizeof(int) can overflow a 32-bit int before malloc ever sees it — the multiplication itself is the bug, not the allocation.",
      blocks: [
        text(
          "so-text",
          "malloc's argument is bytes. malloc(n * sizeof(int)) computes n*sizeof(int) in the type of n — if n is int and the product exceeds INT_MAX, it overflows (UB for signed, wrap for unsigned) before malloc runs. malloc then gets a small wrapped size and you write n ints into it — a massive overflow. Fix: compute in size_t (malloc(n * sizeof *p) where the sizeof promotes to size_t), or check n <= SIZE_MAX / sizeof(T) first. calloc avoids this because it multiplies in size_t internally.",
        ),
        code(
          "so-code",
          "c",
          `/* 32-bit int: n=1,000,000, sizeof(int)=4 → product overflows? */
/* 1,000,000 * 4 = 4,000,000 — fits. Try n = 600,000,000: */
int n = 600000000;
int *p = malloc(n * sizeof(int));   /* 2.4e9 > INT_MAX — overflow! */
/* malloc sees a small/wrapped size; writes overflow the block */

/* safe: sizeof makes the whole expression size_t */
int *q = malloc((size_t)n * sizeof(int));

/* or check first */
if (n > SIZE_MAX / sizeof(int)) { /* too big */ }

/* calloc does the multiply safely */
int *r = calloc(n, sizeof(int));   /* internal size_t math */`,
          "The multiplication is where overflow happens",
        ),
        jsModel(
          "so-model",
          "32-bit multiplication overflow",
          `// JS numbers are doubles; simulate 32-bit int overflow.
const INT_MAX = 2147483647;
function mul32(a, b) {
  // emulate signed 32-bit wrap
  let r = (a * b) | 0;
  return r;
}
const n = 600000000;
const bytes32 = mul32(n, 4);        // what int math gives
console.log(["n * 4 in 32-bit int:", bytes32, "(negative = overflow!)"].join(" "));
const bytes64 = n * 4;              // size_t math — no overflow
console.log(["n * 4 in 64-bit size_t:", bytes64].join(" "));
console.log(["malloc would get:", bytes32 < 0 ? "a wrapped/negative->huge-or-small size" : bytes64, "bytes"].join(" "));`,
          ["n * 4 in 32-bit int: -1894967296 (negative = overflow!)", "n * 4 in 64-bit size_t: 2400000000", "malloc would get: a wrapped/negative->huge-or-small size bytes"],
        ),
        realCase(
          "so-case",
          "The allocation that succeeded too small",
          "A service allocates int *buf = malloc(count * sizeof(int)) where count comes from a packet header.",
          "A crafted count makes the product wrap; malloc returns a small block and the copy loop writes gigabytes — instant heap corruption.",
          "The multiplication overflowed int before malloc saw it; the 'size' malloc received was tiny.",
          "Compute as (size_t)count * sizeof(int), validate count against a sane maximum, and use calloc which multiplies safely.",
        ),
        question(
          "q-overflow",
          "size-overflow",
          "malloc(n * sizeof(int)) with large n is dangerous because…",
          { slow: "It's slow", wrap: "The int multiplication can overflow before malloc sees it — malloc gets a wrong size", null: "It returns NULL", type: "int* is wrong type" },
          "wrap",
          "The multiply happens in int first; overflow wraps/UBs the size before malloc is called. Cast to size_t or use calloc.",
          { kind: "find-bug", difficulty: 2 },
        ),
        question(
          "q-calloc-safe",
          "size-overflow",
          "Why is calloc(n, size) safer for the multiply?",
          { fast: "It's faster", sizemath: "It multiplies in size_t internally — no int overflow", zero: "It zeroes memory", check: "It checks n" },
          "sizemath",
          "calloc's internal count*size arithmetic uses size_t, avoiding the int-overflow trap of n * sizeof(T).",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "ownership",
      title: "Ownership and leaks",
      simpler: "Every malloc is a library book you borrowed — you must return it exactly once, on every path including errors. Forget on one path and the book is gone forever; that's a leak.",
      blocks: [
        text(
          "own-text",
          "C has no garbage collector: every successful malloc/calloc/realloc must be matched by exactly one free before the pointer is lost. The hard part is error paths — every return, goto cleanup and early exit must free what was allocated. A common pattern: allocate into a local, on any failure jump to a cleanup label that frees everything acquired so far. Leaks don't crash — they accumulate silently until memory runs out.",
        ),
        code(
          "own-code",
          "c",
          `int load_all(const char *path) {
    FILE *f = fopen(path, "r");
    if (!f) return -1;
    char *buf = malloc(4096);
    int *items = NULL;
    if (!buf) { fclose(f); return -1; }

    /* ... read into buf, build items ... */

    /* cleanup on every exit path */
    free(buf);
    fclose(f);
    return items ? 0 : -1;   /* caller owns items now */
}`,
          "Who frees what — the ownership contract",
        ),
        jsModel(
          "own-model",
          "Leaks as unreleased allocations",
          `// Track allocations; a leak is one never freed.
const live = new Set();
let next = 1;
function alloc() { const id = next++; live.add(id); return id; }
function release(id) { live.delete(id); }
// buggy path: early return skips the free
function buggy(flag) {
  const a = alloc();
  const b = alloc();
  if (flag) return "early return — a and b leak";  // no release
  release(a); release(b);
  return "clean";
}
console.log(buggy(false));
console.log(["live after clean path:", live.size].join(" "));
live.clear();
console.log(buggy(true));
console.log(["live after buggy path:", live.size, "— leaked"].join(" "));`,
          ["clean", "live after clean path: 0", "early return — a and b leak", "live after buggy path: 2 — leaked"],
        ),
        realCase(
          "own-case",
          "The reconnect that ate memory",
          "A client reconnects every 30 seconds; each reconnect allocates a context struct that's freed only on clean disconnect.",
          "After a week the process uses 8GB — every failed reconnect leaked a context.",
          "The error path returned without freeing the partially-built context; only the success path released it.",
          "Audit every exit path, use a single cleanup label, and run with LeakSanitizer/valgrind to confirm zero leaks.",
        ),
        question(
          "q-leak-path",
          "free-rules",
          "The most common source of memory leaks in C is…",
          { malloc: "malloc itself", paths: "Error/early-return paths that skip the free", free: "Calling free too much", stack: "Stack allocation" },
          "paths",
          "Every exit path must free acquired memory; early returns and error branches are where frees get forgotten.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-free-null2",
          "free-rules",
          "free(NULL) is…",
          { crash: "A crash", noop: "A no-op — safe to call on maybe-NULL pointers", err: "An error", alloc: "An allocation" },
          "noop",
          "The standard defines free(NULL) as doing nothing — it's the idiom for 'free if allocated'.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any dynamic allocation — check NULL, match every free, watch error paths",
      "Resizing buffers — realloc with the temp-pointer pattern",
      "Computing allocation sizes — cast to size_t, guard against overflow",
    ],
    avoid: [
      "malloc without a NULL check — the very first rule",
      "p = realloc(p, n) directly — leaks on failure",
      "Assuming memory is zeroed — malloc is uninitialized, calloc is not",
    ],
  },

  explain: {
    prompt: "Explain the contract of malloc/calloc/realloc/free including the realloc failure trap and the size-overflow trap.",
    modelAnswer:
      "malloc(n) returns n uninitialized bytes or NULL — always check. calloc(count, size) zero-fills and multiplies safely in size_t. realloc(p, n) may move the block; on failure it returns NULL but p stays valid — use a temp pointer and assign back only on success. free(p) releases the block exactly once; free(NULL) is a no-op and p=NULL after free prevents double-free/dangling. The subtle trap: malloc(n * sizeof(T)) computes in int first and can overflow — cast to size_t or use calloc. Every exit path must free what was allocated; leaks accumulate silently.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-malloc",
      "malloc-null",
      "malloc returns…",
      { always: "Always a valid pointer", null: "Uninitialized memory or NULL on failure", zero: "Zeroed memory", stack: "Stack memory" },
      "null",
      "malloc gives uninitialized heap bytes or NULL — check before use; calloc zeroes.",
    ),
    reviewQuestion(
      "rq-calloc",
      "calloc-zero",
      "calloc differs from malloc by…",
      { speed: "Being faster", zero: "Zero-filling and safe size_t multiplication", stack: "Using the stack", null: "Returning NULL" },
      "zero",
      "calloc(count, size) allocates count*size bytes all set to zero.",
    ),
    reviewQuestion(
      "rq-realloc",
      "realloc-move",
      "After realloc(p, n) succeeds, the old pointer…",
      { same: "Is guaranteed unchanged", moved: "May be invalid — realloc can move the block", freed: "Is always freed", null: "Becomes NULL" },
      "moved",
      "realloc may relocate; always use the returned pointer.",
    ),
    reviewQuestion(
      "rq-realloc-fail",
      "realloc-move",
      "realloc returns NULL means…",
      { freed: "Old block was freed", valid: "Old block is still valid — keep using p", moved: "Block moved", done: "Allocation succeeded" },
      "valid",
      "Failure leaves the original allocation untouched.",
    ),
    reviewQuestion(
      "rq-overflow",
      "size-overflow",
      "n * sizeof(int) can overflow because…",
      { bytes: "malloc wants elements", int: "The multiply happens in int before malloc sees it", slow: "It's slow", null: "It returns NULL" },
      "int",
      "The product is computed in the operand type; cast to size_t or use calloc.",
    ),
    reviewQuestion(
      "rq-leak",
      "free-rules",
      "A memory leak is…",
      { crash: "A crash", lost: "Allocated memory no longer reachable that was never freed", slow: "Slow code", null: "A NULL pointer" },
      "lost",
      "Losing the last pointer to allocated memory without free leaks it until exit.",
    ),
  ],

  summary: [
    "malloc = uninitialized or NULL; calloc = zeroed; check both",
    "realloc may move; on failure old pointer stays valid — use a temp",
    "free once per allocation on every path; free(NULL) is safe; NULL after free",
    "Compute sizes in size_t — n*sizeof(T) can overflow int",
    "Leaks come from forgotten frees on error paths, not from malloc",
  ],

  sources: [
    { label: "cppreference: dynamic memory allocation", url: "https://en.cppreference.com/w/c/memory" },
    { label: "man7.org: malloc(3)", url: "https://man7.org/linux/man-pages/man3/malloc.3.html" },
    { label: "man7.org: calloc(3)", url: "https://man7.org/linux/man-pages/man3/calloc.3.html" },
    { label: "man7.org: realloc(3)", url: "https://man7.org/linux/man-pages/man3/realloc.3.html" },
    { label: "man7.org: free(3)", url: "https://man7.org/linux/man-pages/man3/free.3.html" },
  ],
};
