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
  topicId: "c-stdlib",
  title: "C standard library: parsing, qsort, errno, headers",
  mystery:
    "atoi(\"42abc\") returns 42 and never complains. strtol on the same string tells you exactly where parsing stopped and why it failed. Both 'parse an int' — only one can be trusted with untrusted input. What does the standard library give you instead of exceptions?",
  minutes: 30,
  lang: "c",
  requires: ["c-strings", "c-integers"],

  shortAnswer:
    "C signals errors through return values and the errno global, not exceptions. strtol/strtod parse with end-pointer and errno checking; qsort/bsearch take a comparator function pointer; headers declare functions and types while .c files define them. atoi/atof are unsafe shortcuts that hide errors — always prefer the strto* family with full checking.",

  ideas: [
    { id: "strto", text: "strtol/strtod return the value, set endptr to where parsing stopped, and set errno on range errors" },
    { id: "atoi-unsafe", text: "atoi/atof silently return 0 on bad input and can't distinguish '0' from garbage" },
    { id: "errno", text: "errno is a thread-local error flag set by library calls; check it after failure, reset before" },
    { id: "qsort-bsearch", text: "qsort/bsearch sort and search via a comparator function pointer — the array is raw bytes, you define the order" },
    { id: "headers", text: "Headers carry declarations (prototypes, types, macros); .c files carry definitions — include headers, never .c files" },
  ],

  misconceptions: [
    {
      id: "atoi-fine",
      belief: "atoi is fine for parsing numbers",
      correction: "atoi returns 0 on any error and can't tell 'abc' from '0'. Use strtol with endptr and errno checks for untrusted input.",
    },
    {
      id: "errno-global",
      belief: "errno is a normal global variable",
      correction: "errno is thread-local (a macro expanding to a per-thread location) — each thread sees its own error state.",
    },
    {
      id: "qsort-any", belief: "qsort works on any array directly",
      correction: "qsort sorts raw bytes using your comparator — elements can be any type but the comparator must match them exactly.",
    },
    {
      id: "include-c", belief: "You can #include a .c file to share code",
      correction: "Including .c files duplicates definitions across translation units. Share declarations via headers; compile .c files separately.",
    },
  ],

  sections: [
    {
      id: "parsing",
      title: "Parsing numbers safely",
      simpler: "atoi is a vending machine that eats your dollar and might give you nothing — no receipt, no error light. strtol is the same machine that hands you a receipt showing exactly what it took and what it rejected.",
      blocks: [
        text(
          "parse-text",
          "strtol(str, &end, base) parses an integer: it skips whitespace, reads digits, stores the first unparsed character's position in end, and returns the value. On overflow it returns LONG_MAX/LONG_MIN and sets errno to ERANGE. strtod does the same for doubles. The full check: errno == 0, end != str (something was parsed), *end == '\\0' (nothing trailing). atoi does none of this — it returns 0 on error, indistinguishable from a real 0.",
        ),
        code(
          "parse-code",
          "c",
          `#include <errno.h>
#include <stdlib.h>

int parse_count(const char *s, long *out) {
    char *end;
    errno = 0;
    long v = strtol(s, &end, 10);
    if (errno == ERANGE) return -1;        /* overflow */
    if (end == s) return -1;               /* no digits parsed */
    if (*end != '\\0') return -1;          /* trailing garbage */
    *out = v;
    return 0;
}`,
          "The full strtol check",
        ),
        jsModel(
          "parse-model",
          "strtol's end-pointer contract",
          `// Model strtol: parse prefix, report where it stopped.
function strtolLike(s) {
  const m = s.trim().match(/^[+-]?\\d+/);
  if (!m) return { value: 0, end: 0, parsed: false, rest: s.trim() };
  const end = s.trim().length - (s.trim().slice(m[0].length).length);
  return { value: parseInt(m[0], 10), end: m[0].length, parsed: true, rest: s.trim().slice(m[0].length) };
}
for (const s of ["42", "42abc", "abc", "  -17 ", "99999999999999999999"]) {
  const r = strtolLike(s);
  console.log("'" + s + "' -> value " + r.value + ", stopped at " + r.end + ", rest '" + (r.rest || "") + "'");
}`,
          [
            "'42' -> value 42, stopped at 2, rest ''",
            "'42abc' -> value 42, stopped at 2, rest 'abc'",
            "'abc' -> value 0, stopped at 0, rest 'abc'",
            "'  -17 ' -> value -17, stopped at 3, rest ''",
            "'99999999999999999999' -> value 100000000000000000000, stopped at 20, rest ''",
          ],
        ),
        question(
          "q-strtol-end",
          "strto",
          "strtol(\"123abc\", &end, 10) sets end to point at…",
          { start: "The start of the string", abc: "The 'a' — first unparsed character", nul: "The NUL terminator", err: "NULL on error" },
          "abc",
          "end receives the first character that couldn't be parsed — checking *end == '\\0' proves the whole string was consumed.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-atoi",
          "atoi-unsafe",
          "Why is atoi(\"abc\") dangerous?",
          { slow: "It's slow", silent: "It returns 0 — same as a real 0 — with no way to detect the error", crash: "It crashes", null: "It returns NULL" },
          "silent",
          "atoi gives no error signal: bad input, empty string and a genuine '0' all return 0.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "errno-qsort",
      title: "errno and qsort/bsearch",
      simpler: "errno is a sticky note the library leaves when something fails — check it after the call, and clear it before so you know this call set it. qsort is a sorting machine that asks your comparator 'which of these two comes first?' for every pair.",
      blocks: [
        text(
          "eq-text",
          "errno is a macro for a thread-local int — each thread has its own. Library functions set it on failure (ERANGE, EDOM, EINVAL); you reset it to 0 before the call and check after. qsort(base, nmemb, size, compar) sorts raw memory: compar gets pointers to two elements and must return <0, 0, >0. bsearch does the same for binary search on already-sorted data. Both need exact comparator signatures — wrong types are UB.",
        ),
        code(
          "eq-code",
          "c",
          `int cmp_int(const void *a, const void *b) {
    int x = *(const int *)a, y = *(const int *)b;
    return (x > y) - (x < y);   /* -1, 0, +1 without overflow */
}

int main(void) {
    int arr[] = {5, 2, 9, 1, 7};
    qsort(arr, 5, sizeof(int), cmp_int);
    /* arr is now {1,2,5,7,9} */
    int key = 7, *found = bsearch(&key, arr, 5, sizeof(int), cmp_int);
    return found ? 0 : 1;
}`,
          "qsort and bsearch with a comparator",
        ),
        jsModel(
          "sort-model",
          "A comparator driving a sort",
          `// Model qsort's contract: compar(a,b) <0 means a first.
function cmpInt(a, b) { return a - b; }
const arr = [5, 2, 9, 1, 7];
arr.sort(cmpInt);   // JS sort with comparator ~ qsort's model
console.log(["sorted:", arr.join(",")].join(" "));
// bsearch model: binary search needs sorted data + same comparator
function bsearch(key, sorted, cmp) {
  let lo = 0, hi = sorted.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const c = cmp(sorted[mid], key);
    if (c === 0) return mid;
    if (c < 0) lo = mid + 1; else hi = mid - 1;
  }
  return -1;
}
console.log(["bsearch 7:", bsearch(7, arr, cmpInt)].join(" "));
console.log(["bsearch 4:", bsearch(4, arr, cmpInt)].join(" "));`,
          ["sorted: 1,2,5,7,9", "bsearch 7: 3", "bsearch 4: -1"],
        ),
        realCase(
          "eq-case",
          "The comparator that returned garbage",
          "A qsort comparator does return *(int*)a - *(int*)b for speed.",
          "Sorting large arrays produces wrong order or crashes — subtraction overflows for extreme values.",
          "INT_MAX - INT_MIN overflows (UB); the comparator must return sign only: (x>y)-(x<y).",
          "Rewrite the comparator without subtraction and add a test with INT_MIN/INT_MAX elements.",
        ),
        question(
          "q-compar",
          "qsort-bsearch",
          "A qsort comparator must return…",
          { bool: "true/false", sign: "Negative, zero, or positive — the sign gives the order", size: "The element size", idx: "An index" },
          "sign",
          "The comparator returns <0 (a first), 0 (equal), >0 (b first) — only the sign matters.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-errno-tls",
          "errno",
          "errno is thread-local because…",
          { speed: "It's faster", isol: "Each thread needs its own error state — a shared global would race", size: "It saves memory", std: "The standard requires globals" },
          "isol",
          "Threads calling library functions concurrently would overwrite a shared errno; thread-local storage gives each its own.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "headers",
      title: "Headers and declarations",
      simpler: "Headers are the table of contents of your code — they tell every file what exists and what shape it has, without showing the implementation. .c files are the chapters themselves.",
      blocks: [
        text(
          "hdr-text",
          "A header (.h) contains declarations: function prototypes, struct definitions, macros, typedefs — everything callers need to use the code. The matching .c contains definitions. Every .c that uses a function includes its header; exactly one .c defines it. Include guards (#ifndef/#define/#endif) or #pragma once prevent double-inclusion. Never #include a .c file — that duplicates definitions and breaks the one-definition rule.",
        ),
        code(
          "hdr-code",
          "c",
          `/* shape.h — declarations only */
#ifndef SHAPE_H
#define SHAPE_H

typedef struct { double x, y; } Point;
double distance(Point a, Point b);

#endif

/* shape.c — the one definition */
#include "shape.h"
#include <math.h>
double distance(Point a, Point b) {
    return hypot(a.x - b.x, a.y - b.y);
}

/* main.c — just includes the header */
#include "shape.h"
int main(void) { return 0; }`,
          "Header declares, source defines",
        ),
        jsModel(
          "hdr-model",
          "Declarations vs definitions as a registry",
          `// Model: headers register signatures; .c files provide bodies.
const registry = new Map();   // what headers declare
function declare(name, sig) { registry.set(name, sig); }
function define(name, sig, body) {
  if (registry.has(name) && registry.get(name) !== sig)
    return "ERROR: signature mismatch for " + name;
  registry.set(name, sig + " {" + body + "}");
  return "defined " + name;
}
declare("distance", "(Point,Point)->double");
console.log(define("distance", "(Point,Point)->double", "hypot..."));
console.log(define("distance", "(Point)->double", "wrong")); // mismatch caught`,
          ["defined distance", "ERROR: signature mismatch for distance"],
        ),
        realCase(
          "hdr-case",
          "The duplicate symbol again",
          "A developer #includes util.c directly in two files to 'share' the helpers.",
          "Link fails with multiple definition — each translation unit got its own copy of every function.",
          "Including .c files duplicates definitions; headers exist precisely to share declarations without duplicating code.",
          "Move declarations to util.h, include the header, and compile util.c once into the link.",
        ),
        question(
          "q-pragma",
          "headers",
          "What does #pragma once do?",
          { guard: "Replaces include guards — the file is included at most once per translation unit", speed: "Makes compilation faster", std: "It's a C standard feature", warn: "Suppresses warnings" },
          "guard",
          "#pragma once tells the compiler to skip re-including the file — simpler than #ifndef guards but not in the ISO standard (widely supported).",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-include-c",
          "headers",
          "Why shouldn't you #include a .c file?",
          { slow: "It's slower", dup: "Every function gets defined in each including translation unit — duplicate symbols at link", big: "Files get too big", warn: "It warns" },
          "dup",
          "The .c's definitions are compiled into every unit that includes it — the linker sees multiple definitions of the same symbols.",
          { kind: "find-bug", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Parsing any user input — strto* with full checks, never atoi",
      "Sorting/searching raw arrays — qsort/bsearch with a correct comparator",
      "Organizing multi-file projects — headers declare, sources define",
    ],
    avoid: [
      "atoi/atof/atol on untrusted input — they hide all errors",
      "Hand-rolled sort/search when qsort/bsearch fits",
    ],
  },

  explain: {
    prompt: "Explain how C handles errors without exceptions, using strtol, errno and qsort as examples.",
    modelAnswer:
      "C reports errors through return values and the errno thread-local: strtol returns the value, sets endptr to the first unparsed character, and sets errno=ERANGE on overflow — the caller checks all three. atoi hides every error as a silent 0. qsort/bsearch sort raw bytes using a comparator function pointer returning negative/zero/positive; the comparator must match the element type exactly or calls are UB. Headers carry declarations while .c files carry the single definitions — include guards prevent double inclusion, and including .c files duplicates symbols.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-strtol",
      "strto",
      "To validate strtol fully you check…",
      { ret: "Only the return value", all: "errno, endptr progress, and *end == '\\0'", null: "Only for NULL", none: "Nothing" },
      "all",
      "Return value alone can't distinguish errors; errno + endptr + terminator check covers overflow, no-digits and trailing garbage.",
    ),
    reviewQuestion(
      "rq-atoi",
      "atoi-unsafe",
      "atoi(\"abc\") returns…",
      { err: "An error code", zero: "0 — indistinguishable from a real 0", null: "NULL", crash: "Crash" },
      "zero",
      "atoi has no error channel; bad input silently yields 0.",
    ),
    reviewQuestion(
      "rq-compar",
      "qsort-bsearch",
      "A qsort comparator returns…",
      { size: "Element size", sign: "Negative/zero/positive for ordering", bool: "true/false", idx: "Index" },
      "sign",
      "Only the sign matters: <0 a-first, 0 equal, >0 b-first.",
    ),
    reviewQuestion(
      "rq-errno",
      "errno",
      "errno is…",
      { global: "A shared global int", tls: "A thread-local error flag set by library calls", const: "A constant", fn: "A function" },
      "tls",
      "errno expands to per-thread storage so concurrent threads don't race on error state.",
    ),
    reviewQuestion(
      "rq-header",
      "headers",
      "A header file should contain…",
      { defs: "Function definitions", decls: "Declarations, prototypes, types, macros", main: "main()", code: "Full implementations" },
      "decls",
      "Headers declare the interface; exactly one .c file holds each definition.",
    ),
  ],

  summary: [
    "strtol/strtod + endptr + errno = safe parsing; atoi hides errors",
    "errno is thread-local — reset before, check after",
    "qsort/bsearch sort raw bytes via a comparator function pointer",
    "Headers declare, .c files define — never #include .c",
    "Include guards / #pragma once prevent double inclusion",
  ],

  sources: [
    { label: "cppreference: strtol/strtod", url: "https://en.cppreference.com/w/c/numeric/stdlib/strtol" },
    { label: "cppreference: errno", url: "https://en.cppreference.com/w/c/error/errno" },
    { label: "man7.org: qsort(3)", url: "https://man7.org/linux/man-pages/man3/qsort.3.html" },
    { label: "man7.org: stdlib(3)", url: "https://man7.org/linux/man-pages/man3/stdlib.3.html" },
  ],
};
