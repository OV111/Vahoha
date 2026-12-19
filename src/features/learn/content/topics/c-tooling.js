import { text, question, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, source, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable: false,
  ...(caption ? { caption } : {}),
});

const jsModel = (id, caption, source, output) => ({
  id,
  type: "code",
  lang: "js",
  runnable: true,
  caption,
  source,
  output,
});

const terminal = (id, title, steps, expect) => ({ id, type: "terminal", title, steps, expect });

export default {
  topicId: "c-tooling",
  title: "C tooling: GCC/Clang flags, Make, clangd, Compiler Explorer",
  mystery:
    "Your teammate's code compiles on their machine but fails on yours with 'undefined reference'. Same source, same gcc version. The difference is one flag nobody wrote down. Which flag, and why does it exist?",
  minutes: 25,
  lang: "c",
  requires: ["c-compilation"],

  shortAnswer:
    "GCC and Clang share most flags: -Wall -Wextra for warnings, -std=c17 for the standard, -O levels for optimization, -g for debug info. Make rebuilds only what changed using rules and prerequisites. clangd gives VS Code real C intelligence, and Compiler Explorer shows the assembly any compiler produces for a snippet.",

  ideas: [
    { id: "warnings", text: "-Wall -Wextra -Werror turn warnings into a safety net; warnings catch real bugs before they ship" },
    { id: "std-flags", text: "-std=c17/c11/c99 selects the language version; -pedantic rejects extensions" },
    { id: "opt-levels", text: "-O0 debugs, -O2 is the usual release level, -O3 trades size for speed; LTO optimizes across files" },
    { id: "make", text: "Make rebuilds targets whose prerequisites are newer; patterns and automatic variables keep rules short" },
    { id: "clangd-explorer", text: "clangd powers IDE features; Compiler Explorer reveals exactly what the compiler emits" },
  ],

  misconceptions: [
    {
      id: "warnings-noise",
      belief: "Compiler warnings are noise you can ignore",
      correction: "Warnings flag real bugs — uninitialized variables, format mismatches, missing returns. -Werror makes them build failures.",
    },
    {
      id: "make-all",
      belief: "make always rebuilds everything",
      correction: "Make rebuilds only targets whose prerequisites changed. Touching one .c file rebuilds one .o and relinks.",
    },
    {
      id: "o3-best",
      belief: "-O3 is always better than -O2",
      correction: "-O3 can produce larger, slower code for some workloads. -O2 is the standard release choice; measure before choosing.",
    },
    {
      id: "explorer-magic",
      belief: "Compiler Explorer shows what will run on my machine",
      correction: "It shows what the selected compiler emits for a snippet — a great learning tool, but the real binary depends on your flags and libraries.",
    },
  ],

  sections: [
    {
      id: "flags",
      title: "Compiler flags that matter",
      simpler: "Compiler flags are like car settings — -O0 is 'explain every move slowly so I can watch', -O2 is 'get there efficiently', and -Wall is the dashboard warning lights you never want off.",
      blocks: [
        text(
          "flag-text",
          "GCC and Clang accept mostly the same flags. -Wall -Wextra enable the common warnings; -Werror makes them fatal. -std=c17 picks the language version (c89, c99, c11, c17, c23 as supported). -g embeds debug info for gdb; -O0/-O1/-O2/-O3/-Os set optimization. -I adds include paths, -L and -l link libraries.",
        ),
        terminal(
          "flag-terminal",
          "A sane default build line",
          [
            "gcc -std=c17 -Wall -Wextra -Werror -g -O0 -c main.c -o main.o",
            "gcc -std=c17 -Wall -Wextra -O2 main.c util.c -o app -lm",
          ],
          "First line: debug build with all warnings fatal. Second: release build linking the math library",
        ),
        code(
          "flag-code",
          "c",
          `/* compiled with -Wall -Wextra -Werror this fails to build: */
int main(void) {
    int x;              /* warning: may be used uninitialized */
    printf("%d\\n", x); /* warning: no #include <stdio.h> */
    return 0;
}
/* gcc -Wall -Wextra: two warnings. Add -Werror: build fails. */`,
          "Warnings as a safety net",
        ),
        question(
          "q-werror",
          "warnings",
          "What does -Werror do?",
          { info: "Prints extra info messages", fatal: "Treats every warning as an error — build fails", wall: "Enables all warnings", opt: "Optimizes for errors" },
          "fatal",
          "-Werror promotes warnings to errors. Combined with -Wall -Wextra it forces warning-free code.",
          { kind: "choice", difficulty: 1 },
        ),
        question(
          "q-opt",
          "opt-levels",
          "Which flag combination is the usual choice for a release build?",
          { o0: "-O0 -g", o2: "-O2 (sometimes -O3 after measuring)", os: "-Os always", wall: "-Wall only" },
          "o2",
          "-O2 is the standard release level: fast without -O3's occasional size/speed regressions. -O0 is for debugging.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "make",
      title: "Make basics",
      simpler: "Make is a to-do list that checks timestamps: if the .c file is newer than the .o file, redo that step; otherwise skip it. You describe what builds what; make figures out the order.",
      blocks: [
        text(
          "make-text",
          "A Makefile maps targets to prerequisites and a recipe. Make rebuilds a target when any prerequisite is newer. Pattern rules like %.o: %.c handle every file at once. Automatic variables ($@ target, $< first prerequisite, $^ all prerequisites) keep recipes generic. -MMD generates header dependencies so editing a .h rebuilds the right files.",
        ),
        code(
          "make-code",
          "makefile",
          `CC = gcc
CFLAGS = -std=c17 -Wall -Wextra -g -O0
LDLIBS = -lm

app: main.o util.o
\t$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

%.o: %.c
\t$(CC) $(CFLAGS) -MMD -c $< -o $@

-include main.d util.d

clean:
\trm -f app *.o *.d`,
          "A minimal real Makefile",
        ),
        terminal(
          "make-terminal",
          "Make in action",
          [
            "make            # builds app",
            "touch util.c && make   # rebuilds only util.o and relinks",
            "make clean",
          ],
          "Second make skips main.o — only util.c was newer than its .o",
        ),
        jsModel(
          "make-model",
          "Make's rebuild rule as code",
          `// Files with timestamps; a target rebuilds if any prerequisite is newer.
const files = {
  "main.c": 100, "util.c": 200, "main.h": 150,
  "main.o": 180, "util.o": 190, "app": 195,
};
function newer(name, prereqs) {
  return prereqs.some((p) => files[p] > files[name]);
}
const rules = {
  "main.o": ["main.c", "main.h"],
  "util.o": ["util.c", "main.h"],
  "app": ["main.o", "util.o"],
};
for (const [target, prereqs] of Object.entries(rules)) {
  console.log(target + " rebuilds: " + (newer(target, prereqs) ? "yes" : "no"));
}`,
          ["main.o rebuilds: no", "util.o rebuilds: yes", "app rebuilds: no"],
        ),
        question(
          "q-make-newer",
          "make",
          "main.o exists and main.c hasn't changed, but main.h is newer. Does main.o rebuild?",
          { no: "No — only .c files matter", yes: "Yes — if main.h is a known prerequisite via -MMD deps", maybe: "Only on clean builds", never: "Never — make ignores headers" },
          "yes",
          "With -MMD the .d file lists main.h as a prerequisite, so a newer header triggers the rebuild.",
          { kind: "predict", difficulty: 2 },
        ),
      ],
    },
    {
      id: "clangd-explorer",
      title: "clangd and Compiler Explorer",
      simpler: "clangd is a language server — it reads your C code continuously and gives the editor autocomplete, errors and go-to-definition. Compiler Explorer is an X-ray machine for code: paste C, see the assembly any compiler generates.",
      blocks: [
        text(
          "ide-text",
          "clangd is the C/C++ language server behind VS Code's C/C++ extension. It parses your code with the real clang frontend, so errors, completions and hover info match what the compiler thinks — far better than a text highlighter. Compiler Explorer (godbolt.org) compiles a snippet with gcc, clang, MSVC or others and shows the assembly side by side.",
        ),
        code(
          "ide-code",
          "c",
          `/* paste this into Compiler Explorer with gcc -O2 */
int square(int x) { return x * x; }
int main(void) { return square(3); }
/* you will see square inlined and folded to a constant —
   proof the optimizer works on the whole function, not line by line */`,
          "What the optimizer really does",
        ),
        jsModel(
          "asm-model",
          "What -O2 does to a loop",
          `// Simulate the idea: an unoptimized loop does N multiply-adds;
// an optimizing compiler turns sum-of-squares into closed-form math.
function slow(n) {
  let total = 0;
  for (let i = 1; i <= n; i++) total += i * i;
  return total;
}
function fast(n) {
  // closed form: n(n+1)(2n+1)/6
  return (n * (n + 1) * (2 * n + 1)) / 6;
}
console.log(["loop result for n=100:", slow(100)].join(" "));
console.log(["closed form for n=100:", fast(100)].join(" "));
console.log(["same answer:", slow(100) === fast(100)].join(" "));`,
          ["loop result for n=100: 338350", "closed form for n=100: 338350", "same answer: true"],
        ),
        realCase(
          "ide-case",
          "The optimization nobody believed",
          "A hot loop in a codec runs at 40fps. A developer 'optimizes' it by rewriting the math in a way that looks faster.",
          "Performance got worse — the new code blocked vectorization the compiler had been doing automatically.",
          "The team never looked at the assembly; they guessed. The compiler's SLP vectorizer had been doing more than the hand-written version.",
          "Use Compiler Explorer to compare before and after, and profile with perf — trust measured assembly over intuition.",
        ),
        question(
          "q-explorer",
          "clangd-explorer",
          "What does Compiler Explorer show you?",
          { run: "A running version of your program", asm: "The assembly the selected compiler generates", err: "Only syntax errors", speed: "Execution speed on your CPU" },
          "asm",
          "It compiles your snippet and displays the resulting assembly — the ground truth of what the compiler did with your code.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
    {
      id: "flags-deep",
      title: "Flags that change behavior",
      simpler: "Some flags don't just tune speed — they change what the language means. -std= and -D can silently alter your program's behavior between machines.",
      blocks: [
        text(
          "deep-text",
          "-std=c17 vs -std=gnu17: the gnu variant enables GNU extensions (typeof, statement expressions, __attribute__). -DNAME=value defines a macro at compile time — the classic source of 'works on my machine' when a build script forgets -DNDEBUG or -D_FILE_OFFSET_BITS=64. -Wconversion catches the implicit integer conversions from the last topic.",
        ),
        code(
          "deep-code",
          "c",
          `/* built with: gcc -O2 -DNDEBUG app.c
   built without: gcc -O0 app.c */
#include <assert.h>
assert(pointer != NULL);   /* checked in debug, GONE in release */
/* asserts are not error handling — they vanish under NDEBUG */`,
          "Flags that change semantics",
        ),
        jsModel(
          "flag-model",
          "Preprocessor defines as a lookup table",
          `// -DFOO=42 is just a macro table entry the preprocessor expands.
const defines = new Map([["VERSION", "3"], ["DEBUG", "1"]]);
function expand(src) {
  return src.replace(/\\b(VERSION|DEBUG|NDEBUG)\\b/g, (m) =>
    defines.has(m) ? defines.get(m) : m);
}
console.log(expand("int v = VERSION; // NDEBUG not defined"));
// with -DNDEBUG:
defines.set("NDEBUG", "1");
console.log(expand("#ifdef NDEBUG\\nfast path\\n#endif"));`,
          ["int v = 3; // NDEBUG not defined", "#ifdef 1", "fast path", "#endif"],
        ),
        realCase(
          "flag-case",
          "The 32-bit file size bug",
          "A log-rotation tool works on small files in dev but fails on multi-GB logs in production.",
          "off_t overflows — the build never defined _FILE_OFFSET_BITS=64, so files over 2GB report errors.",
          "Different build flags on the production machine; dev machines had it in CFLAGS, prod didn't.",
          "Put feature-test defines in the Makefile/CMakeLists, not on one developer's command line, and document required flags.",
        ),
        question(
          "q-gnu",
          "std-flags",
          "What is the difference between -std=c17 and -std=gnu17?",
          { none: "Nothing — same thing", gnu: "gnu17 enables GNU extensions on top of C17", old: "gnu17 is an older standard", opt: "gnu17 optimizes more" },
          "gnu",
          "The gnu variants keep GNU extensions like typeof and statement expressions; plain c17 is closer to the ISO standard.",
          { kind: "choice", difficulty: 2 },
        ),
        question(
          "q-ndebug",
          "std-flags",
          "assert() calls disappear when you compile with…",
          { o0flag: "-O0", ndebug: "-DNDEBUG (often implied by -O2 via build systems)", wall: "-Wall", g: "-g" },
          "ndebug",
          "NDEBUG removes assert side effects entirely — use real error checks for conditions that must hold in release.",
          { kind: "choice", difficulty: 1 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Setting up any C project — flags and Makefile come first",
      "Debugging 'works on my machine' build differences",
      "Checking what the compiler really did to your code",
    ],
    avoid: [
      "Memorizing every flag — learn the dozen that matter and check man pages for the rest",
      "Complex build systems — CMake comes later in the track",
    ],
  },

  explain: {
    prompt: "Explain why 'works on my machine' happens with C builds and how flags are usually the cause.",
    modelAnswer:
      "C builds depend on flags that never appear in the source: -std selects the language dialect, -D defines macros, -O changes semantics around asserts and strict aliasing, and -I/-L/-l control headers and libraries. Two machines with different CFLAGS compile genuinely different programs from identical source. The fix is to put all flags in the Makefile or CMakeLists so every build uses the same set.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-wall",
      "warnings",
      "Which flag set gives the most useful warnings?",
      { none: "No flags", wall: "-Wall -Wextra", ped: "-pedantic only", o3: "-O3" },
      "wall",
      "-Wall -Wextra enables the common warning set; -Werror makes them fatal.",
    ),
    reviewQuestion(
      "rq-make",
      "make",
      "Make rebuilds a target when…",
      { always: "Every time you run it", newer: "Any prerequisite is newer than the target", clean: "Only after make clean", manual: "Only when you pass -B" },
      "newer",
      "Make compares timestamps: newer prerequisite means stale target.",
    ),
    reviewQuestion(
      "rq-auto",
      "make",
      "In a recipe, $< refers to…",
      { target: "The target name", first: "The first prerequisite", all: "All prerequisites", dir: "The target's directory" },
      "first",
      "$< is the first prerequisite — handy for 'compile this one source'.",
    ),
    reviewQuestion(
      "rq-explorer",
      "clangd-explorer",
      "clangd gives VS Code…",
      { colors: "Syntax colors only", intel: "Real C intelligence: errors, completion, go-to-definition", run: "The ability to run C code", git: "Git integration" },
      "intel",
      "clangd is a language server using the real clang parser — errors and completions match the compiler.",
    ),
    reviewQuestion(
      "rq-std",
      "std-flags",
      "-std=c11 selects…",
      { gnu: "GNU C extensions", iso: "The ISO C11 dialect without GNU extensions", o11: "Optimization level 11", ver: "Compiler version 11" },
      "iso",
      "-std=c11 is strict ISO C11; -std=gnu11 adds GNU extensions.",
    ),
  ],

  summary: [
    "-Wall -Wextra -Werror -g -std=c17 is a sane default flag set",
    "Make rebuilds only stale targets using timestamps and prerequisites",
    "Automatic variables ($@ $< $^) and -MMD keep Makefiles short and correct",
    "clangd gives real C intelligence in the editor",
    "Compiler Explorer shows the actual assembly — the truth about optimization",
    "Flags change semantics: -D, -std=, NDEBUG can differ between machines",
  ],

  sources: [
    { label: "GCC manual: compiler options", url: "https://gcc.gnu.org/onlinedocs/gcc/Invoking-GCC.html" },
    { label: "Clang command line reference", url: "https://clang.llvm.org/docs/ClangCommandLineReference.html" },
    { label: "GNU Make manual", url: "https://www.gnu.org/software/make/manual/make.html" },
    { label: "Compiler Explorer", url: "https://godbolt.org/" },
  ],
};
