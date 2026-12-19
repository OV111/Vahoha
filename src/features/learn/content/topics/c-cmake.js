import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });
const code = (id, lang, source, caption) => ({
  id, type: "code", lang, source, runnable: false, ...(caption ? { caption } : {}),
});
const jsModel = (id, caption, source, output) => ({
  id, type: "code", lang: "js", runnable: true, caption, source, output,
});

export default {
  topicId: "c-cmake",
  title: "CMake: cross-platform C builds",
  mystery:
    "Your Makefile works on your machine but fails on a teammate's Mac and a CI Linux box — different compilers, different paths, different flags. CMake generates the right build files for each platform from one description. How does it decide what to generate?",
  minutes: 30,
  lang: "c",
  requires: ["c-tooling", "c-make"],

  shortAnswer:
    "CMake is a build-system generator: you write CMakeLists.txt describing targets and dependencies, and it produces native build files — Makefiles, Ninja files, Xcode projects, Visual Studio solutions. It handles compiler detection, platform differences, find_package for dependencies, install rules, and testing via CTest. Out-of-source builds keep the source tree clean.",

  ideas: [
    { id: "generator", text: "CMake generates native build files (Make, Ninja, VS, Xcode) from one CMakeLists.txt" },
    { id: "out-of-source", text: "Out-of-source builds put generated files in a build/ dir, keeping the source clean" },
    { id: "find-package", text: "find_package locates installed dependencies and imports their targets" },
    { id: "toolchain", text: "Toolchain files and CMAKE_C_COMPILER select the compiler and target platform" },
    { id: "targets", text: "add_executable/add_library define targets; target_link_libraries wires dependencies" },
  ],

  misconceptions: [
    {
      id: "cmake-builds",
      belief: "CMake compiles the code itself",
      correction: "CMake is a generator — it writes Makefiles/Ninja files that the real build tool (make, ninja) then executes.",
    },
    {
      id: "in-source",
      belief: "Building in the source directory is fine",
      correction: "Out-of-source builds (cmake -B build) keep generated files separate — in-source builds pollute the repo and confuse tooling.",
    },
    {
      id: "flags-global",
      belief: "Global CMAKE_C_FLAGS is the right way to add flags",
      correction: "target_compile_options on specific targets is preferred — global flags leak to dependencies and third-party code.",
    },
    {
      id: "cmake-make",
      belief: "CMake replaces Make entirely",
      correction: "CMake often generates Makefiles — it sits above make/ninja, not instead of them (though Ninja is common).",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "The CMake workflow",
      simpler: "CMake is an architect: you describe what to build (targets, sources, dependencies), it produces blueprints for whatever construction crew is on site — make, ninja, Xcode, Visual Studio.",
      blocks: [
        text(
          "basic-text",
          "The two-step workflow: cmake -B build configures (detects compiler, generates build files into build/), then cmake --build build compiles. CMakeLists.txt is the recipe — cmake_minimum_required, project(), add_executable/add_library, target_link_libraries. The generator is chosen with -G (Unix Makefiles, Ninja, Xcode). Re-running cmake regenerates when CMakeLists.txt changes.",
        ),
        code(
          "basic-code",
          "cmake",
          `cmake_minimum_required(VERSION 3.16)
project(myapp C)

add_executable(myapp main.c util.c)
target_link_libraries(myapp PRIVATE m)   # link libm

# configure + build
# cmake -B build -G Ninja
# cmake --build build
# ./build/myapp`,
          "Minimal CMakeLists.txt",
        ),
        terminal(
          "basic-term",
          "Configure then build",
          [
            "$ cmake -B build -G Ninja",
            "-- The C compiler identification is GNU 13.2.0",
            "-- Configuring done",
            "-- Generating done",
            "$ cmake --build build",
            "[2/4] Building C object CMakeFiles/myapp.dir/main.c.o",
            "[4/4] Linking C executable myapp",
            "$ ./build/myapp",
            "hello",
          ],
          "cmake generates Ninja files; the build step runs them",
        ),
        question(
          "q-two-step",
          "generator",
          "CMake's two steps are…",
          { one: "Write code, run cmake", two: "Configure (generate build files) then build (compile)", three: "Compile then link", four: "Edit then save" },
          "two",
          "cmake -B build configures and generates native build files; cmake --build build runs them.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-cmake-vs-make",
          "generator",
          "CMake vs Make is best described as…",
          { same: "Same thing", gen: "CMake generates Makefiles (or Ninja/VS/Xcode files) — it sits above the real build tool", faster: "CMake is faster", old: "Make is newer" },
          "gen",
          "CMake produces native build files for whatever tool is appropriate; make/ninja then do the actual building.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "deps",
      title: "Dependencies and find_package",
      simpler: "find_package is CMake's package manager — it searches for installed libraries and gives you a ready-made target to link against, instead of hunting for .so files yourself.",
      blocks: [
        text(
          "dep-text",
          "find_package(Pkg) searches standard paths for an installed package and defines a target like Pkg::Pkg to link. find_package handles version checks and components. For libraries without CMake config files, find_library/find_path locate raw files. Modern practice: link imported targets (Pkg::Foo) rather than raw -l flags — CMake tracks include dirs and transitive deps automatically.",
        ),
        code(
          "dep-code",
          "cmake",
          `find_package(CURL REQUIRED)          # finds libcurl + its config
find_package(OpenSSL REQUIRED)

add_library(net STATIC net.c)
target_link_libraries(net PUBLIC CURL::libcurl OpenSSL::SSL)

add_executable(app main.c)
target_link_libraries(app PRIVATE net)

# PUBLIC vs PRIVATE vs INTERFACE:
# PRIVATE: only this target needs it
# PUBLIC: this target and anything linking it
# INTERFACE: only consumers need it (headers)`,
          "Linking dependencies with imported targets",
        ),
        compare(
          "dep-compare",
          `target_link_libraries(app PRIVATE curl)
# links -lcurl; you must set include dirs manually`,
          `find_package(CURL REQUIRED)
target_link_libraries(app PRIVATE CURL::libcurl)
# target carries include dirs, defines, transitive deps`,
          "Raw library names link the file but lose metadata; imported targets carry everything CMake needs.",
        ),
        question(
          "q-find-pkg",
          "find-package",
          "find_package(CURL) provides…",
          { file: "The .so file path", target: "An imported target (CURL::libcurl) with includes, defines, and deps", flag: "A -lcurl flag", none: "Nothing" },
          "target",
          "find_package locates the installed package and exposes a CMake target carrying all its build metadata.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-pub-priv",
          "find-package",
          "target_link_libraries(lib PUBLIC dep) means…",
          { priv: "Only lib needs dep", pub: "lib and anything linking lib both need dep", int: "Only consumers", none: "Nobody" },
          "pub",
          "PUBLIC propagates the dependency to consumers — PRIVATE keeps it internal, INTERFACE only affects consumers.",
          { kind: "choice", difficulty: 2 },
        ),
      ],
    },
    {
      id: "platform",
      title: "Cross-platform and toolchains",
      simpler: "CMake abstracts the platform: it detects the OS, compiler, and architecture, then generates the right files. A toolchain file tells it what to target when cross-compiling.",
      blocks: [
        text(
          "plat-text",
          "CMake detects the host platform automatically — Windows gets .sln, Linux gets Makefiles/Ninja. For cross-compilation (e.g., ARM Linux from x86), a toolchain file sets CMAKE_SYSTEM_NAME, CMAKE_C_COMPILER, and flags. Platform-specific code uses if(WIN32)/if(UNIX)/if(APPLE) or generator expressions. Install rules (install(TARGETS ...)) place binaries/headers on the target system.",
        ),
        code(
          "plat-code",
          "cmake",
          `# toolchain-arm.cmake — cross-compile for ARM Linux
set(CMAKE_SYSTEM_NAME Linux)
set(CMAKE_SYSTEM_PROCESSOR arm)
set(CMAKE_C_COMPILER arm-linux-gnueabihf-gcc)

# in CMakeLists.txt
if(WIN32)
  target_compile_definitions(app PRIVATE _WIN32_WINNT=0x0A00)
endif()

install(TARGETS app RUNTIME DESTINATION bin)
install(FILES config.h DESTINATION include)`,
          "Toolchain file and platform conditionals",
        ),
        jsModel(
          "plat-model",
          "Platform detection picks the generator",
          `// Model: CMake picks a generator per platform.
function chooseGenerator(platform) {
  if (platform === "windows") return "Visual Studio 17 2022";
  if (platform === "macos") return "Xcode";
  return "Unix Makefiles / Ninja";   // Linux, BSD
}
for (const p of ["windows", "macos", "linux"]) {
  console.log(p + " -> " + chooseGenerator(p));
}
// one CMakeLists.txt, three different build systems`,
          ["windows -> Visual Studio 17 2022", "macos -> Xcode", "linux -> Unix Makefiles / Ninja"],
        ),
        question(
          "q-cross",
          "toolchain",
          "A CMake toolchain file is used to…",
          { speed: "Speed up builds", cross: "Tell CMake the target platform/compiler for cross-compilation", debug: "Debug", dep: "Find deps" },
          "cross",
          "Toolchain files specify the target system, processor, and compiler — essential for cross-compiling.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-generator",
          "generator",
          "The -G flag to cmake selects…",
          { compiler: "The C compiler", gen: "The build system generator (Makefiles, Ninja, Xcode, VS)", opt: "Optimization level", dir: "Build directory" },
          "gen",
          "-G chooses which native build system CMake writes — Unix Makefiles, Ninja, Xcode, Visual Studio, etc.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "modern",
      title: "Modern CMake practices",
      simpler: "Modern CMake is target-centric: every library and executable is a target with its own compile options, includes, and links. No global variables, no directory-wide flags — properties live on targets.",
      blocks: [
        text(
          "mod-text",
          "Modern CMake (3.x) avoids global commands like include_directories and link_libraries — instead each target gets target_include_directories, target_compile_options, target_link_libraries. This keeps dependencies explicit and transitive. enable_testing() + add_test() integrate CTest. CPack packages installers. FetchContent pulls dependencies at configure time. Always set cmake_minimum_required and project with languages.",
        ),
        code(
          "mod-code",
          "cmake",
          `cmake_minimum_required(VERSION 3.20)
project(libfoo VERSION 1.0 LANGUAGES C)

add_library(foo STATIC foo.c)
target_include_directories(foo PUBLIC include)  # consumers get includes
target_compile_options(foo PRIVATE -Wall -Wextra)

enable_testing()
add_test(NAME foo_test COMMAND foo_test)

# FetchContent for deps
include(FetchContent)
FetchContent_Declare(cJSON GIT_REPOSITORY https://github.com/DaveGamble/cJSON.git)
FetchContent_MakeAvailable(cJSON)`,
          "Target-centric modern CMake",
        ),
        jsModel(
          "mod-model",
          "Targets carry their own properties",
          `// Model: each target holds its own flags/includes/links.
const targets = {
  foo: { includes: ["include"], opts: ["-Wall"], links: [] },
  app: { includes: [], opts: [], links: ["foo"] },
};
// PUBLIC include on foo propagates to app via the link
function effectiveIncludes(t) {
  const seen = new Set(targets[t].includes);
  for (const dep of targets[t].links) {
    for (const inc of targets[dep].includes) seen.add(dep + ":" + inc);
  }
  return [...seen];
}
console.log("app effective includes:", effectiveIncludes("app").join(", "));`,
          ["app effective includes: foo:include"],
        ),
        realCase(
          "cmake-case",
          "The build that worked everywhere except CI",
          "A project used global include_directories and link_libraries; it built locally but failed on CI with a fresh clone.",
          "Implicit directory-level state didn't propagate — the test target couldn't find headers that the lib target had.",
          "Global commands set state per-directory, not per-target; transitive deps were invisible to consumers.",
          "Migrate to target_* commands (target_include_directories, target_link_libraries) so each target carries its own requirements.",
        ),
        question(
          "q-target-vs-global",
          "targets",
          "Modern CMake prefers target_* commands over global ones because…",
          { fast: "They're faster", explicit: "Dependencies are explicit and transitive per-target", old: "Globals are deprecated", std: "Required by standard" },
          "explicit",
          "Target properties make each target self-describing — consumers get exactly what they need transitively.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-ctest",
          "targets",
          "enable_testing() + add_test() integrate…",
          { make: "Make", ctest: "CTest — CMake's test runner", cmake: "CMake configure", none: "Nothing" },
          "ctest",
          "CTest runs tests defined via add_test — ctest --test-dir build executes them all.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any C project that must build on multiple platforms/compilers",
      "Projects with dependencies — find_package/FetchContent manage them",
      "Teams needing reproducible builds — one CMakeLists.txt for all",
    ],
    avoid: [
      "Single-platform trivial projects — a Makefile may be simpler",
      "Global flags — use target_* commands",
      "In-source builds — always use -B build",
    ],
  },

  explain: {
    prompt: "Explain how CMake works: configure vs build, generators, find_package, and why target-centric commands beat global ones.",
    modelAnswer:
      "CMake is a build-system generator: CMakeLists.txt describes targets (add_executable/add_library) and their dependencies, and cmake generates native build files — Makefiles, Ninja, Xcode, Visual Studio — for the chosen -G generator. The two-step workflow is configure (cmake -B build) then build (cmake --build build), always out-of-source. find_package locates installed dependencies and exposes imported targets (Pkg::Foo) carrying include dirs and transitive deps. Modern CMake is target-centric: target_include_directories, target_compile_options, and target_link_libraries (with PUBLIC/PRIVATE/INTERFACE visibility) keep each target self-describing so consumers inherit exactly what they need — replacing error-prone global include_directories/link_libraries.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-two-step",
      "generator",
      "CMake workflow is…",
      { one: "One step", two: "Configure (generate) then build (compile)", three: "Compile then configure", four: "Edit then run" },
      "two",
      "cmake -B build generates; cmake --build build compiles.",
    ),
    reviewQuestion(
      "rq-gen",
      "generator",
      "-G selects…",
      { comp: "Compiler", gen: "Build system generator", opt: "Optimization", dir: "Directory" },
      "gen",
      "-G picks Makefiles/Ninja/Xcode/VS — the native build tool CMake writes.",
    ),
    reviewQuestion(
      "rq-find",
      "find-package",
      "find_package provides…",
      { file: "Raw .so path", target: "Imported target with metadata", flag: "-l flag", none: "Nothing" },
      "target",
      "Imported targets carry includes, defines, and transitive deps.",
    ),
    reviewQuestion(
      "rq-vis",
      "find-package",
      "PUBLIC link visibility means…",
      { priv: "Internal only", pub: "Consumers also need it", int: "Only headers", none: "Nobody" },
      "pub",
      "PUBLIC propagates the dep to anything linking this target.",
    ),
    reviewQuestion(
      "rq-cross",
      "toolchain",
      "Toolchain file is for…",
      { speed: "Speed", cross: "Cross-compilation target selection", debug: "Debugging", dep: "Dependencies" },
      "cross",
      "It specifies target system/processor/compiler for cross builds.",
    ),
    reviewQuestion(
      "rq-target",
      "targets",
      "target_* commands beat globals because…",
      { fast: "Faster", explicit: "Explicit transitive per-target deps", std: "Standard", old: "Globals deprecated" },
      "explicit",
      "Each target carries its own requirements; consumers inherit precisely.",
    ),
    reviewQuestion(
      "rq-ctest",
      "targets",
      "add_test integrates…",
      { make: "Make", ctest: "CTest", cmake: "Configure", none: "Nothing" },
      "ctest",
      "CTest runs tests defined in CMakeLists.txt.",
    ),
  ],

  summary: [
    "CMake generates native build files from CMakeLists.txt",
    "Configure (cmake -B) then build (cmake --build), out-of-source",
    "find_package exposes imported targets with full metadata",
    "Toolchain files enable cross-compilation",
    "target_* commands with PUBLIC/PRIVATE/INTERFACE beat globals",
    "CTest runs tests; CPack packages",
  ],

  sources: [
    { label: "cmake.org: CMake tutorial", url: "https://cmake.org/cmake/help/latest/guide/tutorial/index.html" },
    { label: "cmake.org: target_link_libraries", url: "https://cmake.org/cmake/help/latest/command/target_link_libraries.html" },
    { label: "cmake.org: find_package", url: "https://cmake.org/cmake/help/latest/command/find_package.html" },
    { label: "Modern CMake", url: "https://cliutils.gitlab.io/modern-cmake/" },
  ],
};
