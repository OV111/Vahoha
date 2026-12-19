// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-modules",
  title: "C++ modules",
  mystery: "A project has 500 headers — every .cpp recompiles all of them, taking 20 minutes. Modules promise 'import what you need' with compiled interfaces — no header re-parsing, no macro pollution, faster builds. But after 5 years, why isn't everyone using them?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-compilation", "cpp-tooling"],

  shortAnswer:
    "C++20 modules replace #include with import — compiled module interfaces (.cppm files) export declarations, importers get binary interfaces not source. Faster builds (no re-parsing headers), no macro leakage, true encapsulation. BUT: compiler support is still maturing (CMake 3.28+ helps), tooling lags, and migration from headers is non-trivial. Header units offer a bridge.",

  ideas: [
    { id: "module-interface", text: "Module interface unit (.cppm) exports declarations via export — compiled once, imported as binary" },
    { id: "import-vs-include", text: "import gets compiled interface — no macro pollution, no re-parsing, faster; #include still works for legacy" },
    { id: "cmake-modules", text: "CMake 3.28+ has first-class module support — CXX_SCAN_FOR_MODULES, import std" },
    { id: "header-units", text: "Header units let you import existing headers as modules — migration bridge" },
    { id: "partial-support", text: "Compiler support still maturing — GCC/Clang/MSVC differ; check your toolchain before adopting" },
  ],

  misconceptions: [
    {
      id: "modules-ready",
      belief: "C++20 modules are fully ready for production",
      correction: "Support is improving but still partial — compiler bugs, tooling gaps, and ecosystem libraries mostly lack modules. Evaluate per-project.",
    },
    {
      id: "modules-faster-always",
      belief: "Modules always make builds faster",
      correction: "Modules help large projects with many headers — for small projects or header-light code, benefit is minimal and tooling friction may outweigh.",
    },
    {
      id: "import-std-everywhere",
      belief: "import std is universally supported",
      correction: "import std requires C++23+ and recent compilers — not all toolchains support it yet. Check compiler version.",
    },
  ],

  sections: [
    {
      id: "interface",
      title: "Module interface units",
      simpler: "A module interface unit (.cppm file) is like a header but compiled — it exports declarations that importers get as binary, not source. No macro pollution, no re-parsing.",
      blocks: [
        text("mi-1", `**Module interface unit** (.cppm):\n\n\`\`\`cpp\nexport module mylib;\n\nexport int add(int a, int b);\nexport class Widget { public: void run(); };\n\`\`\`cpp\n\n- \`export\` marks public interface\n- Compiled ONCE into binary module interface\n- Importers get declarations, not source — no macro leakage\n- \`import mylib;\` replaces \`#include <mylib.h>\``),
        { id: "mi-code", type: "code", lang: "cpp", runnable: false, source: `// mylib.cppm — interface:
export module mylib;
export int add(int, int);

// mylib.cpp — implementation:
module;
#include <cstdio>
module mylib;
int add(int a, int b) { return a + b; }

// user.cpp:
import mylib;
int main() { return add(1, 2); }` },
        question("q-mi", "module-interface", "Module interface unit provides...", {
          binary: "Compiled binary interface — no source re-parsing, no macros",
          header: "Same as header",
          faster: "Always faster",
        }, "binary", "export declarations compiled once — importers get binary interface, not source text.", { difficulty: 2 }),
        realCase("mi-case", "The header that poisoned everything", "A library header defined macros that conflicted with user code — every includer got polluted. Debugging took days to find the macro.", "#include leaks macros and declarations — no encapsulation boundary.", "Header's macros/names visible to all includers.", "Module interface exports only intended declarations — no macro leakage."),
      ],
    },
    {
      id: "import",
      title: "import vs #include",
      simpler: "#include pastes source text — every .cpp re-parses all headers. import gives a compiled interface — the compiler reads binary, not source. Faster builds, cleaner dependencies, true encapsulation.",
      blocks: [
        text("imp-1", `**import vs #include**:\n\n| #include | import |\n|---|---|\n| Pastes source | Compiled interface |\n| Macros leak | No macros |\n| Re-parsed per TU | Parsed once |\n| Order-dependent | Order-independent |\n| Always works | Needs module support |\n\nimport std (C++23) gives standard library as module — faster than 100+ headers.`),
        { id: "imp-code", type: "code", lang: "cpp", runnable: false, source: `// Old way:
#include <vector>
#include <string>
#include <algorithm>
// 100+ headers re-parsed per TU

// Modules way:
import std;  // C++23 — one import
// or:
import mylib;` },
        question("q-imp", "import-vs-include", "import advantage over #include...", {
          compiled: "Compiled interface — faster, no macro pollution, encapsulation",
          same: "Same thing",
          syntax: "Different syntax only",
        }, "compiled", "Binary interface vs source pasting — faster builds, cleaner boundaries.", { difficulty: 2 }),
        realCase("imp-case", "The build that took 20 minutes", "A large project had 500 headers — every file re-parsed all of them. Clean builds took 20+ minutes.", "Header re-parsing per translation unit — O(headers × files) compile time.", "#include model requires re-parsing headers for every TU.", "Modules compile interfaces once — importers read binary, massive speedup for large projects."),
      ],
    },
    {
      id: "cmake-migration",
      title: "CMake and migration",
      simpler: "CMake 3.28+ has first-class module support — scans for imports automatically. Header units let you import existing headers as modules — a migration bridge. Full migration is gradual: modules for new code, headers for legacy.",
      blocks: [
        text("cm-1", `**CMake module support** (3.28+):\n\n- \`CXX_SCAN_FOR_MODULES\` — auto-detects imports\n- \`FILE_SET CXX_MODULES\` — declare module files\n- \`import std\` support with recent compilers\n\n**Migration path**:\n1. New code → modules\n2. Existing headers → header units (import as modules)\n3. Gradual conversion — modules and headers coexist`),
        { id: "cm-code", type: "code", lang: "cpp", runnable: false, source: `# CMakeLists.txt:
cmake_minimum_required(VERSION 3.28)
project(myapp CXX)
set(CMAKE_CXX_SCAN_FOR_MODULES ON)

add_library(mylib mylib.cppm mylib.cpp)
add_executable(app main.cpp)
target_link_libraries(app mylib)` },
        question("q-cm", "cmake-modules", "CMake module support requires...", {
          version: "CMake 3.28+ with CXX_SCAN_FOR_MODULES",
          any: "Any CMake",
          manual: "Manual everything",
        }, "version", "CMake 3.28 added first-class module scanning — FILE_SET CXX_MODULES, automatic dependency tracking.", { difficulty: 2 }),
        realCase("cm-case", "The migration that stalled", "A team tried converting all headers to modules at once — hit compiler bugs, broke builds, reverted after weeks.", "Big-bang migration — modules immature, tooling gaps caused cascading failures.", "Attempted full conversion instead of gradual adoption.", "Started with new modules only — headers remain for legacy, incremental migration."),
      ],
    },
    {
      id: "status",
      title: "Current support status",
      simpler: "Modules are C++20 but support is still maturing — GCC, Clang, MSVC each have partial implementations. import std needs C++23 + recent compilers. Evaluate per-project; don't rewrite working header code just for modules.",
      blocks: [
        text("st-1", `**Support status** (as of 2024-2025):\n\n- **MSVC**: most mature module support\n- **Clang**: good support, improving\n- **GCC**: partial — lagging behind\n- **import std**: C++23, recent compilers only\n- **Tooling**: clangd, CMake improving but gaps remain\n\nRecommendation: modules for NEW code in compatible projects; keep headers for legacy and portability.`),
        { id: "st-code", type: "code", lang: "cpp", runnable: false, source: `// Check compiler support:
g++ --version  # GCC 14+ has partial modules
clang++ --version  # Clang 16+ better support
# MSVC: /interface flag for module interface units` },
        question("q-st", "partial-support", "Module support status...", {
          partial: "Improving but partial — MSVC best, GCC lagging, import std needs C++23",
          ready: "Fully ready",
          dead: "Abandoned",
        }, "partial", "C++20 feature with maturing support — evaluate per toolchain before adopting.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Modules for new code in compatible projects",
      "import std (C++23) for faster standard library builds",
      "Header units to migrate existing headers incrementally",
      "CMake 3.28+ for module-aware builds",
      "When build times dominate development workflow",
      "For encapsulation — modules hide implementation better than headers",
    ],
    avoid: [
      "Big-bang migration — adopt gradually",
      "Modules when portability matters — headers still universal",
      "import std without checking compiler support",
      "Assuming modules are 'just better headers' — tooling lags",
      "Rewriting working code solely for modules",
    ],
  },

  explain: {
    prompt: "Explain C++ modules: interface units, import vs include, CMake support, migration path, and current adoption status.",
    modelAnswer: "Module interface units (.cppm) export declarations via export — compiled once into binary interface. import replaces #include — no macro pollution, no source re-parsing, faster builds, true encapsulation. CMake 3.28+ has CXX_SCAN_FOR_MODULES for automatic dependency tracking. Migration: new code uses modules, existing headers via header units, gradual adoption. Support is partial — MSVC most mature, GCC lagging, import std needs C++23. Evaluate per-project; don't rewrite working header code just for modules.",
  },

  reviewQuestions: [
    reviewQuestion("r-mi", "module-interface", "Module interface provides...", { binary: "Compiled binary interface", header: "Header", source: "Source" }, "binary", "No re-parsing, no macros."),
    reviewQuestion("r-imp", "import-vs-include", "import vs #include...", { compiled: "Compiled vs source pasting", same: "Same", syntax: "Syntax" }, "compiled", "Faster, encapsulated, no macros."),
    reviewQuestion("r-cm", "cmake-modules", "CMake modules need...", { version: "3.28+ with CXX_SCAN_FOR_MODULES", any: "Any", manual: "Manual" }, "version", "First-class module scanning."),
    reviewQuestion("r-st", "partial-support", "Module support is...", { partial: "Partial — MSVC best, GCC lagging", ready: "Ready", dead: "Dead" }, "partial", "Maturing — evaluate per toolchain."),
    reviewQuestion("r-mig", "header-units", "Header units enable...", { bridge: "Import headers as modules — migration bridge", replace: "Replace headers", speed: "Speed" }, "bridge", "Gradual migration path."),
    reviewQuestion("r-std", "partial-support", "import std requires...", { cpp23: "C++23 + recent compiler", cpp20: "C++20", any: "Any" }, "cpp23", "Standard library as module — newest feature."),
  ],

  summary: [
    "Modules = compiled interfaces, not source headers",
    "import replaces #include — faster, encapsulated",
    "CMake 3.28+ has first-class module support",
    "Header units = migration bridge from headers",
    "Support partial — MSVC best, import std needs C++23",
    "Adopt gradually — don't rewrite working code",
  ],

  sources: [
    { label: "cppreference: Modules", url: "https://en.cppreference.com/w/cpp/language/modules" },
    { label: "CMake: CXX Modules", url: "https://cmake.org/cmake/help/latest/prop_tgt/CXX_SCAN_FOR_MODULES.html" },
    { label: "cppreference: import", url: "https://en.cppreference.com/w/cpp/language/import" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
