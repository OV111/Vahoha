// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-syntax",
  title: "C++ syntax and the compilation model",
  mystery: "A program compiled cleanly, linked cleanly, and then crashed instantly — the linker had silently picked a different `print` function from a system library instead of the one the programmer wrote. The code was 'correct'. What does the three-phase build model have to do with it?",
  minutes: 55,
  lang: "cpp",
  requires: [],

  shortAnswer:
    "C++ compiles in three phases — preprocessing (macros, includes), compilation to object files (one per translation unit), and linking (resolving symbols into an executable). Each .cpp file is an independent translation unit, which is why headers carry declarations and .cpp files carry definitions. Modern C++ adds namespaces, auto, the four named casts, and std::print/std::format on top of C's foundation. CMake is the standard build system; clangd powers editor intelligence.",

  ideas: [
    { id: "three-phases", text: "Preprocessing expands macros/includes; compilation produces .o files; linking resolves symbols into the executable" },
    { id: "translation-unit", text: "Each .cpp compiles independently — headers hold declarations shared across units, .cpp holds definitions" },
    { id: "odr", text: "The One Definition Rule: every non-inline function/variable may have exactly one definition across all translation units" },
    { id: "modern-basics", text: "auto deduces types; static_cast/reinterpret_cast/const_cast/dynamic_cast replace C-style casts; std::print/std::format replace iostream printf-style output" },
    { id: "cmake-clangd", text: "CMake generates build files for any platform; clangd gives VS Code autocomplete, errors and refactoring via compile_commands.json" },
  ],

  misconceptions: [
    {
      id: "header-source",
      belief: "You include other .cpp files to reuse their code",
      correction: "You include headers (.h/.hpp) with declarations. Including a .cpp duplicates its definitions in every unit that does it — an ODR violation waiting to explode at link time.",
    },
    {
      id: "cpp-is-c",
      belief: "C++ is just C with classes bolted on",
      correction: "C++ adds value semantics, RAII, templates, namespaces, exceptions and the STL — the idioms (not the syntax) are what make it different. Writing C-style C++ misses the point.",
    },
    {
      id: "auto-anything", belief: "auto means 'no type checking'",
      correction: "auto deduces the exact type at compile time — auto x = 5 is int, and the compiler still checks it fully. It never means 'variant' or 'any'.",
    },
  ],

  sections: [
    {
      id: "pipeline",
      title: "The three-phase build",
      simpler:
        "Think of compiling a book: the preprocessor is the editor who expands abbreviations and inserts shared chapters; the compiler is the typesetter producing one printed signature per author; the linker is the binder who merges all signatures into the final book and resolves 'see chapter 3' references.",
      blocks: [
        text(
          "pipe-1",
          `Every C++ program goes through three phases:

1. **Preprocessing** — the preprocessor handles \`#include\`, \`#define\` macros, and conditional compilation (\`#ifdef\`). Output: a single expanded source file per translation unit.

2. **Compilation** — each translation unit (usually one .cpp) compiles independently into an **object file** (.o/.obj) containing machine code plus a **symbol table** of defined and referenced names.

3. **Linking** — the linker merges object files, resolves every referenced symbol to exactly one definition, and produces the executable (or library).

\`\`\`bash
g++ -c main.cpp -o main.o     # compile only → object file
g++ main.o util.o -o app      # link objects → executable
\`\`\`

Why it matters: the compiler never sees other .cpp files. If \`main.cpp\` calls \`helper()\` defined in \`util.cpp\`, the compiler trusts the **declaration** it saw (usually via a header) and emits an unresolved symbol; the linker does the actual matching. A missing definition is a **linker error**, not a compiler error — 'undefined reference to helper()'.`,
        ),
        {
          id: "pipe-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// util.h — declaration only (the contract)
#pragma once
int add(int a, int b);

// util.cpp — definition (the implementation)
#include "util.h"
int add(int a, int b) { return a + b; }

// main.cpp — uses the declaration; never sees util.cpp's body
#include "util.h"
#include <print>
int main() {
  std::print("{}\n", add(2, 3));   // compiler emits call to symbol 'add'
}`,
        },
        question(
          "q-phases",
          "three-phases",
          "Which phase reports 'undefined reference to add()'?",
          {
            linker: "Linking — the compiler emitted the call but no object file defined the symbol",
            compile: "Compilation",
            preprocess: "Preprocessing",
          },
          "linker",
          "Each .cpp compiles alone; only the linker sees all object files and can report missing definitions.",
        ),
        question(
          "q-include-cpp",
          "translation-unit",
          "Why shouldn't you #include a .cpp file?",
          {
            odr: "Its definitions get duplicated into every translation unit that includes it — violating the One Definition Rule",
            slow: "It compiles slower",
            circular: "It always causes circular includes",
          },
          "odr",
          "Headers declare, .cpp defines. Including .cpp files copies definitions — link errors or subtle ODR bugs follow.",
          { difficulty: 2 },
        ),
        realCase(
          "pipe-case",
          "The build that worked on one machine",
          "A teammate's program linked fine; on CI it failed with 'undefined reference to Config::load'. The file config.cpp existed — it just wasn't in CMakeLists.txt.",
          "Locally the IDE compiled all files in the folder; CMake only built listed sources, so config.cpp's object file was never produced.",
          "The build listed sources explicitly; the new file was never added to the target.",
          "Adding config.cpp to add_executable() (or globbing sources) fixed it — the linker finally saw the definition.",
        ),
      ],
    },
    {
      id: "modern-basics",
      title: "Modern syntax: auto, casts, print",
      simpler:
        "auto is a 'let the compiler fill in the type' shortcut — the type is still exact and checked. The named casts are traffic signs telling the compiler (and readers) what kind of conversion you mean. std::print is type-safe output, unlike printf's %d guessing game.",
      blocks: [
        text(
          "modern-1",
          `**auto** deduces the type from the initializer — the result is the exact deduced type, fully checked:

\`\`\`cpp
auto x = 42;              // int
auto* p = new int(5);     // int*
auto& r = x;              // int&
const auto name = "cpp";  // const char*
\`\`\`

Use it for verbose types (iterators, lambdas); avoid it when the type carries meaning you should state explicitly.

**The four named casts** replace C-style \`(T)x\`:

- \`static_cast<T>(x)\` — safe conversions: number↔number, void*↔T*, base↔derived (down needs care)
- \`reinterpret_cast<T>(x)\` — bit-level reinterpretation: pointer↔integer, unrelated pointer types
- \`const_cast<T>(x)\` — add/remove const (almost always a design smell)
- \`dynamic_cast<T>(x)\` — runtime-checked downcast for polymorphic types; returns nullptr on failure

**std::print / std::format** (C++23/20) — type-safe, no format-string mismatches:

\`\`\`cpp
#include <print>
std::print("name={} age={}\\n", name, age);       // {} deduces types
std::println("{}", std::format("{:.2f}", 3.14159)); // format returns string
\`\`\`\n\nvs \`printf("%d %s", name, age)\` — wrong order/type = UB, not a compile error.`,
        ),
        {
          id: "modern-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `#include <print>
#include <format>
#include <string>
#include <vector>

int main() {
  auto items = std::vector{1, 2, 3};        // std::vector<int>
  auto it = items.begin();                   // iterator type is unspellable — auto saves you

  double d = 3.99;
  int i = static_cast<int>(d);               // 3 — defined truncation
  // int j = (int)d;                         // C-style — works but hides intent

  void* raw = &i;
  int* back = static_cast<int*>(raw);        // void* round-trip is fine

  std::print("pi≈{:.3f}, vec size={}\n", 3.14159, items.size());
  auto msg = std::format("{} has {} items", "vec", items.size());
}`,
        },
        question(
          "q-auto",
          "modern-basics",
          "What does `auto x = expr;` do?",
          {
            deduce: "Deduce the exact type of expr at compile time — fully type-checked",
            variant: "Creates a variant/any type",
            runtime: "Decides the type at runtime",
          },
          "deduce",
          "auto is compile-time deduction — auto x = 5 is int, not 'whatever'.",
        ),
        question(
          "q-cast-choice",
          "modern-basics",
          "You need to downcast a Base* to Derived* with runtime checking. Which cast?",
          {
            dyn: "dynamic_cast<Derived*> — returns nullptr if the object isn't actually Derived",
            static: "static_cast<Derived*>",
            reinterp: "reinterpret_cast<Derived*>",
          },
          "dyn",
          "dynamic_cast checks the vtable at runtime — safe for polymorphic downcasts; the others trust you blindly.",
        ),
        question(
          "q-print",
          "modern-basics",
          "Why prefer std::print over printf?",
          {
            safe: "Type-safe {} placeholders — mismatched args are compile errors, not UB",
            fast: "It's faster",
            pretty: "Prettier output",
          },
          "safe",
          "printf's %d/%s contract is unchecked — wrong types cause undefined behavior. std::print deduces argument types.",
          { difficulty: 2 },
        ),
        realCase(
          "modern-case",
          "The printf that printed garbage",
          "A logging call used printf(\"%d\", user.id) where id was std::string. On one platform it printed a pointer; on another, garbage.",
          "Log analysis broke; the 'impossible' type mismatch was never caught because printf takes varargs with no checking.",
          "C-style varargs can't verify argument types — %d with a string is UB that happens to 'work' sometimes.",
          "std::print(\"id={}\", user.id) made the type part of the call — the compiler now rejects mismatches outright.",
        ),
      ],
    },
    {
      id: "setup",
      title: "Build setup: flags, CMake, clangd",
      simpler:
        "g++ flags are the dials on the compiler — -O2 for speed, -Wall for warnings, -std for the language version, -g for debugging. CMake is the universal translator that turns 'build this project' into the right commands for make, ninja, or your IDE. clangd is the brain that makes your editor understand C++.",
      blocks: [
        text(
          "setup-1",
          `**Essential g++ flags**:

- \`-std=c++23\` (or c++20) — language version; always set it explicitly
- \`-Wall -Wextra -Wpedantic\` — enable the useful warnings
- \`-O2\` / \`-O0\` — optimization level (O0 for debugging, O2+ for release)
- \`-g\` — debug info for gdb/lldb
- \`-c\` — compile only, no link
- \`-o name\` — output name

\`\`\`bash
g++ -std=c++23 -Wall -Wextra -O2 -g main.cpp util.cpp -o app
\`\`\`

**CMake** generates build files portably:

\`\`\`cmake
cmake_minimum_required(VERSION 3.20)
project(contactbook CXX)
set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
add_executable(contactbook src/main.cpp src/contacts.cpp)
target_include_directories(contactbook PRIVATE src)
\`\`\`

\`\`\`bash
cmake -B build -G Ninja     # configure → build/
cmake --build build         # compile + link
\`\`\`

**clangd** (the language server) gives VS Code autocomplete, go-to-definition, and inline errors. It needs \`compile_commands.json\` — generated by \`cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON\`. Install the clangd extension and point it at that file; IntelliSense then understands your whole project, not just open files.`,
        ),
        {
          id: "setup-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// .clangd config or CMake handles this; VS Code settings:
// "C_Cpp.intelliSense.engine": "disabled"  // let clangd own it

// CMakeLists.txt — the modern pattern
cmake_minimum_required(VERSION 3.28)
project(myproject CXX)
set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)   # for clangd

add_library(core STATIC src/core.cpp)   # library target
target_include_directories(core PUBLIC include)  # PUBLIC = consumers see it

add_executable(app src/main.cpp)
target_link_libraries(app PRIVATE core)  # PRIVATE = internal dep`,
        },
        question(
          "q-std-flag",
          "cmake-clangd",
          "Why set CMAKE_CXX_STANDARD explicitly?",
          {
            version: "Without it the compiler picks its default — often an old standard missing C++20/23 features",
            speed: "It compiles faster",
            warnings: "It enables warnings",
          },
          "version",
          "Compiler defaults lag behind — features like std::print need -std=c++23; guessing the default is a silent portability bug.",
        ),
        question(
          "q-compile-commands",
          "cmake-clangd",
          "What does compile_commands.json give clangd?",
          {
            flags: "The exact compile command per file — include paths, defines, standard — so IntelliSense sees your real build",
            speed: "Faster builds",
            deps: "Dependency list",
          },
          "flags",
          "clangd replays each file's real compile command — wrong/missing flags mean wrong autocomplete and phantom errors.",
          { difficulty: 2 },
        ),
        realCase(
          "setup-case",
          "The code that compiled on my machine",
          "A dev used std::print (C++23) without setting the standard. Their GCC defaulted to gnu++17 — worked locally because a newer compiler was installed; CI used an older one and failed.",
          "CI broke on a feature that 'worked' locally — the standard was never pinned anywhere.",
          "No explicit -std / CMAKE_CXX_STANDARD — each compiler chose its own default dialect.",
          "Pinning CMAKE_CXX_STANDARD 23 in CMake made the requirement explicit — every platform compiles the same language version.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Three-phase model: preprocess → compile per translation unit → link — know which phase reports which error",
      "Headers for declarations, .cpp for definitions; never #include .cpp files",
      "auto for verbose/unspellable types; explicit types when the type carries meaning",
      "static_cast for safe conversions, dynamic_cast for checked downcasts, reinterpret_cast only when you mean bits",
      "std::print/std::format over printf — type-safe output",
      "CMake for portable builds; clangd + compile_commands.json for editor intelligence; always set the standard explicitly (-std=c++23 / CMAKE_CXX_STANDARD)",
    ],
    avoid: [
      "C-style (T)x casts — they hide intent and bypass safety",
      "Relying on compiler default standards — pin it in CMake or flags",
      "printf-style format strings — type mismatches are UB",
      "Including implementation files — duplicate definitions, ODR violations",
    ],
  },

  explain: {
    prompt: "Explain the three-phase C++ build model, translation units and the ODR, modern syntax essentials (auto, casts, std::print), and the standard tooling setup (CMake, clangd).",
    modelAnswer:
      "C++ compiles in three phases: preprocessing expands macros and includes; compilation turns each translation unit (.cpp) into an object file with machine code and a symbol table; linking merges objects, resolves every symbol to exactly one definition, and emits the executable. Because units compile independently, headers carry declarations shared across units while .cpp files carry definitions — including a .cpp duplicates its definitions and violates the One Definition Rule. Modern syntax: auto deduces the exact type at compile time (not 'any'); the four named casts express intent — static_cast for safe conversions, dynamic_cast for runtime-checked polymorphic downcasts, reinterpret_cast for bit-level punning, const_cast for const removal; std::print/std::format give type-safe output where printf's unchecked varargs cause UB on mismatches. Tooling: set the standard explicitly (CMAKE_CXX_STANDARD 23), use -Wall -Wextra, let CMake generate portable build files for make/ninja/IDEs, and give clangd compile_commands.json (via CMAKE_EXPORT_COMPILE_COMMANDS) for accurate IntelliSense.",
  },

  reviewQuestions: [
    reviewQuestion("r-phases", "three-phases", "'Undefined reference' is reported by...", { linker: "The linker — no object file defined the symbol", compiler: "The compiler", preprocessor: "The preprocessor" }, "linker", "Each unit compiles alone; only linking sees all definitions."),
    reviewQuestion("r-tu", "translation-unit", "You share declarations via...", { headers: "Headers (.h/.hpp); .cpp files stay independent", cpp: "Including .cpp files", both: "Both equally" }, "headers", "Headers declare, .cpp defines — including .cpp duplicates definitions."),
    reviewQuestion("r-auto", "modern-basics", "auto deduces...", { exact: "The exact type at compile time — fully checked", any: "An any/variant type", runtime: "At runtime" }, "exact", "auto x = 5 is int; the compiler still checks everything."),
    reviewQuestion("r-cast", "modern-basics", "Checked downcast Base*→Derived* uses...", { dyn: "dynamic_cast — nullptr on failure", static: "static_cast", reinterp: "reinterpret_cast" }, "dyn", "dynamic_cast verifies via vtable at runtime."),
    reviewQuestion("r-print", "modern-basics", "std::print beats printf because...", { safe: "{} placeholders are type-checked — mismatches are compile errors", fast: "Faster", pretty: "Prettier" }, "safe", "printf varargs can't verify types — UB on mismatch."),
    reviewQuestion("r-clangd", "cmake-clangd", "clangd needs compile_commands.json for...", { flags: "Each file's real compile flags — includes, defines, standard", speed: "Speed", deps: "Dependencies" }, "flags", "It replays real compile commands for accurate IntelliSense."),
  ],

  summary: [
    "Three phases: preprocess → compile per translation unit → link",
    "Headers declare, .cpp defines; including .cpp violates the ODR",
    "auto deduces exact types; named casts express conversion intent",
    "std::print/std::format are type-safe; printf mismatches are UB",
    "Pin the C++ standard; -Wall -Wextra for warnings",
    "CMake for portable builds; clangd + compile_commands.json for IDE smarts",
  ],

  sources: [
    { label: "cppreference: Phases of translation", url: "https://en.cppreference.com/w/cpp/language/translation_phases" },
    { label: "cppreference: One Definition Rule", url: "https://en.cppreference.com/w/cpp/language/definition" },
    { label: "cppreference: std::print", url: "https://en.cppreference.com/w/cpp/io/print" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "CMake documentation", url: "https://cmake.org/cmake/help/latest/" },
  ],
};
