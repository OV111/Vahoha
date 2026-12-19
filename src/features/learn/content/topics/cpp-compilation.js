// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-compilation",
  title: "C++ compilation: preprocessing, compiling, linking",
  mystery: "A program compiled cleanly, linked cleanly, and then crashed instantly — the linker had silently picked a different print function from a system library instead of the one the programmer wrote. The code was 'correct'. What does the three-phase build model have to do with it?",
  minutes: 45,
  lang: "cpp",
  requires: [],

  shortAnswer:
    "C++ builds in three phases: preprocessing expands macros/includes into one file per translation unit; compilation makes an object file per unit; linking merges objects, resolves symbols, emits the executable. Each .cpp is independent — headers declare, .cpp defines, and including a .cpp violates the ODR. Key flags: -std=c++20, -O2, -Wall -Wextra -Werror, -g, sanitizers.",

  ideas: [
    { id: "three-phases", text: "Preprocessing expands macros/includes; compilation produces .o files; linking resolves symbols into the executable" },
    { id: "translation-unit", text: "Each .cpp compiles independently — headers hold declarations shared across units, .cpp holds definitions" },
    { id: "odr", text: "The One Definition Rule: every non-inline function or variable may have exactly one definition across all translation units" },
    { id: "link-errors", text: "'Undefined reference' is a link error — no object file defined the symbol; 'multiple definition' means the ODR was violated" },
    { id: "gpp-flags", text: "g++ flags are the dials: -std=c++20 sets the language version, -O2 optimizes, -Wall -Wextra warn, -g debugs" },
  ],

  misconceptions: [
    {
      id: "include-cpp",
      belief: "You #include other .cpp files to reuse their code",
      correction: "You include headers (.h/.hpp) with declarations. Including a .cpp duplicates its definitions in every unit that does it — an ODR violation waiting to explode at link time.",
    },
    {
      id: "compiler-does-all",
      belief: "The compiler builds the whole program in one step",
      correction: "Compilation is per translation unit — each .cpp becomes an object file independently. Linking is a separate phase that merges them and resolves symbols.",
    },
    {
      id: "default-standard",
      belief: "The compiler's default C++ standard is fine",
      correction: "Defaults vary and lag — GCC/Clang may default to an old standard missing C++20 features. Always set -std=c++20 (or newer) explicitly.",
    },
    {
      id: "link-order",
      belief: "Link order doesn't matter",
      correction: "Static libraries resolve symbols left-to-right — a library must come after the objects that reference it. Order matters for .a files.",
    },
  ],

  sections: [
    {
      id: "pipeline",
      title: "The three-phase build",
      simpler:
        "Think of compiling a book: the preprocessor is the editor who expands abbreviations and inserts shared chapters; the compiler is the typesetter producing one printed signature per author; the linker is the binder who merges all signatures and resolves 'see chapter 3' references.",
      blocks: [
        text(
          "pipe-1",
          `Every C++ program goes through three phases:

1. **Preprocessing** — the preprocessor handles \`#include\`, \`#define\` macros, and conditional compilation (\`#ifdef\`). Output: a single expanded source file per translation unit.

2. **Compilation** — each translation unit (usually one .cpp) compiles independently into an **object file** (.o/.obj) containing machine code plus a **symbol table** of defined and referenced names.

3. **Linking** — the linker merges object files, resolves every referenced symbol to exactly one definition, and produces the executable (or library).

\`\`\`bash
g++ -c main.cpp -o main.o     # compile only -> object file
g++ main.o util.o -o app      # link objects -> executable
\`\`\``,
        ),
        {
          id: "pipe-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// main.cpp
#include "util.h"   // preprocessor pastes util.h's text here
int main() {
  return add(2, 3);  // declared in util.h, defined in util.cpp
}

// util.cpp — separate translation unit
int add(int a, int b) { return a + b; }`,
        },
        question(
          "q-phases",
          "three-phases",
          "'Undefined reference to add' is reported by...",
          {
            linker: "The linker — no object file defined the symbol",
            compiler: "The compiler",
            preprocessor: "The preprocessor",
          },
          "linker",
          "Each unit compiles alone; only linking sees all definitions. A missing definition surfaces as a link error.",
          { difficulty: 1 }),
        realCase(
          "pipe-case",
          "The build that worked on one machine",
          "A teammate's program linked fine; on CI it failed with 'undefined reference to Config::load'. The file config.cpp existed — it just wasn't in CMakeLists.txt.",
          "Locally the IDE compiled all files in the folder; CMake only built listed sources, so config.cpp's object file was never produced.",
          "The build listed sources explicitly; the new file was never added to the target.",
          "Adding config.cpp to add_executable() fixed it — the linker finally saw the definition.",
        ),
      ],
    },
    {
      id: "tu-odr",
      title: "Translation units and the ODR",
      simpler:
        "Each .cpp file is a self-contained world — it can't see other .cpp files' internals. Headers are the shared bulletin board: declarations everyone can read, definitions kept in one place.",
      blocks: [
        text(
          "tu-1",
          `A **translation unit** is one .cpp after preprocessing — includes and macros expanded into a single file. Units compile independently and can't see each other's internals; that's why headers exist.

The **One Definition Rule**: every non-inline function, variable, or class member may have exactly **one definition** across all translation units. \`inline\` functions and templates are exempt — the compiler merges their identical definitions.

Violating the ODR doesn't always error — sometimes it links and produces subtle bugs (two different 'same' functions). It's undefined behavior territory.`,
        ),
        {
          id: "tu-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// util.h — declarations shared by all units
#pragma once
int add(int a, int b);

// util.cpp — THE definition (exactly one)
#include "util.h"
int add(int a, int b) { return a + b; }

// main.cpp — uses the declaration
#include "util.h"
int main() { return add(1, 2); }`,
        },
        question(
          "q-odr",
          "odr",
          "Why can't two .cpp files both define `int add(int,int)`?",
          {
            odr: "ODR violation — two definitions of the same symbol; linker error or subtle UB",
            slow: "It compiles slower",
            fine: "It's fine — they're separate",
          },
          "odr",
          "The linker needs exactly one definition per symbol. Two .cpp definitions = 'multiple definition' error or worse.",
          { difficulty: 2 }),
        text(
          "tu-2",
          `Headers should contain **declarations** (what exists) — classes, function prototypes, inline functions, templates. Implementation details go in .cpp files. \`#pragma once\` or include guards prevent double-inclusion within one unit.`,
        ),
      ],
    },
    {
      id: "flags",
      title: "g++ flags that matter",
      simpler:
        "g++ flags are the dials on the compiler — -std picks the language version, -O2 tunes for speed, -Wall turns on warnings, -g adds debug info. Get them wrong and you compile the wrong language or ship bugs.",
      blocks: [
        text(
          "flags-1",
          `The flags that matter daily:

- \`-std=c++20\` — language version; always set it explicitly
- \`-O0\` debug, \`-O2\`/\`-O3\` optimized release
- \`-Wall -Wextra\` — enable warnings (unused vars, sign compare, etc.)
- \`-g\` — debug symbols for GDB
- \`-Werror\` — warnings become errors (CI-friendly)
- \`-fsanitize=address,undefined\` — runtime bug detection

\`\`\`bash
g++ -std=c++20 -O2 -Wall -Wextra -g main.cpp util.cpp -o app
\`\`\``,
        ),
        {
          id: "flags-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Without -std, compiler picks its default — maybe C++14
// auto x = std::vector{1,2,3};  // CTAD needs C++17+

// With -Wall -Wextra:
int x;
if (x = 5) {}  // warning: assignment in condition

// -Werror turns that warning into a build failure`,
        },
        question(
          "q-flags",
          "gpp-flags",
          "Why set -std=c++20 explicitly instead of relying on defaults?",
          {
            version: "Defaults vary by compiler/version and lag — you might compile an older standard missing features",
            speed: "It's faster",
            warn: "It adds warnings",
          },
          "version",
          "Compiler defaults differ and lag — explicit -std pins the language version so code compiles the same everywhere.",
          { difficulty: 1 }),
        question(
          "q-werror",
          "gpp-flags",
          "What does -Werror do?",
          {
            errors: "Treats warnings as errors — build fails on any warning",
            more: "Enables more warnings",
            none: "Nothing",
          },
          "errors",
          "-Werror promotes warnings to errors — CI catches sloppy code before merge.",
          { difficulty: 1 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Headers for declarations, .cpp for definitions — never #include .cpp",
      "#pragma once or include guards in every header",
      "-std=c++20 explicitly in every build",
      "-Wall -Wextra always; -Werror in CI",
      "-g for debug builds, -O2/-O3 for release",
      "Understand which phase reports which error — preprocessor/compiler/linker",
    ],
    avoid: [
      "Relying on compiler default standards — pin it explicitly",
      "Including .cpp files — ODR violations",
      "Ignoring linker errors as 'compiler bugs' — they're symbol resolution failures",
      "Global variables in headers without inline — multiple definitions",
      "Assuming link order doesn't matter for static libraries",
    ],
  },

  explain: {
    prompt:
      "Explain the three-phase C++ build (preprocessing, compilation, linking), translation units, the ODR, and essential g++ flags.",
    modelAnswer:
      "C++ compiles in three phases: preprocessing expands macros and includes into one file per translation unit; compilation turns each unit into an object file with machine code and a symbol table; linking merges objects, resolves every symbol to exactly one definition, and emits the executable. Each .cpp is an independent translation unit — headers carry declarations shared across units while .cpp files carry definitions; including a .cpp duplicates definitions and violates the One Definition Rule. Essential flags: -std=c++20 pins the language version (defaults lag), -O0/-O2/-O3 control optimization, -Wall -Wextra enable warnings, -Werror makes them fatal, -g adds debug symbols, -fsanitize=address,undefined catches runtime bugs.",
  },

  reviewQuestions: [
    reviewQuestion("r-phases", "three-phases", "The three phases are...", {
      pcl: "Preprocessing -> compilation -> linking",
      cli: "Compile -> link -> include",
      lcp: "Linking -> compiling -> preprocessing",
    }, "pcl", "Preprocess expands includes/macros, compile makes .o files, link merges into executable.", { difficulty: 1 }),
    reviewQuestion("r-tu", "translation-unit", "A translation unit is...", {
      cpp: "One .cpp after preprocessing — includes and macros expanded",
      header: "A header file",
      program: "The whole program",
    }, "cpp", "Each .cpp becomes one TU — compiles independently, can't see other TUs' internals.", { difficulty: 1 }),
    reviewQuestion("r-odr", "odr", "The ODR says...", {
      one: "One definition per symbol across all translation units",
      many: "Many definitions allowed",
      header: "Headers can't have definitions",
    }, "one", "Exactly one definition per non-inline function/variable — violations cause link errors or UB.", { difficulty: 2 }),
    reviewQuestion("r-linkerr", "link-errors", "'Undefined reference' means...", {
      missing: "No object file defined the symbol — link-time error",
      syntax: "Syntax error",
      runtime: "Runtime crash",
    }, "missing", "The linker couldn't find a definition — check the file is compiled and linked.", { difficulty: 1 }),
    reviewQuestion("r-std", "gpp-flags", "Always set -std because...", {
      default: "Compiler defaults lag and vary — pin the version explicitly",
      speed: "It's faster",
      warn: "Adds warnings",
    }, "default", "Defaults differ per compiler — explicit -std=c++20 ensures consistent language version.", { difficulty: 1 }),
    reviewQuestion("r-werror", "gpp-flags", "-Werror does...", {
      promote: "Promotes warnings to errors — build fails on warnings",
      enable: "Enables warnings",
      none: "Nothing",
    }, "promote", "Warnings become fatal — CI catches sloppy code before merge.", { difficulty: 1 }),
  ],

  summary: [
    "Three phases: preprocess -> compile per TU -> link into executable",
    "Headers declare, .cpp defines; including .cpp violates the ODR",
    "'Undefined reference' = link error; 'multiple definition' = ODR violation",
    "-std=c++20 explicit; -Wall -Wextra -Werror for warnings; -g for debug",
    "Each TU compiles independently — headers are the shared interface",
  ],

  sources: [
    { label: "cppreference: Phases of translation", url: "https://en.cppreference.com/w/cpp/language/translation_phases" },
    { label: "cppreference: One Definition Rule", url: "https://en.cppreference.com/w/cpp/language/definition" },
    { label: "cppreference: Inline functions", url: "https://en.cppreference.com/w/cpp/language/inline" },
    { label: "GCC manual: Options", url: "https://gcc.gnu.org/onlinedocs/gcc/Option-Summary.html" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
