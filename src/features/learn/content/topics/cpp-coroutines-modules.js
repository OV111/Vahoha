// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-coroutines-modules",
  title: "C++ coroutines and modules",
  mystery: "A coroutine returned a value that referenced its own stack frame — perfectly valid code, compiled clean, and crashed only when the caller used the result. The 'return' wasn't a return at all. What did the compiler actually generate?",
  minutes: 55,
  lang: "cpp",
  requires: ["cpp-classes", "cpp-concurrency"],

  shortAnswer:
    "Coroutines (co_await/co_yield/co_return) suspend and resume functions, enabling lazy sequences and async without callbacks. The compiler transforms them into a state machine with a promise type and handle — powerful but subtle lifetime rules. std::generator (C++23) produces lazy sequences. Modules (C++20) replace #include with import — faster builds, better encapsulation — but toolchain support is still maturing. Both are modern C++'s biggest structural changes.",

  ideas: [
    { id: "coroutine-basics", text: "co_await suspends until ready, co_yield produces values, co_return ends — the compiler builds a state machine" },
    { id: "promise-handle", text: "Every coroutine has a promise type (storage) and handle (resumption) — the compiler-generated state machine uses them" },
    { id: "generator", text: "std::generator (C++23) yields lazy sequences — pull-based iteration without building containers" },
    { id: "coroutine-lifetime", text: "Coroutine frames outlive stack — references to locals dangle; parameters are copied into the frame" },
    { id: "modules-basics", text: "Modules replace #include with import — named, encapsulated compilation units; faster builds, no header leaks" },
    { id: "module-adoption", text: "Modules need CMake 3.28+ and compiler support — still maturing; header units bridge the gap" },
  ],

  misconceptions: [
    {
      id: "coroutine-async",
      belief: "Coroutines are just async/await for threads",
      correction: "Coroutines are compiler-generated state machines — they can be lazy sequences (generator), async tasks, or anything suspendable. Not tied to threads or async specifically.",
    },
    {
      id: "coawait-thread",
      belief: "co_await switches to another thread",
      correction: "co_await suspends the coroutine — resumption may be same thread, different thread, or never. It's cooperative, not preemptive threading.",
    },
    {
      id: "coroutine-stack",
      belief: "Coroutine locals live on the stack like normal functions",
      correction: "The compiler moves locals into a heap-allocated coroutine frame that persists across suspensions — stack references dangle.",
    },
    {
      id: "modules-include",
      belief: "Modules are just a better #include",
      correction: "Modules are compilation units with explicit exports — no textual inclusion, no macro leakage, faster builds. import is semantic, not textual.",
    },
    {
      id: "modules-ready",
      belief: "C++ modules are fully ready for production everywhere",
      correction: "Support is maturing — CMake 3.28+ helps, but compiler/toolchain gaps remain. Header units and fallback strategies are still needed.",
    },
  ],

  sections: [
    {
      id: "coroutine-basics",
      title: "Coroutines suspend and resume",
      simpler:
        "A coroutine is a function that can pause mid-execution and resume later — like a video that buffers. co_await waits for something, co_yield produces a value and pauses, co_return finishes. The compiler transforms it into a state machine.",
      blocks: [
        text(
          "cor-1",
          `Coroutines (C++20) let functions **suspend and resume** — the compiler rewrites them into a state machine:

- \`co_await expr\` — suspend until expr is ready, then resume
- \`co_yield value\` — produce a value and suspend (for generators)
- \`co_return value\` — finish the coroutine

The magic: the function's locals move into a **heap-allocated coroutine frame** that persists across suspensions — that's how state survives between pauses. The compiler generates a **promise type** (storage for results) and **handle** (resumption mechanism).`,
        ),
        {
          id: "cor-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Simple coroutine: counts down
std::generator<int> countdown(int n) {
  for (int i = n; i > 0; --i)
    co_yield i;        // produce i, suspend
  co_return;           // done
}

for (int x : countdown(3))  // lazy: 3, 2, 1
  std::cout << x;`,
        },
        question(
          "q-coroutine",
          "coroutine-basics",
          "What does the compiler turn a coroutine into?",
          {
            statemachine: "A state machine with heap-allocated frame — suspends/resumes via promise and handle",
            thread: "A new thread",
            callback: "A callback chain",
          },
          "statemachine",
          "Coroutines are compiler-generated state machines — locals move to a heap frame that persists across suspensions.",
          { difficulty: 2 }),
        text(
          "cor-2",
          `Coroutines aren't 'async' — they're a general suspension mechanism. \`std::generator\` (C++23) uses them for **lazy sequences**: produce values on demand, no container built upfront. Async tasks, cooperative multitasking, and parsers all build on the same primitive.`,
        ),
      ],
    },
    {
      id: "promise",
      title: "Promise types and lifetime",
      simpler:
        "Every coroutine has a promise object (the 'result box') and a handle (the 'resume button'). The compiler calls promise methods at each suspension point. Lifetime is subtle — the frame is heap-allocated but references to stack locals still dangle.",
      blocks: [
        text(
          "prom-1",
          `The **promise type** defines coroutine behavior — \`initial_suspend\`, \`final_suspend\`, \`return_value\`, \`yield_value\`, \`await_ready\`, \`await_suspend\`, \`await_resume\`. The compiler calls these at each point.

**Lifetime pitfalls**: coroutine parameters are copied into the frame, but **references to caller's stack still dangle** — \`co_await\` a function taking \`const T&\` where T is a local: the reference outlives the frame? No — the caller's local dies when caller returns, but the coroutine may resume later. Always pass by value into coroutines that suspend.`,
        ),
        {
          id: "prom-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// DANGER: reference to stack local
std::generator<int> bad(const std::vector<int> &data) {
  for (int x : data)   // data is caller's stack!
    co_yield x;        // coroutine suspends — data may die
}

// SAFE: copy into frame
std::generator<int> good(std::vector<int> data) {
  for (int x : data)   // data copied into coroutine frame
    co_yield x;
}`,
        },
        question(
          "q-lifetime",
          "coroutine-lifetime",
          "Why must coroutine parameters be passed by value, not const&?",
          {
            dangle: "The coroutine may suspend and resume after the caller's stack frame is gone — references dangle",
            copy: "References are slower",
            legal: "It's required",
          },
          "dangle",
          "Coroutines outlive their caller's stack — parameters copied into the frame are safe, references to caller locals dangle.",
          { difficulty: 3 }),
        realCase(
          "coroutine-case",
          "The generator that read freed memory",
          "A std::generator took const std::vector<int>& and yielded elements lazily. Callers iterated after the vector went out of scope — garbage values.",
          "The coroutine frame held a reference to the caller's stack vector — when the caller returned, the vector died but the generator kept yielding from freed memory.",
          "Reference parameters to coroutines dangle across suspensions — the frame outlives the caller's stack.",
          "Changed parameter to by-value — the vector copies into the coroutine frame, safe across suspensions.",
        ),
      ],
    },
    {
      id: "generator",
      title: "std::generator and lazy sequences",
      simpler:
        "std::generator is a coroutine that yields values one at a time — like a conveyor belt that produces items only when someone asks. No vector built upfront, no memory for the whole sequence.",
      blocks: [
        text(
          "gen-1",
          `\`std::generator<T>\` (C++23) is a coroutine that produces a lazy sequence — each \`co_yield\` hands one value to the consumer, then suspends until they ask for the next. Perfect for:

- Infinite sequences (fibonacci, primes)
- Filtering/transforming without intermediate containers
- Streaming/parsing where you don't want everything in memory

\`\`\`cpp
std::generator<int> fibonacci() {
  int a = 0, b = 1;
  while (true) {
    co_yield a;
    std::tie(a, b) = std::pair{b, a + b};
  }
}
\`\`\`cpp

Consumers use normal range-for — the generator produces on demand.`,
        ),
        {
          id: "gen-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Lazy pipeline — no intermediate vectors
std::generator<int> process() {
  for (int i = 0; i < 1000000; ++i) {
    if (i % 2 == 0) co_yield i * 2;
  }
}

for (int x : process() | std::views::take(10))
  std::cout << x;  // only computes what's needed`,
        },
        question(
          "q-generator",
          "generator",
          "What makes std::generator 'lazy'?",
          {
            demand: "Values are produced only when the consumer asks — no upfront computation or storage",
            fast: "It's faster",
            small: "It uses less memory",
          },
          "demand",
          "co_yield suspends after each value — computation happens on demand, not eagerly. Infinite sequences work because only needed values compute.",
          { difficulty: 2 }),
      ],
    },
    {
      id: "modules",
      title: "C++ modules",
      simpler:
        "Modules are named, encapsulated compilation units — instead of #include copying header text everywhere, you import a module's interface once. Faster builds, no macro leakage, cleaner dependencies. But toolchain support is still maturing.",
      blocks: [
        text(
          "mod-1",
          `C++20 **modules** replace textual #include with semantic **import**:

\`\`\`cpp
// math.cppm — module interface
export module math;
export int add(int a, int b) { return a + b; }

// main.cpp
import math;
int result = add(1, 2);
\`\`\`cpp

Benefits: faster builds (no re-parsing headers), better encapsulation (only exports visible), no macro pollution. The compiler knows exactly what a module exports — no include-order bugs.

**Catch**: toolchain support is still maturing — CMake 3.28+ helps, but compiler gaps remain. **Header units** (\`import <vector>\`) bridge the gap for standard library. Migration is gradual — leaf libraries first.`,
        ),
        {
          id: "mod-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Module interface unit (.cppm)
export module geometry;
export struct Point { double x, y; };
export double distance(Point a, Point b);

// Implementation unit (.cpp)
module geometry;
double distance(Point a, Point b) {
  return std::hypot(a.x - b.x, a.y - b.y);
}

// Consumer
import geometry;
Point p{0,0}, q{3,4};
double d = distance(p, q);  // 5.0`,
        },
        question(
          "q-modules",
          "modules-basics",
          "What does `import math;` do differently from `#include <math.h>`?",
          {
            semantic: "Semantic import — compiler loads the module's compiled interface, not textual inclusion",
            faster: "It's faster",
            clean: "It's cleaner",
          },
          "semantic",
          "Modules are compiled units with explicit exports — no text copying, no macro leakage, faster builds.",
          { difficulty: 2 }),
        realCase(
          "module-case",
          "The build that went from 10min to 30sec",
          "A large project spent 10 minutes compiling — every .cpp re-parsed the same 50 headers. Switching leaf modules to C++20 modules cut it to 30 seconds.",
          "Headers are textually included and re-parsed per translation unit — O(n×headers) compilation. Modules compile once and share the interface.",
          "Textual inclusion duplicates parsing work — modules' semantic import avoids it.",
          "Converted leaf libraries to modules with CMake 3.28+ — build time dropped 20x, dependencies clarified.",
        ),
      ],
    },
    {
      id: "adoption",
      title: "Module adoption and header units",
      simpler:
        "Modules aren't a flag-day migration — convert leaf libraries first, keep headers for compatibility. Header units let you import standard headers as modules during transition. CMake 3.28+ is the practical entry point.",
      blocks: [
        text(
          "adopt-1",
          `**Adoption strategy**: modules are opt-in per file — you can mix modules and headers. Convert **leaf libraries** (no dependencies) first, then work up. Keep headers for public API compatibility during transition.

**Header units** (\`import <vector>\`) let standard library headers be imported as modules — bridges the gap while toolchains mature. CMake 3.28+ has first-class module support (\`FILE_SET CXX_MODULES\`).

**Coroutines** need a promise type — use \`std::generator\` for sequences, or libraries like cppcoro for async. Both features are powerful but require understanding their runtime model.`,
        ),
        {
          id: "adopt-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `# CMakeLists.txt — module support (3.28+)
cmake_minimum_required(VERSION 3.28)
add_library(math)
target_sources(math PUBLIC FILE_SET cxx_modules
  TYPE CXX_MODULES FILES math.cppm)

# Consumer imports the module
target_link_libraries(app PRIVATE math)`,
        },
        question(
          "q-adopt",
          "module-adoption",
          "What's the recommended module migration strategy?",
          {
            leaf: "Convert leaf libraries first — modules and headers can coexist during transition",
            all: "Convert everything at once",
            never: "Don't use modules",
          },
          "leaf",
          "Modules are per-file opt-in — leaf-first migration with header fallback is the practical path.",
          { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::generator for lazy sequences — infinite, filtered, streaming",
      "Coroutines for suspendable computations — parsers, async tasks",
      "Pass coroutine parameters by value — references dangle across suspensions",
      "Modules for leaf libraries with CMake 3.28+ — faster builds, better encapsulation",
      "Header units (import <vector>) during module transition",
      "Mix modules and headers — adoption is gradual",
    ],
    avoid: [
      "Coroutine parameters by reference — they dangle across suspensions",
      "Assuming coroutines are threads — they're state machines, cooperative",
      "Modules for everything at once — toolchain gaps remain",
      "Coroutines without understanding promise/handle lifetime",
      "Header-only modules that export implementation details",
    ],
  },

  explain: {
    prompt:
      "Explain C++ coroutines (co_await/yield/return, promise/handle, generator, lifetime) and modules (import vs include, adoption).",
    modelAnswer:
      "Coroutines suspend and resume — co_await waits, co_yield produces, co_return ends. The compiler generates a state machine with heap-allocated frame; promise type defines behavior, handle resumes. std::generator (C++23) produces lazy sequences — values computed on demand, infinite sequences possible. Lifetime trap: parameters must be by value — references to caller stack dangle across suspensions. Modules replace #include with import — semantic, encapsulated compilation units with explicit exports; faster builds, no macro leakage. Adoption is gradual: leaf libraries first, header units bridge gaps, CMake 3.28+ supports them. Both are powerful but require understanding their runtime model.",
  },

  reviewQuestions: [
    reviewQuestion("r-coroutine", "coroutine-basics", "A coroutine is...", {
      fsm: "A compiler-generated state machine that suspends/resumes via heap frame",
      thread: "A thread",
      async: "An async function",
    }, "fsm", "Coroutines are state machines — locals move to heap frame persisting across suspensions.", { difficulty: 2 }),
    reviewQuestion("r-coawait", "coroutine-basics", "co_await does...", {
      suspend: "Suspends until ready, then resumes — cooperative, not threading",
      thread: "Switches threads",
      wait: "Blocks",
    }, "suspend", "co_await suspends the coroutine — resumption may be same/different thread or never.", { difficulty: 2 }),
    reviewQuestion("r-lifetime", "coroutine-lifetime", "Coroutine params should be by value because...", {
      dangle: "References to caller stack dangle across suspensions",
      copy: "References are slower",
      legal: "Required",
    }, "dangle", "Frame outlives caller stack — by-value params copy into frame, refs dangle.", { difficulty: 3 }),
    reviewQuestion("r-generator", "generator", "std::generator is...", {
      lazy: "A lazy sequence — co_yield produces on demand",
      vector: "A vector",
      async: "An async task",
    }, "lazy", "Generator yields values one at a time — no upfront computation, infinite sequences work.", { difficulty: 2 }),
    reviewQuestion("r-modules", "modules-basics", "import differs from #include by...", {
      semantic: "Semantic import — compiled interface, not textual inclusion",
      fast: "Being faster",
      clean: "Being cleaner",
    }, "semantic", "Modules are compiled units with exports — no text copying, no macro leakage.", { difficulty: 2 }),
    reviewQuestion("r-adopt", "module-adoption", "Module migration strategy is...", {
      leaf: "Leaf libraries first — modules and headers coexist",
      all: "Convert everything",
      never: "Don't use",
    }, "leaf", "Per-file opt-in — gradual migration with header fallback.", { difficulty: 1 }),
  ],

  summary: [
    "Coroutines = compiler state machines — co_await suspends, co_yield produces, co_return ends",
    "Promise type + handle drive the state machine; frame is heap-allocated",
    "std::generator = lazy sequences — infinite, filtered, streaming",
    "Coroutine params by value — references dangle across suspensions",
    "Modules = semantic import replacing textual #include — faster, encapsulated",
    "Adoption is gradual — leaf first, CMake 3.28+, header units bridge",
  ],

  sources: [
    { label: "cppreference: Coroutines", url: "https://en.cppreference.com/w/cpp/language/coroutines" },
    { label: "cppreference: std::generator", url: "https://en.cppreference.com/w/cpp/generator" },
    { label: "cppreference: Modules", url: "https://en.cppreference.com/w/cpp/language/modules" },
    { label: "Clang: C++ Modules", url: "https://clang.llvm.org/docs/StandardCPlusPlusModules.html" },
    { label: "CMake: C++ modules", url: "https://cmake.org/cmake/help/latest/manual/cmake-cxxmodules.7.html" },
    { label: "Lewis Baker: C++ Coroutines", url: "https://lewissbaker.github.io/" },
  ],
};
