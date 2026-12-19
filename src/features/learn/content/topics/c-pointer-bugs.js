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
  topicId: "c-pointer-bugs",
  title: "C pointer bugs: NULL, dangling, and buffer overflows",
  mystery:
    "A program works perfectly for weeks, then crashes one Tuesday with no code change. Investigation shows a pointer that was freed months ago is finally dereferenced. C didn't complain when it was freed — it complained much later, somewhere else entirely. Why is the error reported far from the cause?",
  minutes: 35,
  lang: "c",
  requires: ["c-memory-layout"],

  shortAnswer:
    "Dereferencing a NULL or dangling pointer and overflowing a buffer are all undefined behavior — the C standard makes no promise about what happens. In practice you get segfaults, silent corruption, or code that 'works' until the heap layout changes. NULL means 'no object'; a dangling pointer means 'the object is gone but the address remains'. Bounds are never checked — that is the programmer's job.",

  ideas: [
    { id: "null-deref", text: "Dereferencing NULL is undefined behavior; on Linux it usually segfaults but the standard promises nothing" },
    { id: "dangling", text: "A dangling pointer still holds an old address after free or after its stack frame dies — using it is UB" },
    { id: "overflow", text: "Writing past a buffer's bounds corrupts adjacent memory; C never checks bounds" },
    { id: "ub-late", text: "UB symptoms appear far from the cause — the crash site is rarely the bug site" },
    { id: "defense", text: "Check malloc results, init pointers, match free with allocation, prefer sized functions like snprintf and memcpy with known sizes" },
  ],

  misconceptions: [
    {
      id: "null-crash-always",
      belief: "Dereferencing NULL always segfaults immediately",
      correction: "It's undefined behavior — it may segfault, return garbage, or appear to work if the address happens to be mapped. Never rely on the crash.",
    },
    {
      id: "free-clears",
      belief: "free() sets the pointer to NULL",
      correction: "free() releases the memory but the pointer variable still holds the old address — it dangles. Set it to NULL yourself.",
    },
    {
      id: "bounds-checked",
      belief: "C checks array bounds like Java does",
      correction: "C has no bounds checking. arr[10] on a 10-element array writes into whatever is next — silently.",
    },
    {
      id: "works-is-fine",
      belief: "If it doesn't crash, the pointer use was fine",
      correction: "UB can corrupt memory silently for months. 'It worked in testing' means nothing about correctness.",
    },
  ],

  sections: [
    {
      id: "null-dangling",
      title: "NULL and dangling pointers",
      simpler: "NULL is a pointer with no address — like a letter addressed to 'nowhere'. A dangling pointer is a letter addressed to a house that was demolished — the address looks real but the building is gone.",
      blocks: [
        text(
          "nd-text",
          "NULL (or nullptr in C23) is a null pointer constant — it points to no object. Dereferencing it is undefined behavior; on Linux it typically segfaults because address 0 is unmapped, but the standard makes no guarantee. A dangling pointer is worse: it holds a real address whose object no longer exists — after free(), or after the stack frame that owned it returned. The memory may be reused, so reads return garbage and writes corrupt someone else's data.",
        ),
        code(
          "nd-code",
          "c",
          `void bad(void) {
    int *p = malloc(sizeof(int));
    free(p);
    *p = 10;        /* dangling: heap block already released */
    /* p is NOT NULL here — it still holds the old address */
}

int *dangling_local(void) {
    int x = 5;
    return &x;      /* x dies at return — caller gets garbage */
}

void use(int *p) {
    if (p == NULL) return;  /* the only safe check */
    printf("%d\\n", *p);
}`,
          "Three ways to get UB from pointers",
        ),
        jsModel(
          "nd-model",
          "Heap blocks as addresses that get recycled",
          `// Model: freed blocks go back on a free list and get reused.
const heap = new Map();
const freeList = [];
let nextAddr = 0x1000;
function malloc() {
  if (freeList.length) { const a = freeList.pop(); heap.set(a, 0); return a; }
  const a = nextAddr; nextAddr += 16; heap.set(a, 0); return a;
}
function free(a) { heap.delete(a); freeList.push(a); /* addr still 'known' */ }
function write(a, v) {
  if (!heap.has(a)) return "CORRUPTION: write to freed 0x" + a.toString(16);
  heap.set(a, v); return "ok";
}
const p = malloc();
console.log("malloc -> 0x" + p.toString(16));
free(p);
console.log(["write after free:", write(p, 42)].join(" "));
// someone else mallocs — gets the SAME address
const q = malloc();
console.log(["new malloc -> 0x" + q.toString(16), "(reused!)"].join(" "));
console.log(["write via q:", write(q, 7)].join(" "));
console.log("stale p now sees q's data — silent corruption");`,
          [
            "malloc -> 0x1000",
            "write after free: CORRUPTION: write to freed 0x1000",
            "new malloc -> 0x1000 (reused!)",
            "write via q: ok",
            "stale p now sees q's data — silent corruption",
          ],
        ),
        question(
          "q-free-null",
          "dangling",
          "After free(p), what is the value of p?",
          { null: "NULL", old: "The old address — p dangles until you set it", zero: "0 bytes", undef: "Whatever malloc returned last" },
          "old",
          "free releases the block; the pointer variable still holds the address. Only assigning NULL (or realloc) changes it.",
          { kind: "predict", difficulty: 1 },
        ),
        question(
          "q-deref-null",
          "null-deref",
          "int *p = NULL; *p = 5; What does the C standard guarantee happens?",
          { segv: "A segfault every time", nothing: "Nothing — it's undefined behavior", ok: "It writes to address 0 safely", warn: "A compiler warning at runtime" },
          "nothing",
          "Dereferencing a null pointer is UB — typically a segfault on Linux, but the standard promises nothing.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "buffer-overflow",
      title: "Buffer overflows",
      simpler: "A buffer overflow is like pouring too much water into a glass — it spills into whatever is next to it. In C nothing stops the spill; it silently overwrites the neighboring data.",
      blocks: [
        text(
          "bo-text",
          "C arrays have no bounds checking: arr[i] computes arr + i*sizeof(element) and accesses it, valid or not. Writing past the end corrupts adjacent stack or heap data — other variables, saved registers, return addresses. Reads past the end leak whatever is there. strcpy and sprintf are the classic offenders because they stop only at a NUL byte, not at the destination's size.",
        ),
        code(
          "bo-code",
          "c",
          `char name[8];
strcpy(name, user_input);   /* overflows if input > 7 chars + NUL */

/* safe alternatives */
snprintf(name, sizeof(name), "%s", user_input);
strncpy(name, user_input, sizeof(name) - 1);
name[sizeof(name) - 1] = '\\0';  /* always terminate */

/* stack smash: the return address gets overwritten */
void vuln(void) {
    char buf[16];
    gets(buf);   /* removed from C11 — reads until newline, no limit */
}`,
          "Where overflows come from",
        ),
        compare(
          "bo-compare",
          `char dst[16];
strcpy(dst, src);        // copies until NUL — ignores dst's size`,
          `char dst[16];
snprintf(dst, sizeof(dst), "%s", src);  // never writes past 16`,
          "strcpy has no idea how big dst is. snprintf takes the size explicitly — use it (or strncpy + manual NUL) for untrusted input.",
        ),
        jsModel(
          "bo-model",
          "A buffer as a fixed-size array",
          `// Model a 8-byte buffer; writing index 8+ hits the neighbor.
const mem = new Array(16).fill(".");
const name = mem.slice(0, 8);   // 8-byte buffer, indices 0-7
function strcpy(buf, src) {
  for (let i = 0; i < src.length; i++) buf[i] = src[i];
  buf[src.length] = "\\0";    // NUL terminator
}
strcpy(name, "abcdefgh");       // 8 chars + NUL = 9 bytes: overflow!
console.log("buffer holds " + name.length + " bytes — capacity was 8");
console.log("the NUL landed at index 8 — the neighbor's first byte");
console.log("in C this silently overwrites whatever follows the array");`,
          ["buffer holds 9 bytes — capacity was 8", "the NUL landed at index 8 — the neighbor's first byte", "in C this silently overwrites whatever follows the array"],
        ),
        realCase(
          "bo-case",
          "The heartbeat that killed the daemon",
          "A monitoring agent reads a status line into char buf[64] with fgets but a buggy parser copies a 200-byte field into a 32-byte temp with strcpy.",
          "Random crashes under load; ASan reports 'stack-buffer-overflow' on a line that 'looks fine'.",
          "strcpy wrote 200 bytes into a 32-byte stack buffer, overwriting the saved frame — the crash surfaced far from the copy.",
          "Replace strcpy with snprintf/memcpy bounded by sizeof, rebuild with -fsanitize=address, and fuzz the parser input.",
        ),
        question(
          "q-strcpy",
          "overflow",
          "Why is strcpy(dst, src) dangerous when src comes from a user?",
          { slow: "It's slow", bounds: "It copies until NUL with no regard for dst's size — can overflow", null: "It fails on empty strings", type: "It only works on ints" },
          "bounds",
          "strcpy knows nothing about dst's capacity; a long src writes past the end. Use snprintf or bounded copies.",
          { kind: "find-bug", difficulty: 1 },
        ),
        question(
          "q-index",
          "overflow",
          "int a[10]; a[10] = 5; is…",
          { ok: "Valid — arrays are 0-indexed so 10 is fine", ub: "Undefined behavior — index 10 is past the last element (a[9])", err: "A compile error", warn: "A warning but safe" },
          "ub",
          "Valid indices are 0..9. a[10] accesses whatever follows the array — UB that often 'works' until it doesn't.",
          { kind: "find-bug", difficulty: 1 },
        ),
      ],
    },
    {
      id: "ub-late",
      title: "Why UB bites late",
      simpler: "Undefined behavior is like a contract with no fine print — the compiler is allowed to assume you never do it, so it may delete your 'impossible' checks or reorder code in ways that only break later.",
      blocks: [
        text(
          "ub-text",
          "Once your program has UB, all bets are off: the compiler may optimize under the assumption it never happens. A null check after a dereference can be removed as 'dead code'. Signed overflow can be assumed away. The visible symptom — a crash, wrong output, corrupted data — usually appears far from the actual UB, sometimes in a different function or after an unrelated change.",
        ),
        code(
          "ub-code",
          "c",
          `void f(int *p) {
    int x = *p;        /* if p is NULL this is already UB */
    if (p == NULL)     /* compiler may delete: 'p can't be NULL here' */
        return;
    printf("%d\\n", x);
}

/* signed overflow the compiler exploits */
int g(int x) {
    int y = x + 1;     /* UB if x == INT_MAX */
    if (y < x)         /* 'impossible' — compiler may assume never true */
        printf("wrapped\\n");
    return y;
}`,
          "UB lets the compiler rewrite your logic",
        ),
        jsModel(
          "ub-model",
          "UB as 'the rules stop applying'",
          `// Model: valid operations are checked; invalid ones return 'UB'.
const INT_MAX = 2147483647;
function checkedAdd(a, b) {
  const r = a + b;
  if (r > INT_MAX || r < -INT_MAX - 1) return "UB: signed overflow";
  return r;
}
console.log(["100 + 200 =", checkedAdd(100, 200)].join(" "));
console.log(["INT_MAX + 1 =", checkedAdd(INT_MAX, 1)].join(" "));
// Once UB happens, downstream results are meaningless:
function downstream(x) {
  const y = checkedAdd(x, 1);
  return typeof y === "number" ? "y < x? " + (y < x) : y;
}
console.log(["INT_MAX downstream:", downstream(INT_MAX)].join(" "));`,
          ["100 + 200 = 300", "INT_MAX + 1 = UB: signed overflow", "INT_MAX downstream: UB: signed overflow"],
        ),
        realCase(
          "ub-case",
          "The check that vanished",
          "A parser validates a pointer then uses it. After a compiler upgrade the validation 'stops working' — crashes move into the parser.",
          "The newer compiler proved the pointer 'must be valid' earlier and deleted the NULL check as unreachable.",
          "Earlier code already dereferenced the pointer, making it UB; the compiler used that assumption to remove the guard.",
          "Fix the ordering — check before dereference — and compile with -fsanitize=undefined to catch it directly.",
        ),
        question(
          "q-ub-noguar",
          "ub-late",
          "Why might a NULL check after *p be optimized away?",
          { slow: "It's slow", dead: "The earlier dereference already made p's validity UB — compiler assumes the check is dead", bug: "NULL checks are never compiled", rand: "Random chance" },
          "dead",
          "Once *p executes, p==NULL is 'impossible' under the no-UB assumption, so the check looks dead and can be removed.",
          { kind: "find-bug", difficulty: 3 },
        ),
        question(
          "q-ub-sign",
          "ub-late",
          "int x = INT_MAX; x = x + 1; is…",
          { wrap: "Wraps to INT_MIN like unsigned", ub: "Undefined behavior — signed overflow has no defined result", ok: "INT_MAX + 1", err: "Compile error" },
          "ub",
          "Signed overflow is UB in C; only unsigned arithmetic has defined wraparound.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "defense",
      title: "Defensive habits",
      simpler: "Defensive C is like double-checking the locks: initialize every pointer, check every allocation, bound every copy, and let the sanitizers tell you where the real bugs are.",
      blocks: [
        text(
          "def-text",
          "Initialize pointers to NULL, check malloc/calloc/realloc results before use, set pointers to NULL after free, prefer snprintf/strncpy/memcpy with explicit sizes, and compile with -fsanitize=address,undefined during development. Valgrind catches leaks and invalid reads that ASan misses on uninstrumented libraries.",
        ),
        code(
          "def-code",
          "c",
          `int *p = NULL;                    /* never leave uninitialized */
p = malloc(sizeof(int) * n);
if (p == NULL) {                       /* always check */
    perror("malloc");
    return -1;
}
/* ... use p ... */
free(p);
p = NULL;                             /* don't leave it dangling */

/* build with: gcc -fsanitize=address,undefined -g app.c */`,
          "The minimum defensive pattern",
        ),
        jsModel(
          "def-model",
          "A safe allocator wrapper",
          `let failNext = false;
function fakeMalloc(size) {
  if (failNext) { failNext = false; return null; }
  return { size, used: false };
}
function safeAlloc(n) {
  const p = fakeMalloc(n * 4);
  if (p === null) return null;      // caller MUST check
  p.used = true;
  return p;
}
failNext = true;
const bad = safeAlloc(10);
console.log(["alloc with failure:", bad === null ? "null — caller checks" : "pointer"].join(" "));
failNext = false;
const good = safeAlloc(10);
console.log(["normal alloc:", good !== null ? "ok, " + good.size + " bytes" : "null"].join(" "));`,
          ["alloc with failure: null — caller checks", "normal alloc: ok, 40 bytes"],
        ),
        question(
          "q-init",
          "defense",
          "Why initialize pointers to NULL at declaration?",
          { style: "It's a style choice", catch: "So an accidental use is a predictable NULL deref, not a random garbage address", speed: "It makes code faster", req: "The compiler requires it" },
          "catch",
          "An uninitialized pointer holds garbage — dereferencing it corrupts random memory. NULL at least fails loudly and predictably.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-after-free",
          "defense",
          "Setting p = NULL after free(p) prevents…",
          { leak: "Memory leaks", double: "Double-free and dangling-pointer use through p", speed: "Slow frees", none: "Nothing" },
          "double",
          "A second free(p) or *p after p=NULL fails safely instead of touching released memory.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any pointer arithmetic, array indexing, or string copying",
      "Reviewing code that handles untrusted input",
      "Debugging crashes that move around between runs",
    ],
    avoid: [
      "Assuming safe code 'probably' doesn't overflow — bounds are never implicit",
      "Relying on the crash to find bugs — sanitizers find them first",
    ],
  },

  explain: {
    prompt: "Explain why buffer overflows and dangling pointers are especially dangerous in C compared to managed languages.",
    modelAnswer:
      "C gives raw memory access with no runtime checks: arrays don't know their bounds, pointers don't know what they point to, and free doesn't clear the pointer. An overflow silently overwrites adjacent data — other variables, return addresses, heap metadata — and the crash appears far from the cause. A dangling pointer references memory that may be reused, so reads return other objects' data and writes corrupt them. Because the behavior is undefined, the compiler may also optimize under the assumption it never happens. Managed languages insert bounds checks and garbage collection that C deliberately omits for speed and control.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-null",
      "null-deref",
      "Dereferencing NULL is…",
      { safe: "Safe — returns 0", ub: "Undefined behavior — usually a segfault on Linux", ok: "Always a compile error", warn: "Just a warning" },
      "ub",
      "The standard defines no result; Linux typically segfaults but that's not guaranteed.",
    ),
    reviewQuestion(
      "rq-dangle",
      "dangling",
      "After free(p), p contains…",
      { null: "NULL", addr: "The old address — it dangles", zero: "0", new: "A new allocation" },
      "addr",
      "free doesn't modify p; it still points at released memory until reassigned.",
    ),
    reviewQuestion(
      "rq-bounds",
      "overflow",
      "int a[5]; a[5] is…",
      { ok: "Valid — one past is fine to write", ub: "Undefined behavior — valid indices are 0-4", warn: "A warning only", null: "NULL" },
      "ub",
      "Index 5 is one past the last element (a[4]); accessing it is UB.",
    ),
    reviewQuestion(
      "rq-strcpy",
      "overflow",
      "The safe replacement for strcpy with untrusted input is…",
      { strcat: "strcat", snprintf: "snprintf with sizeof(dst)", gets: "gets", sprintf: "sprintf" },
      "snprintf",
      "snprintf takes the destination size explicitly and always NUL-terminates.",
    ),
    reviewQuestion(
      "rq-asan",
      "defense",
      "-fsanitize=address catches…",
      { logic: "Logic errors", mem: "Heap/stack overflows, use-after-free, leaks", syntax: "Syntax errors", speed: "Slow code only" },
      "mem",
      "ASan instruments memory accesses and reports the exact invalid access with a stack trace.",
    ),
  ],

  summary: [
    "NULL dereference and dangling-pointer use are undefined behavior",
    "free() doesn't NULL the pointer — dangling until you do",
    "C has no bounds checking; a[10] on int a[10] is UB",
    "UB symptoms appear far from the cause; 'worked in testing' proves nothing",
    "Defend with: init to NULL, check malloc, NULL after free, bounded copies, sanitizers",
  ],

  sources: [
    { label: "cppreference: undefined behavior", url: "https://en.cppreference.com/w/c/language/behavior" },
    { label: "cppreference: pointers", url: "https://en.cppreference.com/w/c/language/pointer" },
    { label: "GCC: AddressSanitizer", url: "https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html" },
    { label: "man7.org: malloc(3), free(3)", url: "https://man7.org/linux/man-pages/man3/free.3.html" },
  ],
};
