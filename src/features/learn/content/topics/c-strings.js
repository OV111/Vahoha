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
  topicId: "c-strings",
  title: "C strings: null-terminated, literals, and safe functions",
  mystery:
    "In C there is no string type — only arrays of char ending in a zero byte. 'hello' is really six bytes: h-e-l-l-o-\\0. Every string function exists to find that invisible terminator. What happens when you forget it exists?",
  minutes: 30,
  lang: "c",
  requires: ["c-memory-layout", "c-pointer-bugs"],

  shortAnswer:
    "A C string is a char array terminated by '\\0' — its length isn't stored, it's found by scanning for the terminator. String literals live in read-only memory and have static storage duration; char *s = \"hi\" points at them, so writing through s is undefined behavior. Safe functions take the buffer size explicitly: snprintf, strncpy, strnlen, memchr — never gets or unbounded strcpy.",

  ideas: [
    { id: "nul-terminated", text: "Strings end at the first \\0 byte; length is computed by scanning, not stored" },
    { id: "literal-ro", text: "String literals are read-only with static duration; char * points at them, writing is UB" },
    { id: "array-decay", text: "char s[] copies the literal; char *s points at it — the difference matters" },
    { id: "safe-funcs", text: "snprintf/strncpy/strnlen/memchr take explicit bounds; strcpy/strcat/sprintf/gets are unsafe" },
    { id: "embedded-nul", text: "Data with embedded \\0 truncates 'strings' — use memchr/memcpy for byte buffers" },
  ],

  misconceptions: [
    {
      id: "string-type",
      belief: "C has a string type like other languages",
      correction: "C has only char arrays and pointers. 'String' is a convention: bytes plus a NUL terminator.",
    },
    {
      id: "literal-writable",
      belief: "char *s = \"hi\"; s[0] = 'H' modifies the string",
      correction: "The literal lives in read-only memory — writing through s is undefined behavior and usually segfaults.",
    },
    {
      id: "strlen-stored",
      belief: "strlen is O(1) like .length in other languages",
      correction: "strlen scans for the NUL — O(n) every call. Strings don't carry their length.",
    },
    {
      id: "strncpy-safe",
      belief: "strncpy is always safe",
      correction: "strncpy pads with NULs but may not terminate if src fills n bytes — and it can be slow. snprintf is usually the better choice.",
    },
  ],

  sections: [
    {
      id: "nul-basics",
      title: "The invisible terminator",
      simpler: "A C string is like a sentence written on a roll of paper that ends with a big STOP sign. To know how long the sentence is, you have to unroll the paper and count until you hit STOP — there's no counter printed on the roll.",
      blocks: [
        text(
          "nul-text",
          "Every C string is a char array whose last byte is '\\0' (value 0). There is no length field — strlen, printf %s and every string function scan forward until they find it. This means two costs: O(n) length queries, and the rule that a string can never contain an embedded NUL (it would look like the end). char s[] = \"hi\" creates a 3-byte array {'h','i','\\0'}; the literal itself is 3 bytes including the terminator.",
        ),
        code(
          "nul-code",
          "c",
          `char s[] = "hi";          /* 3 bytes: 'h','i','\\0' */
printf("%zu\\n", sizeof(s));   /* 3 — the array knows its size */
printf("%zu\\n", strlen(s));  /* 2 — strlen does NOT count the NUL */

char *p = s;
printf("%zu\\n", sizeof(p));   /* 8 — pointer size, NOT string length */`,
          "sizeof vs strlen — the classic confusion",
        ),
        jsModel(
          "nul-model",
          "Strings as bytes plus a terminator",
          `// Model a C string as a byte array ending in 0.
function cstrlen(bytes) {
  let n = 0;
  while (bytes[n] !== 0) n++;   // scan until NUL
  return n;
}
const s = [104, 105, 0];        // "hi\\0"
console.log(["strlen:", cstrlen(s)].join(" "));          // 2 — NUL not counted
console.log(["sizeof array:", s.length].join(" "));      // 3 — includes NUL
const embedded = [65, 0, 66, 0]; // "A\\0B\\0" — embedded NUL
console.log(["embedded strlen:", cstrlen(embedded), "— sees only 'A'"].join(" "));
console.log("bytes 2-3 ('B',0) are invisible to string functions");`,
          ["strlen: 2", "sizeof array: 3", "embedded strlen: 1 — sees only 'A'", "bytes 2-3 ('B',0) are invisible to string functions"],
        ),
        question(
          "q-strlen",
          "nul-terminated",
          "char s[] = \"hello\"; What is strlen(s)?",
          { five: "5", six: "6 — counts the NUL", ptr: "8 — pointer size", err: "compile error" },
          "five",
          "strlen counts characters before the terminator; the NUL itself isn't counted. sizeof(s) would be 6.",
          { kind: "predict", difficulty: 1 },
        ),
        question(
          "q-sizeof-ptr",
          "nul-terminated",
          "char *p = \"hello\"; What does sizeof(p) return?",
          { five: "5", six: "6", eight: "8 on 64-bit — it's a pointer", err: "compile error" },
          "eight",
          "sizeof on a pointer gives the pointer's size (address width), never the string's length.",
          { kind: "predict", difficulty: 1 },
        ),
      ],
    },
    {
      id: "literals",
      title: "Literals and const char *",
      simpler: "A string literal is carved in stone — it lives in read-only memory for the program's whole life. char *s just holds a pointer to that stone; you can look, never carve.",
      blocks: [
        text(
          "lit-text",
          "String literals have static storage duration and are read-only (C11 6.4.5). char *s = \"hi\" stores a pointer to the literal — writing s[0] = 'H' is undefined behavior, typically a segfault. char s[] = \"hi\" instead copies the literal into a writable array on the stack. const char *s makes the read-only intent explicit and lets you pass string literals to functions safely.",
        ),
        code(
          "lit-code",
          "c",
          `const char *msg = "hello";   /* pointer to read-only literal */
char buf[] = "hello";          /* writable copy on the stack */

/* msg[0] = 'H';  — UB: writes to read-only memory */
buf[0] = 'H';                  /* fine: buf is a real array */

/* passing literals is safe — they outlive the call */
puts(msg);
puts("literal directly");      /* also fine — same storage */`,
          "Pointer vs array — the writable difference",
        ),
        compare(
          "lit-compare",
          `char *a = "hi";   strcpy(a, "yo");   // writes into read-only literal — UB
char b[] = "hi"; strcpy(b, "yo");   // writes into a real array — fine`,
          `const char *a = "hi";   // correct: read-only intent, compiler enforces it
char b[] = "hi";              // writable copy when you need to modify`,
          "The * vs [] choice decides whether you get a pointer to shared read-only bytes or your own writable copy.",
        ),
        question(
          "q-literal-write",
          "literal-ro",
          "char *s = \"hi\"; s[0] = 'H'; What happens?",
          { ok: "s becomes \"Hi\"", ub: "Undefined behavior — the literal is read-only", err: "Compile error always", warn: "A warning only" },
          "ub",
          "The literal lives in read-only memory; writing through the pointer is UB — usually a segfault. Use char s[] for a writable copy.",
          { kind: "find-bug", difficulty: 1 },
        ),
        jsModel(
          "lit-model",
          "Literals as frozen objects vs writable copies",
          `// Model: literals are frozen; arrays are writable copies.
const literal = Object.freeze([104, 105, 0]);  // "hi\\0" read-only
const copy = [...literal];                       // char buf[] = "hi"
try {
  literal[0] = 72;   // write attempt
} catch (e) {
  console.log("write to literal: blocked (frozen)");
}
copy[0] = 72;
console.log(["copy after write:", String.fromCharCode(copy[0]) + "i"].join(" "));
console.log(["literal still:", String.fromCharCode(literal[0]) + "i"].join(" "));`,
          ["write to literal: blocked (frozen)", "copy after write: Hi", "literal still: hi"],
        ),
        question(
          "q-array-decay",
          "array-decay",
          "What's the difference between char s[] = \"hi\" and char *s = \"hi\"?",
          { none: "Nothing", copy: "s[] copies the literal into a writable array; s points at the read-only literal", size: "s[] is bigger", speed: "s is faster" },
          "copy",
          "The [] form creates a new writable array with the literal's contents; the * form just points at the shared read-only literal.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "safe-functions",
      title: "Safe string functions",
      simpler: "Unsafe string functions are chainsaws — fast but they don't know where the wood ends. Safe ones take the size of your buffer as an argument, like a measured saw.",
      blocks: [
        text(
          "safe-text",
          "The dangerous set: strcpy, strcat, sprintf, gets (removed in C11), scanf %s without width. The safe set takes an explicit size: snprintf(dst, n, fmt, ...) always NUL-terminates within n bytes; strncpy copies at most n but may skip the terminator (check it); strnlen bounds the scan; memchr finds a byte without assuming NUL; memcpy/memmove copy exact byte counts. For untrusted input, snprintf and bounded copies are the default.",
        ),
        code(
          "safe-code",
          "c",
          `char dst[16];
const char *src = user_input;

/* unsafe — src could be 1000 bytes */
strcpy(dst, src);

/* safe — truncates to fit, always NUL-terminates */
snprintf(dst, sizeof(dst), "%s", src);

/* bounded search — won't run past n bytes even without NUL */
size_t len = strnlen(src, 64);
if (memchr(src, '\\0', 64) == NULL) { /* no terminator in first 64 */ }

/* scanf needs a width too */
scanf("%15s", dst);   /* dst must hold at least 16 */`,
          "The safe replacements",
        ),
        jsModel(
          "safe-model",
          "snprintf's guarantee as code",
          `// Model snprintf's contract: at most n-1 chars, then a NUL.
function snprintf(n, s) {
  const res = s.slice(0, n - 1).split("");
  res.push("\\0");
  return res;
}
const dst = snprintf(8, "a very long input string");
console.log(["result length incl NUL:", dst.length].join(" "));
console.log(["content:", "[" + dst.slice(0, -1).join("") + "]"].join(" "));
console.log(["always terminated:", dst[dst.length - 1] === "\\0"].join(" "));`,
          ["result length incl NUL: 8", "content: [a very ]", "always terminated: true"],
        ),
        realCase(
          "safe-case",
          "The log line that ate the heap",
          "A service formats log lines with sprintf into a fixed 256-byte buffer.",
          "A request with a long URL produces a 400-byte line — heap corruption and a crash in an unrelated thread.",
          "sprintf has no size argument; it wrote past the buffer into adjacent allocations.",
          "Replace with snprintf(buf, sizeof(buf), ...) everywhere untrusted data is formatted, and enable _FORTIFY_SOURCE.",
        ),
        question(
          "q-snprintf",
          "safe-funcs",
          "What does snprintf(dst, sizeof(dst), \"%s\", src) guarantee?",
          { all: "The full src is copied", trunc: "At most sizeof(dst)-1 chars plus a NUL — never overflows", null: "No NUL is written", err: "It errors on long input" },
          "trunc",
          "snprintf takes the buffer size, truncates safely, and always NUL-terminates within bounds.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-strncpy-trap",
          "safe-funcs",
          "strncpy(dst, src, n) with src longer than n leaves dst…",
          { null: "NUL-terminated", noterm: "Possibly unterminated — strncpy pads with NULs only up to n and may not add one at the end", empty: "Empty", full: "Full of src" },
          "noterm",
          "If src >= n bytes, strncpy copies n bytes with no terminator. You must set dst[n-1] = '\\0' yourself — or use snprintf.",
          { kind: "find-bug", difficulty: 2 },
        ),
      ],
    },
    {
      id: "embedded-nul",
      title: "Embedded NULs and byte buffers",
      simpler: "If your data can contain a zero byte — binary files, network packets, encrypted blobs — string functions lie to you. They stop at the first zero and pretend the rest doesn't exist. For binary data you need mem* functions that take explicit lengths.",
      blocks: [
        text(
          "emb-text",
          "Functions ending in n (strncpy, strnlen, snprintf, memchr, memcpy) work on bounded data; functions without n (strcpy, strlen, strcmp, strcat) assume NUL-terminated strings. When data may contain \\0 bytes — anything binary — use memchr to find bytes, memcpy/memmove to copy exact counts, and never strlen on binary data. strcmp stops at the first NUL too, so it can't compare binary blobs.",
        ),
        code(
          "emb-code",
          "c",
          `unsigned char packet[4] = {0xDE, 0xAD, 0x00, 0xBE};
printf("%zu\\n", strlen((char *)packet)); /* 2 — stops at the 0x00 */

/* binary-safe: explicit length everywhere */
if (memchr(packet, 0xBE, sizeof(packet))) { /* found the last byte */ }
memcpy(dst, packet, sizeof(packet));        /* copies all 4 bytes */

/* compare fixed-size records byte-for-byte */
if (memcmp(a, b, sizeof(record)) == 0) { /* exact match */ }`,
          "mem* functions for binary data",
        ),
        jsModel(
          "emb-model",
          "strlen vs memchr on binary data",
          `const packet = [0xDE, 0xAD, 0x00, 0xBE];
function strlenBytes(bytes) {
  let n = 0;
  while (bytes[n] !== 0) n++;
  return n;
}
function memchr(bytes, val, len) {
  for (let i = 0; i < len; i++) if (bytes[i] === val) return i;
  return -1;
}
console.log(["strlen sees:", strlenBytes(packet), "bytes — stops at 0x00"].join(" "));
console.log(["memchr finds 0xBE at index:", memchr(packet, 0xBE, packet.length)].join(" "));
console.log(["memchr searches all", packet.length, "bytes regardless of NUL"].join(" "));`,
          ["strlen sees: 2 bytes — stops at 0x00", "memchr finds 0xBE at index: 3", "memchr searches all 4 bytes regardless of NUL"],
        ),
        realCase(
          "emb-case",
          "The checksum that never matched",
          "A file-sync tool compares file chunks with strcmp after reading fixed-size blocks.",
          "Files with zero bytes in them always 'differ' — the comparison stops at the first NUL.",
          "strcmp is for NUL-terminated strings; binary data needs memcmp with an explicit length.",
          "Switch to memcmp(a, b, block_size) == 0 — it compares exactly the bytes given.",
        ),
        question(
          "q-binary",
          "embedded-nul",
          "Data contains a 0x00 byte. Which function still works correctly on it?",
          { strlen: "strlen", strcpy: "strcpy", memcmp: "memcmp with explicit length", strcat: "strcat" },
          "memcmp",
          "memcmp takes a byte count and ignores NUL semantics; string functions stop at the first zero.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-n-suffix",
          "safe-funcs",
          "The 'n' in strncpy, strnlen, snprintf means…",
          { null: "It handles NULL", bound: "It takes an explicit size/bound argument", name: "It works on names", net: "Network-safe" },
          "bound",
          "The n variants take a maximum count — that's what makes them bounded and (mostly) safe.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any char buffer holding text — always assume it might not be terminated",
      "Binary data: packets, files, encrypted blobs — use mem* functions",
      "Reviewing string handling for untrusted input",
    ],
    avoid: [
      "strcpy/strcat/sprintf/gets on any input you don't fully control",
      "strlen/strcmp on data that might contain 0x00 bytes",
    ],
  },

  explain: {
    prompt: "Explain why C strings are error-prone and what rules make string handling safe.",
    modelAnswer:
      "A C string is a char array with no stored length — functions scan for a NUL terminator, so every operation is O(n) and any embedded zero truncates the data. Literals are read-only; char * points at them while char [] makes a writable copy. The danger is unbounded functions: strcpy, strcat, sprintf and gets write until NUL with no size check. Safe rules: use snprintf/strncpy/strnlen/memchr with explicit sizes, always NUL-terminate after strncpy, use mem*/n-functions for binary data, and initialize buffers.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-nul",
      "nul-terminated",
      "A C string ends at…",
      { len: "A stored length field", nul: "The first '\\0' byte", size: "The array size", space: "A space character" },
      "nul",
      "No length is stored; functions scan for the NUL terminator.",
    ),
    reviewQuestion(
      "rq-literal",
      "literal-ro",
      "char *s = \"hi\"; s[0] = 'H' is…",
      { ok: "Fine", ub: "Undefined behavior — literal is read-only", warn: "Just a warning", heap: "Writes to heap" },
      "ub",
      "The literal is in read-only memory; writing through the pointer is UB.",
    ),
    reviewQuestion(
      "rq-copy",
      "array-decay",
      "char s[] = \"hi\" vs char *s = \"hi\" — the first…",
      { same: "Is identical", copy: "Creates a writable copy of the literal", ro: "Is read-only", heap: "Is on the heap" },
      "copy",
      "The array form copies the literal's bytes into a new writable array.",
    ),
    reviewQuestion(
      "rq-snprintf",
      "safe-funcs",
      "The safe sprintf replacement is…",
      { strcpy: "strcpy", snprintf: "snprintf with sizeof(dst)", gets: "gets", strcat: "strcat" },
      "snprintf",
      "snprintf takes the buffer size and always NUL-terminates safely.",
    ),
    reviewQuestion(
      "rq-binary",
      "embedded-nul",
      "For data with 0x00 bytes use…",
      { strlen: "strlen", memcmp: "memcmp/memcpy with explicit lengths", strcpy: "strcpy", strcat: "strcat" },
      "memcmp",
      "mem* functions take byte counts and ignore NUL semantics.",
    ),
  ],

  summary: [
    "C strings = char arrays + NUL terminator; no stored length",
    "strlen is O(n); sizeof(pointer) is never the string length",
    "Literals are read-only — char * points, char [] copies",
    "Unsafe: strcpy strcat sprintf gets scanf %s — safe: snprintf strncpy strnlen memchr",
    "Binary data with 0x00 needs mem* functions, not string functions",
  ],

  sources: [
    { label: "cppreference: string literals", url: "https://en.cppreference.com/w/c/language/string_literal" },
    { label: "cppreference: strings.h functions", url: "https://en.cppreference.com/w/c/string/byte" },
    { label: "man7.org: string(3)", url: "https://man7.org/linux/man-pages/man3/string.3.html" },
    { label: "man7.org: snprintf(3)", url: "https://man7.org/linux/man-pages/man3/snprintf.3.html" },
  ],
};
