// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-memory-tools",
  title: "C++ memory debugging: Valgrind and AddressSanitizer",
  mystery: "A program passed every test, ran clean in the debugger, and leaked 2GB over a weekend. The bug was invisible — no crash, no error, just memory slowly disappearing. What tool would have caught it on the first run?",
  minutes: 30,
  lang: "cpp",
  requires: ["cpp-undefined-behavior", "cpp-memory"],

  shortAnswer:
    "Memory bugs don't announce themselves — they corrupt silently or leak slowly. Valgrind memcheck runs the program under a virtual CPU and reports invalid reads/writes, leaks and use-after-free — thorough but slow. AddressSanitizer (-fsanitize=address) instruments allocations at compile time and catches the same bugs faster. Both turn invisible UB into reports with stack traces; ASan is the CI-friendly default.",

  ideas: [
    { id: "valgrind", text: "Valgrind memcheck detects invalid reads/writes, leaks, use-after-free — runs program under a virtual CPU, very slow but thorough" },
    { id: "asan", text: "AddressSanitizer (-fsanitize=address) instruments allocations at compile time — catches memory bugs with less slowdown than Valgrind" },
    { id: "leak-detection", text: "Both report leaks at exit — 'definitely lost' bytes with allocation stack traces pointing to the missing free" },
    { id: "when-to-use", text: "ASan for CI and development speed; Valgrind for deep analysis Valgrind-only checks (uninitialized reads)" },
  ],

  misconceptions: [
    {
      id: "tests-catch",
      belief: "If tests pass, memory is fine",
      correction: "Memory bugs are silent — leaks accumulate, corruption is intermittent. Tests rarely run long enough or check memory state.",
    },
    {
      id: "asan-slow",
      belief: "Sanitizers make programs too slow for real use",
      correction: "ASan is ~2-3x slower — fine for CI and debugging. Valgrind is ~20-50x slower — for analysis, not daily runs.",
    },
    {
      id: "valgrind-only",
      belief: "Valgrind is the only memory checker",
      correction: "ASan catches most of the same bugs faster and integrates with compilers — Valgrind adds uninitialized-read detection ASan misses.",
    },
  ],

  sections: [
    {
      id: "valgrind",
      title: "Valgrind memcheck",
      simpler: "Valgrind is a spy that watches every memory access — it runs your program on a virtual CPU and reports every invalid read, write, leak and use-after-free with the exact line that caused it.",
      blocks: [
        text("vg-1", `**Valgrind memcheck** runs your program under a virtual CPU — every load/store is checked against shadow memory tracking what's allocated, freed, and initialized.\n\n\`\`\`bash\nvalgrind --leak-check=full ./app\n\`\`\`cpp\n\nReports: invalid reads/writes, use of uninitialized values, leaks ('definitely lost', 'still reachable'), invalid frees. Each finding includes a stack trace to the offending line.\n\nSlow (~20-50x) — use for debugging sessions, not CI loops.`),
        { id: "vg-code", type: "code", lang: "cpp", runnable: false, source: `// Valgrind catches what looks fine:
int *p = new int[10];
p[10] = 42;      // heap overflow — 1 past end
delete p;        // frees 10 ints, not 10... wait
// Actually 'new int[10]' needs delete[] — mismatch!

// Valgrind reports:
// Invalid write of size 4
//   at 0x...: main (main.cpp:3)
// Mismatched free() / delete
//   at 0x...: main (main.cpp:5)` },
        question("q-vg", "valgrind", "What does Valgrind memcheck detect?", {
          memory: "Invalid reads/writes, leaks, use-after-free, uninitialized reads",
          logic: "Logic bugs",
          speed: "Performance",
        }, "memory", "Memcheck watches every memory access — catches what compiles and runs 'fine'.", { difficulty: 1 }),
        realCase("vg-case", "The weekend leak", "A daemon leaked ~50MB/hour — RSS grew until OOM-killed after days. Tests ran minutes, never noticed.", "Small leak per request accumulated — tests didn't run long enough to see the trend.", "A connection wasn't released on one error path — invisible in short runs.", "Valgrind --leak-check=full showed 'definitely lost' with the exact allocation site — fixed the missing cleanup."),
      ],
    },
    {
      id: "asan",
      title: "AddressSanitizer",
      simpler: "ASan is Valgrind's faster cousin — it instruments your code at compile time, poisoning freed and redzone memory so every bad access crashes immediately with a report. ~2-3x slowdown instead of 50x.",
      blocks: [
        text("asan-1", `**AddressSanitizer** (\`-fsanitize=address\`) instruments allocations at compile time — freed memory is poisoned, allocations get redzones, every access is checked. Violations abort with a detailed report.\n\n\`\`\`bash\ng++ -std=c++20 -fsanitize=address -g main.cpp -o main_asan\n./main_asan\n\`\`\`cpp\n\nAlso: LeakSanitizer is enabled by default on Linux — reports leaks at exit. ~2-3x slowdown vs Valgrind's ~50x — practical for CI.`),
        { id: "asan-code", type: "code", lang: "cpp", runnable: false, source: `// ASan build catches instantly:
std::string *s = new std::string("hi");
delete s;
std::cout << *s;   // ASan: heap-use-after-free
                   // with stack trace — aborts here

// vs without ASan: reads freed memory, 'works' until reused` },
        question("q-asan", "asan", "Why prefer ASan over Valgrind for CI?", {
          speed: "~2-3x slowdown vs ~50x — practical for continuous runs",
          better: "It catches more bugs",
          easy: "Easier to install",
        }, "speed", "ASan's compile-time instrumentation is far faster than Valgrind's virtual CPU — CI-friendly.", { difficulty: 1 }),
      ],
    },
    {
      id: "workflow",
      title: "Building a sanitizer workflow",
      simpler: "Sanitizers are a build flavor — compile a separate binary with them, run tests under it in CI. Debugging: ASan for memory, UBSan for UB, TSan for races. Each catches a different class.",
      blocks: [
        text("wf-1", `The sanitizer trio:\n\n- **ASan** — memory: overflow, use-after-free, leaks\n- **UBSan** — UB: signed overflow, bad casts, misalignment\n- **TSan** — data races (needs -fsanitize=thread)\n\n\`\`\`bash\ng++ -std=c++20 -fsanitize=address,undefined -g main.cpp -o main\n\`\`\`cpp\n\nNote: ASan and TSan conflict — run separate builds. LeakSanitizer is on by default with ASan on Linux. Add a sanitizer job to CI — it catches what unit tests structurally miss.`),
        { id: "wf-code", type: "code", lang: "cpp", runnable: false, source: `// CI: separate sanitizer builds
cmake -B build-asan -DCMAKE_CXX_FLAGS="-fsanitize=address -g"
cmake --build build-asan
ctest --test-dir build-asan

cmake -B build-tsan -DCMAKE_CXX_FLAGS="-fsanitize=thread"
cmake --build build-tsan
ctest --test-dir build-tsan` },
        question("q-trio", "when-to-use", "ASan + UBSan + TSan together catch...", {
          all: "Memory errors, UB, and data races — different bug classes",
          memory: "Only memory",
          races: "Only races",
        }, "all", "Each sanitizer targets a different class — run all three for full coverage.", { difficulty: 1 }),
        realCase("san-ci", "The race TSan found in CI", "A thread pool worked in tests but deadlocked occasionally in production — impossible to reproduce locally.", "Data race on shared state — timing-dependent, tests didn't stress it.", "Unsynchronized access to a shared counter — UB that manifested only under production load.", "Added -fsanitize=thread CI job — TSan reported the exact racing lines on the first run."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "ASan (-fsanitize=address) as the default memory checker — fast enough for CI",
      "Valgrind for deep analysis — uninitialized reads, detailed leak reports",
      "UBSan alongside ASan for UB beyond memory",
      "TSan for threaded code — data races are invisible otherwise",
      "Sanitizer builds in CI on every commit",
      "LeakSanitizer reports at exit — check 'definitely lost' output",
    ],
    avoid: [
      "Assuming tests catch memory bugs — they rarely run long enough",
      "Valgrind in CI loops — too slow; use ASan there",
      "Ignoring sanitizer reports as 'false positives' — investigate",
      "Running ASan+TSan in the same binary — they conflict",
      "Shipping without any sanitizer pass on memory-heavy code",
    ],
  },

  explain: {
    prompt: "Explain Valgrind memcheck vs AddressSanitizer — what each catches, performance tradeoffs, and how to build a sanitizer workflow.",
    modelAnswer: "Valgrind memcheck runs programs under a virtual CPU, checking every memory access against shadow memory — catches invalid reads/writes, leaks, use-after-free, uninitialized reads; thorough but ~20-50x slower. AddressSanitizer (-fsanitize=address) instruments allocations at compile time — poisons freed memory and redzones, ~2-3x slowdown, CI-friendly; LeakSanitizer reports leaks at exit by default on Linux. UBSan catches non-memory UB (signed overflow, bad casts); TSan catches data races — run as separate builds since ASan/TSan conflict. Workflow: compile sanitizer builds in CI, run tests under them — they catch the silent bugs unit tests structurally miss.",
  },

  reviewQuestions: [
    reviewQuestion("r-vg", "valgrind", "Valgrind memcheck detects...", { memory: "Invalid access, leaks, use-after-free, uninitialized reads", logic: "Logic bugs", speed: "Performance" }, "memory", "Virtual CPU watches every access — thorough, slow."),
    reviewQuestion("r-asan", "asan", "ASan vs Valgrind...", { speed: "ASan ~2-3x vs Valgrind ~50x — CI-friendly", better: "ASan catches more", same: "Same speed" }, "speed", "Compile-time instrumentation beats virtual CPU for speed."),
    reviewQuestion("r-leak", "leak-detection", "LeakSanitizer reports...", { exit: "Leaks at exit with allocation stack traces", runtime: "At runtime", never: "Never" }, "exit", "Enabled by default with ASan on Linux — 'definitely lost' bytes."),
    reviewQuestion("r-trio", "when-to-use", "The sanitizer trio covers...", { all: "Memory (ASan), UB (UBSan), races (TSan)", memory: "Memory only", races: "Races only" }, "all", "Different bug classes — separate builds for each."),
  ],

  summary: [
    "Memory bugs are silent — tests rarely catch them",
    "Valgrind: thorough, ~50x slow — debugging tool",
    "ASan: compile-time instrumentation, ~2-3x — CI default",
    "UBSan for UB, TSan for races — separate builds",
    "LeakSanitizer reports leaks at exit with stack traces",
    "Sanitizer CI job catches what tests structurally miss",
  ],

  sources: [
    { label: "Valgrind documentation", url: "https://valgrind.org/docs/manual/quick-start.html" },
    { label: "GCC: Sanitizer options", url: "https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html" },
    { label: "Clang: Sanitizer coverage", url: "https://clang.llvm.org/docs/AddressSanitizer.html" },
    { label: "cppreference: Memory management", url: "https://en.cppreference.com/w/cpp/memory" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
