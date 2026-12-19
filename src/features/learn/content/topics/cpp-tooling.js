// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-tooling",
  title: "C++ build tooling: CMake and clangd",
  mystery: "The same CMakeLists.txt built on a Mac, a Linux CI box and a Windows laptop — no per-platform ifdefs, no 'works on my machine'. One file described the project and every platform got the right commands. What did CMake actually generate?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-compilation"],

  shortAnswer:
    "CMake is the portable build system — you write CMakeLists.txt once and it generates makefiles, Ninja files or IDE projects for any platform. clangd is the language server powering VS Code C++ intelligence — it needs compile_commands.json (CMAKE_EXPORT_COMPILE_COMMANDS) to know each file's real flags. Together they give you portable builds and editor smarts.",

  ideas: [
    { id: "cmake-portable", text: "CMake generates platform-native build files — one CMakeLists.txt works on make, Ninja, MSVC, Xcode" },
    { id: "cmake-targets", text: "add_executable/add_library declare targets; target_link_libraries/target_include_directories attach requirements" },
    { id: "compile-commands", text: "compile_commands.json records every file's exact compile command — clangd replays it for accurate IntelliSense" },
    { id: "clangd-features", text: "clangd provides autocomplete, go-to-definition, diagnostics, refactoring — driven by compile_commands.json" },
    { id: "workflow", text: "Configure once with cmake -B build, build often, re-configure only when CMakeLists.txt changes; separate build dirs per config" },
  ],

  misconceptions: [
    {
      id: "cmake-flags",
      belief: "CMake is just a wrapper for compiler flags",
      correction: "CMake generates build files for any platform — it's dependency and target management, not just flag translation.",
    },
    {
      id: "clangd-magic",
      belief: "clangd guesses your include paths and flags",
      correction: "clangd needs compile_commands.json to know each file's real flags — without it, IntelliSense is approximate and often wrong.",
    },
    {
      id: "cmake-slow",
      belief: "CMake is slow so use raw g++ commands",
      correction: "CMake caches configuration — builds are fast after the first configure. Raw commands don't scale to real projects.",
    },
  ],

  sections: [
    {
      id: "cmake",
      title: "CMake generates builds",
      simpler:
        "CMake is a translator — you write one recipe (CMakeLists.txt), it produces the right instructions for make, Ninja, Visual Studio or Xcode. Same project, any platform.",
      blocks: [
        text(
          "cmake-1",
          `A minimal CMakeLists.txt:

\`\`\`cmake
cmake_minimum_required(VERSION 3.20)
project(myapp CXX)
set(CMAKE_CXX_STANDARD 20)

add_executable(app main.cpp util.cpp)
target_include_directories(app PRIVATE include)
target_compile_options(app PRIVATE -Wall -Wextra)
\`\`\`cpp

Then:

\`\`\`bash
cmake -B build -G Ninja     # configure -> build/
cmake --build build         # build with Ninja
\`\`\`

CMake detects the compiler, platform and generator — you never write platform ifdefs.`,
        ),
        {
          id: "cmake-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// With libraries — target-based deps
add_library(core STATIC src/core.cpp)
target_include_directories(core PUBLIC include)
target_link_libraries(core PUBLIC fmt::fmt)

add_executable(app src/main.cpp)
target_link_libraries(app PRIVATE core)`,
        },
        question(
          "q-cmake",
          "cmake-portable",
          "What does CMake generate?",
          {
            files: "Platform-native build files — Makefiles, Ninja, MSVC, Xcode projects",
            binary: "The binary directly",
            flags: "Just compiler flags",
          },
          "files",
          "CMake translates CMakeLists.txt into whatever build system the platform uses — one source of truth.",
          { difficulty: 1 }),
      ],
    },
    {
      id: "clangd",
      title: "clangd and compile_commands.json",
      simpler:
        "clangd is the brain that makes your editor understand C++ — but it needs to know each file's exact compile flags. compile_commands.json is that recipe card: every file's real command, which clangd replays for accurate IntelliSense.",
      blocks: [
        text(
          "clangd-1",
          `**clangd** is the C++ language server — powers VS Code autocomplete, go-to-definition, error squiggles, refactoring. It's clang-based, so it understands real C++ semantics.

It needs **compile_commands.json** — a file listing every source file's exact compile command (includes, defines, standard). CMake generates it:

\`\`\`cmake
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)
\`\`\`cpp

Without it, clangd guesses — wrong include paths, wrong standard, missing defines — and IntelliSense is approximate or broken.`,
        ),
        {
          id: "clangd-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// compile_commands.json entry — what clangd replays
[
  {
    "file": "src/main.cpp",
    "command": "g++ -std=c++20 -Iinclude -Isrc \
      -DFEATURE_X src/main.cpp -c -o build/main.o"
  }
]
// clangd sees: C++20, these includes, this define`,
        },
        question(
          "q-clangd",
          "compile-commands",
          "Why does clangd need compile_commands.json?",
          {
            flags: "To know each file's real compile flags — includes, defines, standard",
            speed: "For speed",
            deps: "For dependencies",
          },
          "flags",
          "clangd replays real compile commands for accurate IntelliSense — guessing gives wrong results.",
          { difficulty: 2 }),
        realCase(
          "clangd-case",
          "The IDE that couldn't find headers",
          "VS Code showed 'cannot find header' for every project include — clangd was guessing wrong include paths. Autocomplete was broken, errors everywhere.",
          "clangd without compile_commands.json guesses flags — it didn't know the project's -I paths or -std version.",
          "clangd needs the real compile commands to resolve includes correctly — guessing fails on non-trivial projects.",
          "Enabled CMAKE_EXPORT_COMPILE_COMMANDS — clangd found build/compile_commands.json and IntelliSense worked instantly.",
        ),
      ],
    },
    {
      id: "workflow",
      title: "The daily workflow",
      simpler:
        "Configure once, build often. cmake -B build sets up the build directory; cmake --build build compiles; your editor reads compile_commands.json for smarts. Change CMakeLists.txt? Re-run configure.",
      blocks: [
        text(
          "flow-1",
          `The standard loop:

1. **Configure**: \`cmake -B build -G Ninja -DCMAKE_BUILD_TYPE=Debug\`
2. **Build**: \`cmake --build build\` (or your IDE's build button)
3. **Edit**: clangd gives you live errors and autocomplete
4. **Repeat**: change CMakeLists.txt → re-run configure

\`CMAKE_BUILD_TYPE\` matters: Debug (-O0 -g) for development, Release (-O2) for shipping. Sanitizer builds add \`-fsanitize=address,undefined\`.`,
        ),
        {
          id: "flow-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `# Typical commands
cmake -B build -G Ninja -DCMAKE_BUILD_TYPE=Debug
cmake --build build
./build/app

# Release
cmake -B build-release -DCMAKE_BUILD_TYPE=Release
cmake --build build-release

# Sanitizer build
cmake -B build-asan -DCMAKE_CXX_FLAGS="-fsanitize=address"`,
        },
        question(
          "q-workflow",
          "workflow",
          "When do you re-run cmake configure?",
          {
            cmakelists: "When CMakeLists.txt changes — new files, targets, options",
            every: "Every build",
            never: "Never",
          },
          "cmakelists",
          "Configure regenerates build files — needed when CMakeLists.txt changes, not for source edits.",
          { difficulty: 1 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "CMake for any real project — portable, cached, IDE-integrated",
      "target_* commands for per-target deps (details in build-deps topic)",
      "CMAKE_EXPORT_COMPILE_COMMANDS ON for clangd",
      "Ninja generator for fast builds; Make for compatibility",
      "Separate build dirs per config (Debug/Release/ASan)",
      "clangd in VS Code — best C++ IntelliSense available",
    ],
    avoid: [
      "Global include_directories/link_libraries — legacy anti-pattern",
      "Raw g++ commands for multi-file projects — doesn't scale",
      "Skipping compile_commands.json — clangd guesses and fails",
      "Editing build/ files — they're generated, change CMakeLists.txt",
      "One build dir for all configs — use separate dirs",
    ],
  },

  explain: {
    prompt:
      "Explain CMake's role in C++ builds, how it generates platform-native build files, and how clangd uses compile_commands.json.",
    modelAnswer:
      "CMake is the portable build system — CMakeLists.txt declares targets (add_executable/add_library) and their requirements (target_link_libraries, target_include_directories); cmake -B build -G Ninja configures, generating Makefiles/Ninja/MSVC/Xcode files for the platform. clangd is the C++ language server powering VS Code — it needs compile_commands.json (enabled via CMAKE_EXPORT_COMPILE_COMMANDS) which records each file's exact compile command; clangd replays it for accurate autocomplete, diagnostics and navigation. Workflow: configure once, build often, re-configure when CMakeLists.txt changes. Use separate build dirs per config (Debug/Release/sanitizers).",
  },

  reviewQuestions: [
    reviewQuestion("r-cmake", "cmake-portable", "CMake generates...", {
      files: "Platform-native build files from one CMakeLists.txt",
      binary: "The binary",
      flags: "Compiler flags",
    }, "files", "One recipe -> make/Ninja/MSVC/Xcode — portable builds.", { difficulty: 1 }),
    reviewQuestion("r-targets", "cmake-targets", "add_executable declares...", {
      target: "A build target — an executable from source files",
      flag: "A compiler flag",
      lib: "A library",
    }, "target", "Targets are the unit — executables, libraries, tests.", { difficulty: 1 }),
    reviewQuestion("r-cc", "compile-commands", "compile_commands.json contains...", {
      commands: "Every file's exact compile command — includes, defines, standard",
      deps: "Dependencies",
      flags: "Global flags",
    }, "commands", "clangd replays real commands for accurate IntelliSense.", { difficulty: 2 }),
    reviewQuestion("r-clangd", "clangd-features", "clangd provides...", {
      intel: "Autocomplete, go-to-def, diagnostics, refactoring",
      build: "Builds",
      lint: "Linting",
    }, "intel", "clangd is the C++ language server — real clang semantics.", { difficulty: 1 }),
    reviewQuestion("r-config", "workflow", "Re-run cmake configure when...", {
      cmakelists: "CMakeLists.txt changes — new files, targets, options",
      every: "Every build",
      never: "Never",
    }, "cmakelists", "Configure regenerates build files — source edits don't need it.", { difficulty: 1 }),
  ],

  summary: [
    "CMake: one CMakeLists.txt -> platform-native build files",
    "add_executable/add_library declare targets; target_* attach requirements",
    "compile_commands.json feeds clangd real compile commands",
    "clangd = VS Code C++ IntelliSense — needs compile_commands.json",
    "Configure once, build often; separate build dirs per config",
  ],

  sources: [
    { label: "CMake documentation", url: "https://cmake.org/cmake/help/latest/" },
    { label: "Modern CMake", url: "https://cliutils.gitlab.io/modern-cmake/" },
    { label: "clangd documentation", url: "https://clangd.llvm.org/" },
    { label: "CMAKE_EXPORT_COMPILE_COMMANDS", url: "https://cmake.org/cmake/help/latest/variable/CMAKE_EXPORT_COMPILE_COMMANDS.html" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
