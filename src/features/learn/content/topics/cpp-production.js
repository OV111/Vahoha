// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-production",
  title: "Production C++: build systems, testing and ecosystem",
  mystery: "A library worked perfectly on the developer's machine — then failed on CI with 'undefined reference'. Same code, same compiler version, different result. The difference wasn't the code — it was what the build system actually compiled. What did CMake know that the developer didn't?",
  minutes: 55,
  lang: "cpp",
  requires: ["cpp-syntax", "cpp-performance"],

  shortAnswer:
    "Production C++ is the toolchain: CMake target_* commands (per-target deps, not global flags), vcpkg/Conan for dependencies, GoogleTest/Catch2 for tests, GDB/LLDB + sanitizers for debugging, perf for profiling, clang-tidy for static analysis, and CI running everything on every commit.",

  ideas: [
    { id: "cmake-targets", text: "Modern CMake uses target_* commands — each target declares its own includes, libs, flags; no global pollution" },
    { id: "deps", text: "vcpkg/Conan manage dependencies — declare them, don't vendor or copy-paste" },
    { id: "testing", text: "GoogleTest/Catch2 for unit tests — test behavior, not implementation; CTest integrates with CMake" },
    { id: "debugging", text: "GDB/LLDB for breakpoints and inspection; sanitizers (ASan, UBSan, TSan) catch bugs at runtime" },
    { id: "profiling", text: "perf for system profiling, gprof for function-level; Compiler Explorer for assembly" },
    { id: "static-analysis", text: "clang-tidy catches bugs and enforces style — run in CI like lint" },
  ],

  misconceptions: [
    {
      id: "cmake-flags",
      belief: "CMake is just a wrapper for compiler flags",
      correction: "Modern CMake is target-based dependency management — targets declare requirements, transitive deps propagate. Global flags/includes are the old anti-pattern.",
    },
    {
      id: "vendor-deps",
      belief: "Vendor dependencies by copying source into your repo",
      correction: "Use a package manager — vcpkg or Conan declare dependencies, handle versions, transitive deps, and updates. Copy-pasting creates version hell.",
    },
    {
      id: "test-coverage",
      belief: "100% test coverage means bug-free code",
      correction: "Coverage measures lines executed, not correctness — you can cover every line with wrong assertions. Test behavior and edge cases, not just lines.",
    },
    {
      id: "printf-debug",
      belief: "printf debugging is fine for production issues",
      correction: "Use a real debugger — GDB/LLDB give breakpoints, backtraces, variable inspection. printf debugging is for quick local checks, not production investigation.",
    },
    {
      id: "sanitizers-debug",
      belief: "Sanitizers are only for development, not CI",
      correction: "Run sanitizers in CI — ASan catches memory bugs, UBSan catches UB, TSan catches races. They're cheap insurance against shipping bugs.",
    },
    {
      id: "boost-everything",
      belief: "Use Boost for everything — it's the standard library's bigger sibling",
      correction: "Boost is huge and slow to compile — use std:: equivalents where they exist (std::filesystem vs boost::filesystem). Abseil and fmt are lighter modern alternatives.",
    },
  ],

  sections: [
    {
      id: "cmake",
      title: "Modern CMake targets",
      simpler:
        "Old CMake was global flags — 'compile everything with -O2'. Modern CMake is per-target: each library/executable declares what it needs (includes, libraries, flags), and requirements propagate transitively. Like each package declaring its own ingredients.",
      blocks: [
        text(
          "cmake-1",
          `**Modern CMake** (3.x+) uses target-based commands — each target is self-contained:

\`\`\`cmake
add_library(math STATIC math.cpp)
target_include_directories(math PUBLIC include)
target_link_libraries(math PUBLIC fmt::fmt)

add_executable(app main.cpp)
target_link_libraries(app PRIVATE math)
\`\`\`cpp

- \`PUBLIC\` — needed by consumers; \`PRIVATE\` — internal only; \`INTERFACE\` — header-only requirements
- Transitive deps propagate automatically — app gets fmt through math
- No global \`include_directories\` or \`link_libraries\` — those are legacy

This prevents 'works on my machine' — each target knows exactly what it needs.`,
        ),
        {
          id: "cmake-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `# Modern CMakeLists.txt
cmake_minimum_required(VERSION 3.20)
project(myapp CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_library(core STATIC src/core.cpp)
target_include_directories(core PUBLIC include)

add_executable(app src/main.cpp)
target_link_libraries(app PRIVATE core)
target_compile_options(app PRIVATE -Wall -Wextra)

enable_testing()
add_test(NAME basic COMMAND app --test)`,
        },
        question(
          "q-cmake",
          "cmake-targets",
          "What does target_link_libraries(app PRIVATE core) mean?",
          {
            private: "app links core but doesn't expose it to consumers — PRIVATE = internal dep",
            public: "Everyone gets it",
            global: "Global linking",
          },
          "private",
          "PRIVATE = only this target uses it; PUBLIC = consumers too; INTERFACE = header-only requirement.",
          { difficulty: 2 }),
        realCase(
          "cmake-case",
          "The build that worked until it didn't",
          "A project used global include_directories and link_libraries. Adding a new library broke the build — its headers conflicted with another's, and linking order mattered.",
          "Global CMake commands leak requirements everywhere — every target sees every include/lib, causing conflicts and order-dependent linking.",
          "Global flags/includes don't express per-target dependencies — targets can't declare what they actually need.",
          "Refactored to target_* commands — each target declares its own includes/libs, transitive deps propagate correctly.",
        ),
      ],
    },
    {
      id: "deps-testing",
      title: "Dependencies and testing",
      simpler:
        "vcpkg/Conan are package managers for C++ — declare 'I need fmt 10.0' and they fetch, build, and link it. GoogleTest/Catch2 give you unit tests that run in CI. Test behavior, not implementation.",
      blocks: [
        text(
          "deps-1",
          `**Dependency managers**: vcpkg (Microsoft, manifest mode) or Conan — declare dependencies in \`vcpkg.json\` or \`conanfile.txt\`, they handle fetching, building, versioning, transitive deps. Never vendor source or copy-paste libraries.

**Testing**: GoogleTest (gtest) or Catch2 — write tests as code, run with CTest. Test **behavior** (public API, outputs) not implementation (internal state) — implementation tests break on refactoring.

\`\`\`cpp
TEST(MathTest, AddsCorrectly) {
  EXPECT_EQ(add(2, 3), 5);
}

// CMake
include(GoogleTest)
gtest_discover_tests(math_tests)
\`\`\``,
        ),
        {
          id: "deps-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// vcpkg.json — manifest mode
{
  "dependencies": ["fmt", "googletest", "nlohmann-json"]
}

// Conanfile.txt
[requires]
fmt/10.0.0
googletest/1.14.0

// Catch2 test
TEST_CASE("vector adds") {
  std::vector<int> v{1,2,3};
  REQUIRE(v.size() == 3);
}`,
        },
        question(
          "q-deps",
          "deps",
          "Why use a package manager instead of vendoring dependencies?",
          {
            versions: "Version management, transitive deps, updates — vendoring creates version hell",
            fast: "It's faster",
            simple: "It's simpler",
          },
          "versions",
          "Package managers handle versions, transitive dependencies, and updates — vendoring duplicates code and creates conflicts.",
          { difficulty: 1 }),
        question(
          "q-test",
          "testing",
          "What should unit tests verify?",
          {
            behavior: "Behavior — public API outputs and contracts, not internal implementation",
            coverage: "100% line coverage",
            internal: "Internal state",
          },
          "behavior",
          "Test what the code does, not how — implementation tests break on refactoring.",
          { difficulty: 1 }),
        realCase(
          "dep-case",
          "The dependency that broke everything",
          "A project vendored three libraries by copying source. An update to one broke compatibility with another — fixing it meant manually patching vendored code.",
          "Vendored deps have no version management — updates conflict, transitive deps are unmanaged, patches are manual.",
          "Copy-pasted source can't track versions or handle transitive dependencies.",
          "Switched to vcpkg manifest mode — declared dependencies, versions resolved automatically, updates are one command.",
        ),
      ],
    },
    {
      id: "debug-prof",
      title: "Debugging, sanitizers and profiling",
      simpler:
        "GDB/LLDB are interactive debuggers — breakpoints, backtraces, variable inspection. Sanitizers catch bugs at runtime (memory, UB, races). perf profiles where CPU time actually goes. clang-tidy is static analysis — catches bugs before runtime.",
      blocks: [
        text(
          "debug-1",
          `**Debuggers**: GDB (Linux) or LLDB (macOS/Windows) — breakpoints, step, backtrace, inspect variables, watchpoints. Learn them — printf debugging doesn't scale.

**Sanitizers** (compile-time instrumentation):
- AddressSanitizer (ASan) — memory errors, leaks, use-after-free
- UndefinedBehaviorSanitizer (UBSan) — UB, signed overflow, bad casts
- ThreadSanitizer (TSan) — data races

Run all three in CI — they catch bugs tests miss.

**Profiling**: \`perf record\`/\`perf report\` for system-level hotspots; gprof for function-level. **clang-tidy** for static analysis — catches bugs, enforces style, runs in CI like lint.`,
        ),
        {
          id: "debug-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Build with sanitizers
g++ -fsanitize=address,undefined -g main.cpp -o main

// GDB session
gdb ./app
(gdb) break main.cpp:42
(gdb) run
(gdb) bt        # backtrace
(gdb) print var # inspect

// perf profiling
perf record ./app
perf report     # hotspots`,
        },
        question(
          "q-sanitizers",
          "debugging",
          "Which sanitizer catches data races?",
          {
            tsan: "ThreadSanitizer (TSan) — -fsanitize=thread",
            asan: "AddressSanitizer",
            ubsan: "UndefinedBehaviorSanitizer",
          },
          "tsan",
          "TSan detects data races — compile with -fsanitize=thread and run your threaded code.",
          { difficulty: 1 }),
        realCase(
          "sanitizer-case",
          "The leak that ASan found in CI",
          "A service passed all tests but leaked memory slowly. ASan in CI caught it on the first run — a connection pool wasn't releasing on error paths.",
          "Manual testing never ran long enough to notice the leak — ASan instruments every allocation and reports leaks at exit.",
          "The leak was on an error path — tests covered happy paths, error paths leaked connections.",
          "Added ASan to CI — leak detected immediately with allocation stack trace pointing to the missing cleanup.",
        ),
      ],
    },
    {
      id: "ecosystem-ci",
      title: "Ecosystem and CI",
      simpler:
        "The C++ ecosystem provides battle-tested libraries — Boost for everything, Abseil for Google's internals, fmt for formatting. CI runs build, test, sanitizers, static analysis on every commit — catch bugs before they ship.",
      blocks: [
        text(
          "eco-1",
          `**Key libraries**: fmt (fast formatting, std::format's predecessor), Abseil (Google's core utilities), Boost (the everything library — but slow to compile), nlohmann/json (JSON), Catch2/GoogleTest (testing).

**CI pipeline** (GitHub Actions example):
- Build on multiple platforms/compilers
- Run tests (CTest)
- Sanitizers (ASan/UBSan/TSan builds)
- clang-tidy static analysis
- clang-format check

The goal: every commit is verified — builds clean, tests pass, no warnings, no sanitizer errors. Catch bugs in CI, not production.`,
        ),
        {
          id: "eco-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  build-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: cmake -B build -DCMAKE_BUILD_TYPE=Release
      - run: cmake --build build -j
      - run: cd build && ctest --output-on-failure
      - run: cmake --build build --target tidy`,
        },
        question(
          "q-ci",
          "static-analysis",
          "What should a C++ CI pipeline include?",
          {
            all: "Build + tests + sanitizers + static analysis + format check",
            build: "Just build",
            test: "Build and test",
          },
          "all",
          "Full CI: build, test, sanitizers (ASan/UBSan/TSan), clang-tidy, clang-format — catch everything before merge.",
          { difficulty: 1 }),
        realCase(
          "ci-case",
          "The PR that broke main",
          "A PR passed local tests but broke CI — a sanitizer error on a platform the dev didn't test. The bug reached main before anyone noticed.",
          "Local testing covered one platform/compiler — CI tests multiple configurations and catches platform-specific bugs.",
          "Testing on one machine misses platform/compiler differences — CI tests the matrix.",
          "Added sanitizers and multi-platform builds to CI — the bug was caught before merge, not after.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Modern CMake target_* commands — per-target requirements, transitive deps",
      "vcpkg/Conan for dependencies — never vendor or copy-paste",
      "GoogleTest/Catch2 for unit tests — test behavior not implementation",
      "GDB/LLDB for debugging; sanitizers in CI for bug catching",
      "perf for profiling; clang-tidy for static analysis",
      "Full CI: build + test + sanitizers + tidy + format",
    ],
    avoid: [
      "Global CMake flags/includes — use target_* commands",
      "Vendoring dependencies — use package managers",
      "Testing implementation details — test behavior/contracts",
      "printf debugging for production — use real debuggers",
      "Skipping sanitizers in CI — they're cheap insurance",
      "Boost when std:: or lighter libs exist — compile times matter",
    ],
  },

  explain: {
    prompt:
      "Explain production C++: modern CMake targets, dependency managers, testing, debugging/sanitizers/profiling, static analysis, and CI.",
    modelAnswer:
      "Modern CMake uses target_* commands — each target declares includes/libs/flags with PUBLIC/PRIVATE/INTERFACE visibility; transitive deps propagate. Dependency managers (vcpkg, Conan) declare and resolve deps — never vendor. Testing: GoogleTest/Catch2 with CTest — test behavior not implementation. Debugging: GDB/LLDB for interactive, sanitizers (ASan memory, UBSan UB, TSan races) in CI. Profiling: perf for system, gprof for functions, Compiler Explorer for assembly. Static analysis: clang-tidy in CI like lint. Ecosystem: fmt, Abseil, nlohmann/json. CI runs build+test+sanitizers+tidy+format on every commit — catch bugs before production.",
  },

  reviewQuestions: [
    reviewQuestion("r-cmake", "cmake-targets", "Modern CMake uses...", {
      targets: "target_* commands — per-target requirements, transitive deps",
      global: "Global flags",
      flags: "Compiler flags",
    }, "targets", "Each target declares its own needs — no global pollution.", { difficulty: 1 }),
    reviewQuestion("r-deps", "deps", "For dependencies, use...", {
      manager: "vcpkg/Conan — declare, don't vendor",
      vendor: "Copy source",
      manual: "Manual linking",
    }, "manager", "Package managers handle versions and transitive deps — vendoring creates hell.", { difficulty: 1 }),
    reviewQuestion("r-test", "testing", "Good unit tests verify...", {
      behavior: "Behavior — public API outputs, not internals",
      coverage: "100% coverage",
      internal: "Internal state",
    }, "behavior", "Test what code does, not how — implementation tests break on refactor.", { difficulty: 1 }),
    reviewQuestion("r-tsan", "debugging", "TSan catches...", {
      races: "Data races — compile with -fsanitize=thread",
      memory: "Memory leaks",
      ub: "Undefined behavior",
    }, "races", "ThreadSanitizer detects data races at runtime.", { difficulty: 1 }),
    reviewQuestion("r-prof", "profiling", "For system-level profiling use...", {
      perf: "perf record/report — shows where CPU time goes",
      gprof: "gprof — function-level",
      gdb: "GDB",
    }, "perf", "perf profiles the whole system — find real hotspots.", { difficulty: 2 }),
    reviewQuestion("r-ci", "static-analysis", "C++ CI should include...", {
      all: "Build + test + sanitizers + static analysis + format",
      build: "Just build",
      test: "Build and test",
    }, "all", "Full CI catches everything — bugs, style, platform issues before merge.", { difficulty: 1 }),
  ],

  summary: [
    "Modern CMake: target_* commands — per-target requirements, no globals",
    "vcpkg/Conan for deps — declare, don't vendor",
    "GoogleTest/Catch2 + CTest — test behavior not implementation",
    "GDB/LLDB debug; ASan/UBSan/TSan sanitizers in CI",
    "perf profiles hotspots; clang-tidy static analysis",
    "CI: build + test + sanitizers + tidy + format on every commit",
  ],

  sources: [
    { label: "CMake Documentation", url: "https://cmake.org/cmake/help/latest/" },
    { label: "Modern CMake", url: "https://cliutils.gitlab.io/modern-cmake/" },
    { label: "GoogleTest", url: "https://google.github.io/googletest/" },
    { label: "vcpkg", url: "https://learn.microsoft.com/en-us/vcpkg/" },
    { label: "Catch2", url: "https://catch2.org/" },
    { label: "clang-tidy", url: "https://clang.llvm.org/extra/clang-tidy/" },
  ],
};
