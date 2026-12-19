// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-quality-debug",
  title: "C++ quality and debugging",
  mystery: "Code compiles, tests pass, but crashes in production on a customer's machine — works everywhere else. The bug only appears under specific conditions you can't reproduce. Static analysis would have caught it months ago. What tools find bugs before they ship?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-memory-tools", "cpp-tooling", "cpp-undefined-behavior"],

  shortAnswer:
    "Quality tooling catches bugs tests miss: sanitizers (ASan/UBSan/TSan) for runtime memory/UB/race detection, clang-tidy for static analysis (style, bugs, modernization), GoogleTest for unit testing, GDB/LLDB for debugging. Compiler warnings (-Wall -Wextra -Werror) catch many issues at compile time. Layer these tools in CI for defense in depth.",

  ideas: [
    { id: "sanitizers-ci", text: "Sanitizers in CI: ASan (memory), UBSan (UB), TSan (races) — catch runtime bugs tests miss" },
    { id: "clang-tidy", text: "clang-tidy static analysis — bug detection, style, modernization checks at compile time" },
    { id: "gtest", text: "GoogleTest for unit testing — assertions, fixtures, parameterized tests" },
    { id: "gdb-lldb", text: "GDB/LLDB debuggers — breakpoints, backtraces, memory inspection for runtime bugs" },
    { id: "warnings", text: "Compiler warnings (-Wall -Wextra -Werror) catch issues at compile time — enable aggressively" },
  ],

  misconceptions: [
    {
      id: "tests-enough",
      belief: "If tests pass, code is correct",
      correction: "Tests cover what you test — sanitizers, static analysis, and warnings catch bugs tests structurally miss.",
    },
    {
      id: "sanitizers-debug-only",
      belief: "Sanitizers are only for debugging",
      correction: "Sanitizers belong in CI — they catch bugs on every commit, not just when debugging.",
    },
    {
      id: "warnings-noise",
      belief: "Compiler warnings are just noise — ignore them",
      correction: "Warnings often indicate real bugs — -Werror forces fixing them, catching issues early.",
    },
  ],

  sections: [
    {
      id: "sanitizers",
      title: "Sanitizers in CI",
      simpler: "Sanitizers instrument your code to catch bugs at runtime — ASan for memory, UBSan for UB, TSan for races. Run them in CI on every commit — they catch what tests miss.",
      blocks: [
        text("san-1", `**Sanitizers in CI**:\n\n- **ASan** (-fsanitize=address) — memory: overflow, use-after-free, leaks\n- **UBSan** (-fsanitize=undefined) — UB: signed overflow, bad casts\n- **TSan** (-fsanitize=thread) — data races\n\nSeparate builds for each (ASan+TSan conflict). CI job runs tests under sanitizers — catches bugs tests miss.`),
        { id: "san-code", type: "code", lang: "cpp", runnable: false, source: `# CI sanitizer jobs:
cmake -B build-asan -DCMAKE_CXX_FLAGS="-fsanitize=address,undefined -g"
ctest --test-dir build-asan

cmake -B build-tsan -DCMAKE_CXX_FLAGS="-fsanitize=thread"
ctest --test-dir build-tsan` },
        question("q-san", "sanitizers-ci", "Sanitizers in CI catch...", {
          bugs: "Memory errors, UB, races — what tests miss",
          style: "Style issues",
          perf: "Performance",
        }, "bugs", "Runtime instrumentation catches bugs unit tests structurally miss — run on every commit.", { difficulty: 1 }),
        realCase("san-case", "The crash that only happened in production", "Code passed all tests but crashed on customer machines — memory bug only triggered under specific allocation patterns.", "Memory bug not caught by tests — needed runtime instrumentation.", "No sanitizer coverage — bug slipped through.", "Added ASan CI job — caught the memory error on first run."),
      ],
    },
    {
      id: "static",
      title: "Static analysis and warnings",
      simpler: "Compiler warnings and clang-tidy catch bugs at compile time — before runtime. Enable -Wall -Wextra -Werror; run clang-tidy for deeper analysis. Static analysis finds bugs dynamic testing misses.",
      blocks: [
        text("st-1", `**Static analysis**:\n\n- **Compiler warnings**: -Wall -Wextra -Werror — catches many bugs at compile time\n- **clang-tidy**: deeper analysis — bug-prone patterns, modernization, style\n- **cppcheck**: standalone static analyzer\n\nclang-tidy checks: bugprone-*, modernize-*, performance-*, readability-*. Run in CI — catches issues before they ship.`),
        { id: "st-code", type: "code", lang: "cpp", runnable: false, source: `// Compile with warnings:
g++ -std=c++20 -Wall -Wextra -Werror -Wpedantic main.cpp

// clang-tidy:
clang-tidy main.cpp -- -std=c++20
// Checks: bugprone-*, modernize-*, performance-*` },
        question("q-st", "clang-tidy", "clang-tidy provides...", {
          static: "Static analysis — bug patterns, modernization, style",
          runtime: "Runtime checks",
          test: "Testing",
        }, "static", "Compile-time analysis catches bug-prone patterns before runtime — complements sanitizers.", { difficulty: 2 }),
        realCase("st-case", "The bug clang-tidy found", "A use-after-move bug passed tests — clang-tidy flagged 'object moved from' warning that developers ignored.", "Static analysis warning ignored — real bug shipped.", "Warning treated as noise instead of investigated.", "Enabled -Werror + clang-tidy in CI — warnings now block merge."),
      ],
    },
    {
      id: "testing-debug",
      title: "Testing and debugging",
      simpler: "GoogleTest for unit tests — assertions, fixtures, parameterized tests. GDB/LLDB for runtime debugging — breakpoints, backtraces, memory inspection. Layer: unit tests + sanitizers + static analysis + debugger.",
      blocks: [
        text("td-1", `**Testing & debugging**:\n\n- **GoogleTest**: TEST(), ASSERT_EQ, EXPECT_THROW, fixtures, parameterized tests\n- **GDB/LLDB**: breakpoints, backtrace, memory inspection, watchpoints\n- **Debug builds**: -g -O0 for debugging; sanitizers for memory bugs\n\nLayer your defenses: unit tests → sanitizers → static analysis → debugger for what escapes.`),
        { id: "td-code", type: "code", lang: "cpp", runnable: false, source: `// GoogleTest:
TEST(BufferTest, PushBack) {
  Buffer b;
  b.push_back(42);
  ASSERT_EQ(b.size(), 1);
}

// GDB:
// gdb ./app
// (gdb) break main.cpp:42
// (gdb) run
// (gdb) bt  — backtrace
// (gdb) p variable` },
        question("q-td", "gdb-lldb", "GDB/LLDB provide...", {
          debug: "Breakpoints, backtraces, memory inspection",
          test: "Unit testing",
          lint: "Linting",
        }, "debug", "Interactive debuggers — inspect runtime state, step through code, examine memory.", { difficulty: 1 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Sanitizers in CI — ASan/UBSan/TSan on every commit",
      "-Wall -Wextra -Werror — aggressive warnings",
      "clang-tidy for static analysis in CI",
      "GoogleTest for unit testing",
      "GDB/LLDB for runtime debugging",
      "Layer defenses: tests + sanitizers + static analysis + debugger",
    ],
    avoid: [
      "Relying on tests alone — they miss classes of bugs",
      "Ignoring warnings — they often indicate real bugs",
      "Sanitizers only in debug — put them in CI",
      "Debugging without symbols — compile with -g",
      "Skipping static analysis — it catches what tests miss",
    ],
  },

  explain: {
    prompt: "Explain C++ quality and debugging: sanitizers in CI, static analysis (clang-tidy/warnings), GoogleTest, GDB/LLDB — layered defense strategy.",
    modelAnswer: "Layer defenses: sanitizers (ASan memory, UBSan UB, TSan races) in CI catch runtime bugs tests miss; compiler warnings (-Wall -Wextra -Werror) and clang-tidy catch issues at compile time; GoogleTest for unit tests; GDB/LLDB for runtime debugging with breakpoints/backtraces/memory inspection. Each layer catches different bug classes — tests miss memory errors, sanitizers miss logic bugs, static analysis misses runtime issues. CI integration ensures every commit is checked.",
  },

  reviewQuestions: [
    reviewQuestion("r-san", "sanitizers-ci", "Sanitizers catch...", { bugs: "Memory/UB/races tests miss", style: "Style", perf: "Perf" }, "bugs", "Runtime instrumentation."),
    reviewQuestion("r-tidy", "clang-tidy", "clang-tidy is...", { static: "Static analysis", runtime: "Runtime", test: "Testing" }, "static", "Compile-time bug detection."),
    reviewQuestion("r-gtest", "gtest", "GoogleTest provides...", { test: "Unit testing framework", debug: "Debugger", lint: "Lint" }, "test", "Assertions, fixtures, parameterized."),
    reviewQuestion("r-gdb", "gdb-lldb", "GDB/LLDB provide...", { debug: "Breakpoints, backtraces, memory", test: "Testing", lint: "Lint" }, "debug", "Runtime inspection."),
    reviewQuestion("r-warn", "warnings", "-Werror forces...", { fix: "Fix all warnings — catch bugs early", ignore: "Ignore", optional: "Optional" }, "fix", "Warnings as errors."),
    reviewQuestion("r-layer", "sanitizers-ci", "Layered defense means...", { multiple: "Tests + sanitizers + static + debugger", one: "One tool", tests: "Tests only" }, "multiple", "Each catches different bugs."),
  ],

  summary: [
    "Sanitizers in CI catch runtime bugs tests miss",
    "clang-tidy + -Werror = compile-time static analysis",
    "GoogleTest for unit testing",
    "GDB/LLDB for runtime debugging",
    "Layer defenses — each catches different bugs",
    "CI integration on every commit",
  ],

  sources: [
    { label: "Clang: clang-tidy", url: "https://clang.llvm.org/extra/clang-tidy/" },
    { label: "GoogleTest", url: "https://google.github.io/googletest/" },
    { label: "GCC: Sanitizer options", url: "https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html" },
    { label: "GDB documentation", url: "https://sourceware.org/gdb/documentation/" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
