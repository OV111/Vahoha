// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-build-deps",
  title: "C++ dependencies and CI",
  mystery: "A project depends on 40 libraries — each with its own build system, version requirements, and platform quirks. 'Just clone and build' takes 2 hours and fails on the third machine. How do you manage C++ dependencies sanely?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-tooling", "cpp-compilation"],

  shortAnswer:
    "C++ lacks a package manager — vcpkg and Conan fill the gap by managing dependencies as binary/source packages. Modern CMake (targets, find_package) is the build standard. GitHub Actions provides CI for C++ with matrix builds across platforms/compilers. Pin dependency versions; prefer package managers over manual builds.",

  ideas: [
    { id: "vcpkg-conan", text: "vcpkg (Microsoft) and Conan are C++ package managers — manage deps as packages with versions" },
    { id: "modern-cmake", text: "Modern CMake: targets, find_package, alias libraries — no manual include/link flags" },
    { id: "github-actions", text: "GitHub Actions CI: matrix builds across OS/compilers, caching, sanitizers" },
    { id: "pin-versions", text: "Pin dependency versions — unpinned deps break builds unpredictably" },
    { id: "manifest", text: "vcpkg.json/conanfile.txt manifest files declare deps — reproducible builds" },
  ],

  misconceptions: [
    {
      id: "cmake-old",
      belief: "Old-style CMake (variables, include_directories) is fine",
      correction: "Modern CMake uses targets and find_package — propagates dependencies correctly, avoids flag pollution.",
    },
    {
      id: "manual-deps",
      belief: "Manual dependency management (clone + build) is simpler",
      correction: "Manual builds don't scale — version conflicts, platform issues, no reproducibility. Package managers solve this.",
    },
    {
      id: "latest-deps",
      belief: "Use latest dependency versions always",
      correction: "Latest can break — pin versions for reproducibility, update deliberately with testing.",
    },
  ],

  sections: [
    {
      id: "package-mgrs",
      title: "vcpkg and Conan",
      simpler: "C++ has no npm/pip — vcpkg and Conan are the package managers. They download, build, and install dependencies with version control, like apt for C++ libraries.",
      blocks: [
        text("pm-1", `**Package managers**:\n\n- **vcpkg** (Microsoft): manifest mode (vcpkg.json), binary caching, huge registry\n- **Conan**: conanfile.txt/py, binary packages, flexible providers\n\nBoth handle: download, build, install, version management, transitive deps. Manifest files declare deps — reproducible across machines.`),
        { id: "pm-code", type: "code", lang: "cpp", runnable: false, source: `// vcpkg.json:
{ "dependencies": ["fmt", "boost-asio", "nlohmann-json"] }

// conanfile.txt:
[requires]
fmt/10.1.1
boost/1.83.0` },
        question("q-pm", "vcpkg-conan", "vcpkg/Conan provide...", {
          packages: "Package management — download, build, version deps",
          build: "Build system",
          test: "Testing",
        }, "packages", "C++ package managers — like apt/npm for C++ libraries with version control.", { difficulty: 1 }),
        realCase("pm-case", "The dependency hell", "A project manually built 15 dependencies — each with different build systems, version conflicts, platform-specific patches. New developer setup took 2 days.", "Manual dependency management doesn't scale — version conflicts and platform issues.", "No package manager — each dep built manually with custom steps.", "Switched to vcpkg manifest — one file declares all deps, reproducible setup."),
      ],
    },
    {
      id: "cmake",
      title: "Modern CMake patterns",
      simpler: "Modern CMake uses targets and find_package — dependencies propagate automatically. No manual include_directories or link_libraries flags. Each target knows its own deps.",
      blocks: [
        text("mc-1", `**Modern CMake** patterns:\n\n- \`find_package(Foo REQUIRED)\` — locate dependency\n- \`target_link_libraries(app Foo::Foo)\` — link imported target\n- \`target_include_directories\` — scoped includes\n- \`target_compile_features\` — require C++20 etc.\n- **ALIAS targets** — consistent names across packages\n\nAvoid: global include_directories, link_libraries, manual -I/-l flags.`),
        { id: "mc-code", type: "code", lang: "cpp", runnable: false, source: `cmake_minimum_required(VERSION 3.20)
project(app CXX)
set(CMAKE_CXX_STANDARD 20)

find_package(fmt REQUIRED)
find_package(nlohmann_json REQUIRED)

add_executable(app main.cpp)
target_link_libraries(app PRIVATE fmt::fmt nlohmann_json::nlohmann_json)` },
        question("q-mc", "modern-cmake", "Modern CMake advantage...", {
          targets: "Targets propagate deps — no flag pollution, scoped correctly",
          fast: "Faster builds",
          simple: "Simpler syntax",
        }, "targets", "Imported targets carry include dirs, compile flags, link deps — no manual flag management.", { difficulty: 2 }),
      ],
    },
    {
      id: "ci",
      title: "GitHub Actions for C++",
      simpler: "GitHub Actions runs CI on every push — matrix builds test across OS/compilers, caching speeds rebuilds, sanitizers catch bugs. Standard for C++ CI.",
      blocks: [
        text("ci-1", `**GitHub Actions C++ CI**:\n\n- **Matrix builds**: ubuntu/windows/macos × gcc/clang/msvc\n- **Caching**: ccache, package caches — faster rebuilds\n- **Sanitizers**: ASan/UBSan/TSan jobs\n- **Artifact upload**: binaries, coverage reports\n\nStandard workflow: checkout → setup compiler → install deps → build → test → report.`),
        { id: "ci-code", type: "code", lang: "cpp", runnable: false, source: `# .github/workflows/ci.yml:
name: CI
on: [push, pull_request]
jobs:
  build:
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
        compiler: [gcc, clang]
    runs-on: \${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - run: cmake -B build && cmake --build build
      - run: ctest --test-dir build` },
        question("q-ci", "github-actions", "Matrix builds in CI provide...", {
          coverage: "Test across OS/compilers — catch platform-specific bugs",
          speed: "Faster",
          simple: "Simple",
        }, "coverage", "Different OS/compiler combos expose different bugs — matrix catches them all.", { difficulty: 1 }),
        realCase("ci-case", "The bug that only appeared on Windows", "Code worked on Linux dev machines but crashed on Windows CI — different STL implementation, different behavior.", "Platform-specific bug — only manifests on certain OS/STL.", "No cross-platform CI — bugs discovered by users.", "GitHub Actions matrix — tests on all platforms catch issues early."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "vcpkg or Conan for dependency management",
      "Manifest files (vcpkg.json/conanfile) for reproducibility",
      "Modern CMake targets — find_package, target_link_libraries",
      "GitHub Actions matrix for cross-platform CI",
      "Pin dependency versions — deliberate updates",
      "ccache for faster CI rebuilds",
    ],
    avoid: [
      "Manual dependency builds — doesn't scale",
      "Old-style CMake variables — use targets",
      "Unpinned dependencies — unpredictable builds",
      "Single-platform CI — miss cross-platform bugs",
      "Vendoring dependencies without good reason",
    ],
  },

  explain: {
    prompt: "Explain C++ dependency management: vcpkg/Conan, modern CMake patterns, GitHub Actions CI, and best practices.",
    modelAnswer: "C++ lacks a package manager — vcpkg (Microsoft) and Conan fill the gap with manifest files (vcpkg.json/conanfile.txt) declaring dependencies reproducibly. Modern CMake uses targets: find_package locates deps, target_link_libraries links imported targets carrying includes/flags — no manual flag pollution. GitHub Actions provides CI with matrix builds across OS/compilers, caching, sanitizers. Pin versions for reproducibility; update deliberately. Matrix CI catches platform-specific bugs early.",
  },

  reviewQuestions: [
    reviewQuestion("r-pm", "vcpkg-conan", "Package managers provide...", { packages: "Version-managed deps", build: "Build", test: "Test" }, "packages", "C++ dependency management."),
    reviewQuestion("r-cm", "modern-cmake", "Modern CMake uses...", { targets: "Targets with find_package", vars: "Variables", flags: "Flags" }, "targets", "Scoped dependency propagation."),
    reviewQuestion("r-ci", "github-actions", "Matrix builds...", { coverage: "Cross-platform/compilers testing", speed: "Speed", simple: "Simple" }, "coverage", "Catch platform bugs."),
    reviewQuestion("r-pin", "pin-versions", "Pin versions because...", { reproducible: "Reproducible builds", latest: "Latest", fast: "Fast" }, "reproducible", "Unpinned deps break unpredictably."),
    reviewQuestion("r-manifest", "manifest", "Manifest files declare...", { deps: "Dependencies reproducibly", code: "Code", config: "Config" }, "deps", "vcpkg.json/conanfile."),
    reviewQuestion("r-cache", "github-actions", "CI caching provides...", { speed: "Faster rebuilds", coverage: "Coverage", test: "Testing" }, "speed", "ccache/package caches."),
  ],

  summary: [
    "vcpkg/Conan = C++ package managers",
    "Manifest files = reproducible dependency declaration",
    "Modern CMake = targets, find_package, no flag pollution",
    "GitHub Actions = matrix CI across platforms",
    "Pin versions for reproducibility",
    "ccache for faster CI builds",
  ],

  sources: [
    { label: "vcpkg", url: "https://vcpkg.io/" },
    { label: "Conan", url: "https://conan.io/" },
    { label: "CMake documentation", url: "https://cmake.org/cmake/help/latest/" },
    { label: "GitHub Actions", url: "https://docs.github.com/en/actions" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
