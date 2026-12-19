import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id, type: "code", lang, source, runnable: false, ...(caption ? { caption } : {}),
});
const jsModel = (id, caption, source, output) => ({
  id, type: "code", lang: "js", runnable: true, caption, source, output,
});
const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "c-sanitizers",
  title: "Sanitizers: Valgrind internals, UBSan, ThreadSanitizer",
  mystery:
    "Your program works fine until it doesn't — a rare crash, a subtle wrong answer, a race that only shows under load. Sanitizers instrument your binary to catch memory errors, undefined behavior, and data races at the exact line they happen. How do they see what the compiler can't?",
  minutes: 30,
  lang: "c",
  requires: ["c-memory-tools", "c-pointer-bugs"],

  shortAnswer:
    "Sanitizers catch bugs the compiler can't see at runtime. Valgrind memcheck runs your program on a virtual CPU tracking every memory access. AddressSanitizer (ASan) instruments loads/stores with redzones. UBSan checks undefined behavior — signed overflow, misalignment, bad shifts. ThreadSanitizer (TSan) detects data races via happens-before tracking. Compile with -fsanitize=address,undefined,thread.",

  ideas: [
    { id: "valgrind-internals", text: "Valgrind runs code on a virtual CPU, tracking every load/store against shadow memory" },
    { id: "asan", text: "AddressSanitizer adds redzones around allocations and checks every access" },
    { id: "ubsan", text: "UBSan instruments operations that are undefined — overflow, misalignment, bad shifts, null deref" },
    { id: "tsan", text: "ThreadSanitizer tracks happens-before edges to detect data races between threads" },
    { id: "compile-flag", text: "-fsanitize=address,undefined,thread bakes checks into the binary at compile time" },
  ],

  misconceptions: [
    {
      id: "sanitizer-free",
      belief: "Sanitizers find all bugs automatically",
      correction: "They catch specific classes — memory errors, UB, races. Logic bugs, algorithm errors, and uninitialized-but-not-crashing values slip through.",
    },
    {
      id: "asan-slow",
      belief: "ASan makes programs unusably slow",
      correction: "ASan is ~2x slower and uses more memory — fine for testing/CI, not production. TSan is ~5-15x slower.",
    },
    {
      id: "tsan-all",
      belief: "TSan finds all threading bugs",
      correction: "TSan finds data races — it can't catch deadlocks, logic races, or races that happen to be benign on your timing.",
    },
    {
      id: "ubsan-catches-all",
      belief: "UBSan makes UB safe",
      correction: "UBSan detects and reports UB — it doesn't fix it. Some UB still crashes; the report tells you where to fix.",
    },
  ],

  sections: [
    {
      id: "valgrind",
      title: "Valgrind internals",
      simpler: "Valgrind doesn't modify your binary — it runs it on a simulated CPU that watches every memory access, tracking which bytes are allocated, freed, or uninitialized.",
      blocks: [
        text(
          "vg-text",
          "Valgrind's core is a JIT: it translates each basic block of machine code to its own IR, then instruments every load/store. Shadow memory tracks addressability — each app byte maps to shadow bits saying 'addressable', 'freed', or 'uninitialized'. Memcheck reports invalid reads/writes, use-after-free, leaks, and uninitialized value use. No recompilation needed — works on any binary.",
        ),
        code(
          "vg-code",
          "c",
          `int *p = malloc(4 * sizeof(int));
p[0] = 1;
free(p);
p[1] = 2;         // write to freed memory — Valgrind catches

int x;
printf("%d", x); // uninitialized read — Memcheck catches

// valgrind --tool=memcheck ./app
// ==ERROR: Invalid write of size 4
// ==  at 0x...: main (app.c:5)
// ==  Address 0x... is 0 bytes inside a block of size 16 free'd`,
          "What Valgrind reports",
        ),
        terminal(
          "vg-term",
          "Running Memcheck",
          [
            "$ gcc -g -O0 -o app main.c",
            "$ valgrind --tool=memcheck ./app",
            "==12345== Memcheck, a memory error detector",
            "==12345== Invalid write of size 4",
            "==12345==    at 0x1092: main (main.c:5)",
            "==12345==  Address 0x... is 0 bytes inside",
            "==12345==  a block of size 16 free'd",
            "==12345== ERROR SUMMARY: 1 errors from 1 contexts",
          ],
          "Valgrind pinpoints the exact line of the invalid write",
        ),
        jsModel(
          "vg-model",
          "Shadow memory tracking allocation state",
          `// Model: shadow memory marks each byte addressable/freed/uninit.
const shadow = new Map();   // addr -> state
function malloc(size, addr) {
  for (let i = 0; i < size; i++) shadow.set(addr + i, "alloc");
  return addr;
}
function free(addr, size) {
  for (let i = 0; i < size; i++) shadow.set(addr + i, "freed");
}
function access(addr) {
  const s = shadow.get(addr);
  return s === "alloc" ? "ok" : s === "freed" ? "USE-AFTER-FREE" : "unallocated";
}
const p = malloc(16, 0x1000);
free(p, 16);
console.log("write to freed:", access(p));`,
          ["write to freed: USE-AFTER-FREE"],
        ),
        question(
          "q-vg-how",
          "valgrind-internals",
          "Valgrind detects memory errors by…",
          { mod: "Modifying your binary", sim: "Running it on a virtual CPU with shadow memory tracking every access", scan: "Scanning source", none: "Luck" },
          "sim",
          "Valgrind JITs your code and instruments every load/store against shadow memory — no recompilation needed.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-vg-no-compile",
          "valgrind-internals",
          "Valgrind needs no recompilation because…",
          { magic: "It's magic", jit: "It translates machine code at runtime and instruments it", source: "It reads source", fast: "It's fast" },
          "jit",
          "Valgrind's JIT translates each basic block and adds checks — works on any binary.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "asan-ubsan",
      title: "AddressSanitizer and UBSan",
      simpler: "ASan wraps every allocation with guard bytes ('redzones') and checks each access doesn't touch them. UBSan checks every operation the C standard calls undefined — overflow, bad shifts, misaligned access.",
      blocks: [
        text(
          "au-text",
          "ASan (-fsanitize=address) adds redzones around heap/stack allocations and poisons freed memory — any access outside bounds or after free triggers a report with a stack trace. UBSan (-fsanitize=undefined) instruments operations: signed overflow, shift by too much, misaligned pointer deref, null member access, division by zero, invalid enum/bool values. Both compile into the binary — no external tool needed.",
        ),
        code(
          "au-code",
          "c",
          `// compile: gcc -fsanitize=address,undefined -g -o app main.c

int arr[3] = {1, 2, 3};
arr[5] = 10;            // ASan: stack-buffer-overflow

int x = INT_MAX;
x++;                    // UBSan: signed integer overflow

int *p = NULL;
*p = 5;                 // ASan/UBSan: null dereference

// output:
// ==ERROR: AddressSanitizer: stack-buffer-overflow
// ==ERROR: runtime error: signed integer overflow
// ==ERROR: AddressSanitizer: SEGV on unknown address 0x0`,
          "What the sanitizers catch",
        ),
        compare(
          "au-compare",
          `int x = INT_MAX + 1;   // signed overflow — UB, often 'works' by accident`,
          `// -fsanitize=undefined catches it at runtime:
// runtime error: signed integer overflow`,
          "UB doesn't crash reliably — UBSan makes it visible at the exact line.",
        ),
        jsModel(
          "au-model",
          "Redzone check on every access",
          `// Model: ASan places redzones around allocations.
function asanAlloc(size) {
  const mem = { data: new Array(size).fill(0), size, poisoned: false };
  return mem;
}
function checkedWrite(mem, idx, val) {
  if (idx >= mem.size) return "ASan: heap-buffer-overflow";
  mem.data[idx] = val;
  return "ok";
}
const buf = asanAlloc(8);
console.log("write in bounds:", checkedWrite(buf, 3, 42));
console.log("write past end:", checkedWrite(buf, 10, 99));`,
          ["write in bounds: ok", "write past end: ASan: heap-buffer-overflow"],
        ),
        question(
          "q-asan-redzone",
          "asan",
          "AddressSanitizer detects overflows by…",
          { scan: "Scanning code", redzone: "Placing guard bytes (redzones) around allocations and checking every access", slow: "Being slow", none: "Random" },
          "redzone",
          "ASan poisons redzones around allocations — any access hitting them reports the exact overflow.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-ubsan-overflow",
          "ubsan",
          "UBSan catches signed integer overflow because…",
          { crash: "It crashes", check: "It instruments the operation — signed overflow is UB the compiler assumes never happens", none: "It doesn't", fast: "It's fast" },
          "check",
          "Compilers assume signed overflow never happens (UB) — UBSan adds runtime checks the optimizer removed.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "tsan",
      title: "ThreadSanitizer",
      simpler: "TSan watches every memory access across threads and tracks which thread 'happened-before' which. If two threads access the same data without proper synchronization, it reports a data race at the exact lines.",
      blocks: [
        text(
          "tsan-text",
          "TSan (-fsanitize=thread) instruments every load/store with vector clocks tracking happens-before relationships. When two threads access the same address and neither's access happens-before the other's (no mutex, atomic, or join ordering), it reports a data race. Requires all code — including libraries — be instrumented for full accuracy. ~5-15x slowdown.",
        ),
        code(
          "tsan-code",
          "c",
          `#include <pthread.h>
int counter = 0;

void *worker(void *arg) {
    counter++;              // data race — no synchronization
    return NULL;
}

int main(void) {
    pthread_t t1, t2;
    pthread_create(&t1, NULL, worker, NULL);
    pthread_create(&t2, NULL, worker, NULL);
    pthread_join(t1, NULL);
    pthread_join(t2, NULL);
    return counter;   // could be 1, not 2!
}

// gcc -fsanitize=thread -g -o app main.c -lpthread
// WARNING: ThreadSanitizer: data race
//   Write of size 4 at ... by thread T1:
//     #0 worker (main.c:5)
//   Previous write of size 4 at ... by thread T2:
//     #0 worker (main.c:5)`,
          "A data race TSan catches",
        ),
        jsModel(
          "tsan-model",
          "Vector clocks track happens-before",
          `// Model: each thread has a clock; sync edges merge them.
// Two threads write same var with no sync -> race detected.
const accesses = [];
function record(thread, addr, op) {
  // check if any prior access from different thread lacks sync
  const race = accesses.some(a => a.thread !== thread && a.addr === addr && !a.synced);
  if (race) console.log("TSan: data race on " + addr + " (" + op + " by " + thread + ")");
  accesses.push({ thread, addr, op, synced: false });
}
record("T1", "0x1000", "write");
record("T2", "0x1000", "write");   // race — no happens-before edge
// with mutex: mark synced before second access
accesses[0].synced = true;
record("T2", "0x1000", "write");   // now safe`,
          ["TSan: data race on 0x1000 (write by T2)"],
        ),
        question(
          "q-tsan-race",
          "tsan",
          "TSan reports a data race when…",
          { crash: "Program crashes", race: "Two threads access same data without happens-before ordering", slow: "It's slow", lock: "A lock is used" },
          "race",
          "No mutex/atomic/join ordering between accesses = race — TSan tracks happens-before via vector clocks.",
          { kind: "find-bug", difficulty: 2 },
        ),
        question(
          "q-tsan-instrument",
          "tsan",
          "TSan requires…",
          { all: "All code including libraries instrumented for full accuracy", none: "Nothing", fast: "Fast code", lock: "Locks only" },
          "all",
          "Uninstrumented libraries create blind spots — TSan works best when everything is compiled with -fsanitize=thread.",
          { kind: "choice", difficulty: 2 },
        ),
        realCase(
          "tsan-case",
          "The counter that lost increments",
          "A metrics counter under-counts under load — increments occasionally vanish.",
          "Two threads increment the same counter; read-modify-write isn't atomic.",
          "No synchronization — counter++ is three operations (load, add, store) that interleave.",
          "Compile with -fsanitize=thread to confirm the race, then protect with a mutex or use C11 atomics.",
        ),
      ],
    },
    {
      id: "using",
      title: "Using sanitizers in practice",
      simpler: "Sanitizers are compile-time instrumentation — add -fsanitize to your build, run tests, and get reports at the exact buggy line. Use them in CI to catch bugs before they ship.",
      blocks: [
        text(
          "use-text",
          "Compile with -fsanitize=address,undefined for most bugs; add ,thread for threaded code. Always combine with -g for readable stack traces. Run your test suite under sanitizers in CI — they catch bugs tests miss. ASan_OPTIONS/UBSAN_OPTIONS control verbosity, halt_on_error, and suppression. LeakSanitizer (part of ASan) reports memory leaks at exit. Sanitizers find bugs, not fix them — the report gives you the line to fix.",
        ),
        code(
          "use-code",
          "bash",
          `# build with sanitizers
gcc -fsanitize=address,undefined -g -O1 -o app main.c

# run tests under ASan+UBSan
./app              # reports appear inline

# threaded code: add thread sanitizer
gcc -fsanitize=thread -g -o app main.c -lpthread

# CI: run tests with sanitizers enabled
# ASAN_OPTIONS=detect_leaks=1 UBSAN_OPTIONS=halt_on_error=1 ./test_suite`,
          "Sanitizer builds in practice",
        ),
        terminal(
          "use-term",
          "Catch bugs in CI",
          [
            "$ gcc -fsanitize=address,undefined -g -o app *.c",
            "$ ./run_tests.sh",
            "==ERROR: AddressSanitizer: heap-use-after-free",
            "    #0 process (main.c:42)",
            "    #1 main (main.c:10)",
            "SUMMARY: AddressSanitizer: heap-use-after-free main.c:42",
            "# fix the bug, re-run — clean",
          ],
          "Sanitizers turn silent memory bugs into precise line-numbered reports",
        ),
        question(
          "q-ci",
          "compile-flag",
          "Sanitizers belong in CI because…",
          { prod: "Production needs them", catch: "They catch memory/UB/race bugs tests miss, at exact lines", fast: "They're fast", free: "They're free" },
          "catch",
          "Tests check expected behavior; sanitizers check the invisible invariants — memory safety, UB, races.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-sanitizer-scope",
          "compile-flag",
          "-fsanitize=thread catches…",
          { mem: "Memory leaks", race: "Data races between threads", overflow: "Integer overflow", all: "Everything" },
          "race",
          "TSan is specifically for data races — use address for memory, undefined for UB.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Every C project — run tests under sanitizers in CI",
      "Threaded code — always add -fsanitize=thread",
      "Memory bugs — ASan finds what crashes hide",
    ],
    avoid: [
      "Production builds — sanitizers add overhead",
      "Assuming they catch everything — logic bugs slip through",
      "Skipping instrumentation of dependencies — blind spots remain",
    ],
  },

  explain: {
    prompt: "Explain the three main C sanitizers: Valgrind/Memcheck, ASan+UBSan, and TSan — what each catches and how.",
    modelAnswer:
      "Valgrind Memcheck runs your binary on a virtual CPU with shadow memory tracking every load/store — catches invalid access, use-after-free, leaks, uninitialized reads without recompilation. AddressSanitizer (-fsanitize=address) instruments allocations with redzones — catches heap/stack overflows and use-after-free at compile time. UBSan (-fsanitize=undefined) instruments operations the standard calls UB — signed overflow, misalignment, bad shifts, null derefs. ThreadSanitizer (-fsanitize=thread) tracks happens-before via vector clocks — catches data races between threads. All compile into the binary; run tests under them in CI to catch bugs at exact lines.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-vg",
      "valgrind-internals",
      "Valgrind works by…",
      { mod: "Modifying binary", sim: "Virtual CPU + shadow memory on every access", scan: "Source scan", none: "Luck" },
      "sim",
      "JIT translates code and instruments every memory access.",
    ),
    reviewQuestion(
      "rq-asan",
      "asan",
      "ASan detects overflows via…",
      { scan: "Scanning", redzone: "Guard bytes around allocations", slow: "Slowness", none: "Random" },
      "redzone",
      "Redzones poison the space around allocations — hits report the bug.",
    ),
    reviewQuestion(
      "rq-ubsan",
      "ubsan",
      "UBSan catches…",
      { mem: "Memory leaks", ub: "Undefined behavior — overflow, misalignment, bad shifts", race: "Races", all: "All" },
      "ub",
      "It instruments operations the C standard calls undefined.",
    ),
    reviewQuestion(
      "rq-tsan",
      "tsan",
      "TSan detects…",
      { mem: "Memory errors", race: "Data races via happens-before tracking", ub: "UB", all: "Everything" },
      "race",
      "Vector clocks track which accesses are ordered — unordered same-address access = race.",
    ),
    reviewQuestion(
      "rq-flag",
      "compile-flag",
      "-fsanitize=thread is for…",
      { mem: "Memory", race: "Data races", ub: "UB", all: "All" },
      "race",
      "TSan specifically targets thread data races.",
    ),
    reviewQuestion(
      "rq-ci",
      "compile-flag",
      "Sanitizers in CI catch…",
      { logic: "Logic bugs", hidden: "Memory/UB/race bugs tests miss", none: "Nothing", speed: "Speed" },
      "hidden",
      "They check invariants tests don't — at exact line numbers.",
    ),
  ],

  summary: [
    "Valgrind: virtual CPU + shadow memory, no recompilation",
    "ASan: redzones around allocations catch overflows/UAF",
    "UBSan: instruments UB — overflow, misalignment, bad shifts",
    "TSan: vector clocks detect data races",
    "Compile with -fsanitize=..., run tests in CI",
  ],

  sources: [
    { label: "valgrind.org: Memcheck", url: "https://valgrind.org/docs/manual/mc-manual.html" },
    { label: "GCC: sanitizer options", url: "https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html" },
    { label: "Clang: sanitizer docs", url: "https://clang.llvm.org/docs/AddressSanitizer.html" },
    { label: "ThreadSanitizer docs", url: "https://clang.llvm.org/docs/ThreadSanitizer.html" },
  ],
};
