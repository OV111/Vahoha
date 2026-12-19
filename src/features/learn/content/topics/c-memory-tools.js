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

const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "c-memory-tools",
  title: "C memory tools: Valgrind and AddressSanitizer",
  mystery:
    "A program leaks 4KB per request and nobody notices for months — until memory runs out at 3 a.m. The leak was there from day one; the tool that would have caught it on the first run existed all along. Why do teams reach for sanitizers only after the outage?",
  minutes: 25,
  lang: "c",
  requires: ["c-pointer-bugs", "c-tooling"],

  shortAnswer:
    "Valgrind memcheck runs your unmodified binary on a virtual CPU and tracks every allocation, read and write — it catches leaks, invalid reads/writes and uninitialized use, at roughly 20-50x slowdown. AddressSanitizer is compiled in with -fsanitize=address: it poisons redzones around allocations and checks every access at near-native speed with precise stack traces. UBSan (-fsanitize=undefined) catches signed overflow, bad shifts and other UB.",

  ideas: [
    { id: "valgrind-how", text: "Valgrind memcheck instruments the binary at runtime on a virtual CPU — no recompilation needed" },
    { id: "asan-how", text: "ASan poisons redzones around heap/stack allocations at compile time and checks shadow memory on every access" },
    { id: "tool-choice", text: "Valgrind is thorough but slow; ASan is faster with compile-time instrumentation; they catch overlapping but different bug classes" },
    { id: "leak-detection", text: "Both tools report still-reachable and definitely-lost blocks — leaks that never crash are still bugs" },
    { id: "sanitize-flags", text: "-fsanitize=address,undefined combines memory and UB checks; always pair with -g for readable traces" },
  ],

  misconceptions: [
    {
      id: "valgrind-slow-useless",
      belief: "Valgrind is too slow for real work",
      correction: "It's 20-50x slower, so it's for debugging and CI, not production. For daily dev, ASan gives similar coverage much faster.",
    },
    {
      id: "asan-finds-all",
      belief: "ASan finds every memory bug",
      correction: "ASan catches heap/stack/global overflows, use-after-free and leaks — but not logic bugs, and uninstrumented libraries can hide accesses.",
    },
    {
      id: "no-leak-no-bug",
      belief: "If the program doesn't crash, there's no memory bug",
      correction: "Leaks and one-byte overflows often never crash — they corrupt silently for months. That's exactly what these tools exist to find.",
    },
    {
      id: "asan-prod",
      belief: "You can ship with ASan enabled in production",
      correction: "ASan adds memory and slowdown overhead. Use it in dev/CI/staging; production runs clean builds.",
    },
  ],

  sections: [
    {
      id: "valgrind",
      title: "Valgrind memcheck",
      simpler: "Valgrind is a slow-motion camera for memory: it runs your program instruction by instruction on a simulated CPU and writes down every allocation and access, then reports the ones that were invalid.",
      blocks: [
        text(
          "vg-text",
          "Valgrind's memcheck tool needs no recompilation — it loads your normal binary onto a virtual CPU and tracks every malloc, free, read and write. When the program exits it reports invalid reads/writes, use of uninitialized values, and blocks still allocated at exit (leaks). The price is speed: expect 20-50x slowdown, so it's a debugging and CI tool, not a profiler.",
        ),
        terminal(
          "vg-terminal",
          "Running memcheck",
          [
            "gcc -g -O0 app.c -o app",
            "valgrind --leak-check=full ./app",
            "valgrind --tool=memcheck --track-origins=yes ./app",
          ],
          "ERROR SUMMARY: 0 errors from 0 contexts — clean. Anything else lists file:line for each bad access",
        ),
        code(
          "vg-code",
          "c",
          `/* typical memcheck output for a leak:

==12345== 40 bytes in 1 blocks are definitely lost in loss record 1 of 1
==12345==    at 0x...: malloc (vg_replace_malloc.c:...)
==12345==    by 0x...: load_config (app.c:27)
==12345==    by 0x...: main (app.c:60)

The stack trace points at the allocation site, not the leak site —
you must find where the pointer was dropped. */`,
          "Reading a leak report",
        ),
        question(
          "q-vg-slow",
          "valgrind-how",
          "Why is Valgrind so much slower than native execution?",
          { compile: "It recompiles your code badly", sim: "It interprets every instruction on a virtual CPU while tracking memory", disk: "It writes everything to disk", net: "It uses the network" },
          "sim",
          "Memcheck runs on a simulated CPU and maintains shadow state for every byte — that's where the 20-50x cost comes from.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "asan",
      title: "AddressSanitizer",
      simpler: "ASan is a metal detector built into the program: every allocation gets poisoned redzones around it, and every memory access checks the shadow memory first — catching the bug at the exact line.",
      blocks: [
        text(
          "asan-text",
          "Compile with -fsanitize=address and the compiler instruments every load and store. Each allocation gets redzones before and after; freed memory is quarantined and poisoned. A shadow-memory bitmap tracks which bytes are addressable, so a bad access reports 'heap-buffer-overflow' or 'heap-use-after-free' with the exact stack trace — allocation site and access site. Typical slowdown is 2-3x, far less than Valgrind.",
        ),
        terminal(
          "asan-terminal",
          "Building with ASan",
          [
            "gcc -g -O1 -fsanitize=address -fno-omit-frame-pointer app.c -o app_asan",
            "./app_asan",
            "ASAN_OPTIONS=detect_leaks=1 ./app_asan",
          ],
          "On error: 'ERROR: AddressSanitizer: heap-buffer-overflow' plus both stack traces",
        ),
        jsModel(
          "asan-model",
          "Redzones as a memory map",
          `// Model: each allocation gets guard bytes; accesses check them.
const shadow = new Map(); // addr -> 'ok' | 'redzone' | 'freed'
let top = 0x1000;
function malloc(size) {
  const a = top; top += size + 16; // 8-byte redzone each side
  for (let i = 1; i <= 8; i++) { shadow.set(a - i, "redzone"); shadow.set(a + size - 1 + i, "redzone"); }
  for (let i = 0; i < size; i++) shadow.set(a + i, "ok");
  return a;
}
function access(a) {
  const s = shadow.get(a);
  return s === "ok" ? "read ok" : "ASan: access to " + (s || "unallocated");
}
const p = malloc(8);
console.log(["p[0..7] ok:", access(p) + ", " + access(p + 7)].join(" "));
console.log(["p[8]  ->", access(p + 8)].join(" "));   // redzone
console.log(["p[-1] ->", access(p - 1)].join(" "));   // redzone`,
          ["p[0..7] ok: read ok, read ok", "p[8]  -> ASan: access to redzone", "p[-1] -> ASan: access to redzone"],
        ),
        question(
          "q-asan-speed",
          "asan-how",
          "Roughly how much slower is an ASan build than native?",
          { same: "No slowdown", two: "About 2-3x", fifty: "20-50x like Valgrind", ten: "10x always" },
          "two",
          "ASan's shadow-memory check is cheap — typically 2-3x, which is why it's usable in daily development.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "ubsan-leaks",
      title: "UBSan and leak detection",
      simpler: "UBSan watches for the things ASan can't see — signed overflow, bad shifts, misaligned access — by inserting checks at compile time. Leak detection runs at exit and lists every allocation nobody freed.",
      blocks: [
        text(
          "ubsan-text",
          "-fsanitize=undefined instruments operations the C standard calls undefined: signed overflow, shifts by too much, misaligned loads, null member access, bad enum values. Unlike ASan it doesn't need redzones — it checks the operation itself. Leak detection (part of ASan on Linux, or -fsanitize=leak) reports blocks still reachable or definitely lost when the program exits. 'Definitely lost' means the pointer is gone — a real leak; 'still reachable' may be intentional caches.",
        ),
        code(
          "ubsan-code",
          "c",
          `int x = INT_MAX;
x = x + 1;   /* UBSan: 'signed integer overflow' — the bug ASan can't see */

/* leak report at exit:
   Direct leak of 32 byte(s) in 1 object(s) allocated from:
       #0 malloc
       #1 load_config app.c:27
   SUMMARY: AddressSanitizer: 32 byte(s) leaked */`,
          "What UBSan and leak reports look like",
        ),
        jsModel(
          "leak-model",
          "Tracking allocations to program exit",
          `const live = new Map();
let id = 0;
function malloc(size) { const a = ++id; live.set(a, size); return a; }
function free(a) { live.delete(a); }
// program body:
const cfg = malloc(64);       // never freed
const tmp = malloc(32); free(tmp);  // ok
console.log(["leaked blocks:", live.size].join(" "));
for (const [a, sz] of live) console.log("  block " + a + ": " + sz + " bytes still allocated");
console.log("still reachable? a pointer may exist — check the report kind");`,
          ["leaked blocks: 1", "  block 1: 64 bytes still allocated", "still reachable? a pointer may exist — check the report kind"],
        ),
        question(
          "q-ubsan",
          "sanitize-flags",
          "Which sanitizer catches signed integer overflow?",
          { asan: "AddressSanitizer", ubsan: "UndefinedBehaviorSanitizer", vg: "Valgrind memcheck", none: "None can" },
          "ubsan",
          "UBSan instruments the operations themselves — signed overflow, bad shifts, misalignment — that ASan's memory checks can't see.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-leak-kind",
          "leak-detection",
          "A 'definitely lost' leak means…",
          { reach: "The memory is still pointed to somewhere", gone: "No pointer to the block remains anywhere — it's unreachable", small: "The leak is tiny", temp: "It will be freed at exit" },
          "gone",
          "Definitely lost = no live pointer references the block, so it can never be freed — a true leak.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "workflow",
      title: "A practical workflow",
      simpler: "Run ASan on every build during development, Valgrind before releases or on suspicious code, and UBSan alongside ASan — the tools catch different bugs at different speeds.",
      blocks: [
        text(
          "wf-text",
          "The cheap habit: build a second binary with sanitizers for daily use — gcc -fsanitize=address,undefined -g -O1. Run the test suite under it in CI. Reach for Valgrind when ASan stays quiet but behavior looks wrong (it sees uninitialized reads ASan misses), or for leak-checking code paths ASan's quarantine hides. Keep symbols (-g) so every report names file and line.",
        ),
        terminal(
          "wf-terminal",
          "CI-friendly sanitizer run",
          [
            "gcc -g -O1 -fsanitize=address,undefined -fno-omit-frame-pointer *.c -o app_test",
            "./app_test < tests/input.txt",
            "valgrind --leak-check=full --error-exitcode=1 ./app_release",
          ],
          "Nonzero exit on any sanitizer error makes CI fail the build automatically",
        ),
        realCase(
          "wf-case",
          "The leak that only CI found",
          "A request handler leaks a buffer on the error path. Manual testing never hits that path.",
          "Production memory climbs ~4KB per failed request until OOM.",
          "The error branch returns without free(); ASan's leak check in CI would have flagged it on the first failing test.",
          "Add the error path to the test suite, run the ASan build in CI with detect_leaks=1, and fail on any report.",
        ),
        question(
          "q-asan-ci",
          "tool-choice",
          "When is Valgrind the better choice over ASan?",
          { never: "Never — ASan is always better", uninit: "When you suspect use of uninitialized values, which ASan doesn't track", fast: "When you need maximum speed", prod: "In production" },
          "uninit",
          "Memcheck tracks uninitialized-value use through shadow state — a bug class ASan doesn't cover.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-exitcode",
          "tool-choice",
          "--error-exitcode=1 makes valgrind…",
          { quiet: "Print less", fail: "Exit nonzero on errors so scripts/CI can detect failures", fast: "Run faster", leak: "Only check leaks" },
          "fail",
          "Without it valgrind exits 0 even with errors — useless in automation.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every development session — build a sanitizer binary alongside the normal one",
      "CI pipelines — fail builds on sanitizer reports",
      "Investigating crashes that don't reproduce under normal runs",
    ],
    avoid: [
      "Performance testing — sanitizer overhead skews timings",
      "Production — ship clean builds; sanitizers are dev/CI tools",
    ],
  },

  explain: {
    prompt: "Compare Valgrind and AddressSanitizer: how each works and when to use which.",
    modelAnswer:
      "Valgrind memcheck needs no recompilation: it runs the binary on a virtual CPU, tracking every allocation and access in shadow state — catching invalid reads/writes, uninitialized use and leaks, at 20-50x slowdown. ASan is compiled in with -fsanitize=address: redzones around allocations plus a shadow-memory bitmap check every access at 2-3x slowdown, reporting the exact line. Use ASan daily (fast, precise), Valgrind for uninitialized-value bugs and thorough leak checks, and UBSan alongside ASan for signed overflow and other UB.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-vg",
      "valgrind-how",
      "Valgrind memcheck requires…",
      { recompile: "Recompiling with special flags", nothing: "No recompilation — it instruments at runtime", asan: "ASan enabled", root: "Root access only" },
      "nothing",
      "It runs the normal binary on a simulated CPU — that's also why it's slow.",
    ),
    reviewQuestion(
      "rq-asan",
      "asan-how",
      "ASan detects bad accesses by…",
      { guess: "Guessing", shadow: "Checking a shadow-memory bitmap plus poisoned redzones on every access", scan: "Scanning after the fact", page: "Page protection only" },
      "shadow",
      "Compile-time instrumentation checks shadow state before each load/store.",
    ),
    reviewQuestion(
      "rq-ubsan",
      "sanitize-flags",
      "UBSan catches…",
      { overflow: "Signed overflow, bad shifts, misaligned access", leaks: "Memory leaks only", speed: "Slow code", syntax: "Syntax errors" },
      "overflow",
      "UBSan instruments operations the standard calls undefined.",
    ),
    reviewQuestion(
      "rq-leak",
      "leak-detection",
      "A 'still reachable' leak report means…",
      { lost: "Definitely unreachable — a true leak", reachable: "A pointer still references the block — may be intentional", none: "No leak", temp: "Temporary allocation" },
      "reachable",
      "Still reachable means some pointer exists; it might be a cache, not a bug.",
    ),
    reviewQuestion(
      "rq-ci",
      "tool-choice",
      "In CI you should…",
      { skip: "Skip sanitizers for speed", run: "Run sanitizer builds and fail on reports", vgonly: "Use only Valgrind", prod: "Enable ASan in production" },
      "run",
      "Sanitizer builds in CI catch memory bugs before they ship — with --error-exitcode for automation.",
    ),
  ],

  summary: [
    "Valgrind: no recompile, virtual CPU, 20-50x slow, catches uninitialized use",
    "ASan: compile-time redzones + shadow memory, 2-3x slow, exact line numbers",
    "UBSan: catches signed overflow, bad shifts, misalignment",
    "Leak checks report definitely-lost vs still-reachable blocks",
    "Daily dev: ASan+UBSan build; CI: fail on reports; Valgrind for the rest",
  ],

  sources: [
    { label: "Valgrind documentation", url: "https://valgrind.org/docs/manual/mc-manual.html" },
    { label: "GCC: AddressSanitizer", url: "https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html" },
    { label: "Clang: UndefinedBehaviorSanitizer", url: "https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html" },
    { label: "cppreference: undefined behavior", url: "https://en.cppreference.com/w/c/language/behavior" },
  ],
};
