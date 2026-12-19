// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-performance",
  title: "C++ performance engineering",
  mystery: "Two functions did the same work — one took 3 seconds, the other 0.03. Same algorithm, same data, same machine. The only difference: one read memory in order, the other jumped around it randomly. What was the CPU actually waiting for?",
  minutes: 55,
  lang: "cpp",
  requires: ["cpp-stl", "cpp-memory"],

  shortAnswer:
    "Performance in C++ is mostly memory: cache lines (64B), locality (sequential access beats random), data layout (AoS vs SoA), alignment/padding, false sharing. The CPU stalls waiting for memory far more than computing. Measure with Google Benchmark and perf; read assembly in Compiler Explorer. Allocators (std::pmr, arenas) control memory placement. Optimize after measuring — the bottleneck is rarely where you think.",

  ideas: [
    { id: "cache-locality", text: "CPU caches fetch 64-byte lines — sequential access hits cache, random access misses and stalls the pipeline" },
    { id: "aos-vs-soa", text: "Array of structs keeps objects together; struct of arrays groups fields — SoA wins for field-wise access, AoS for object-wise" },
    { id: "layout-padding", text: "Structs pad to alignment — reordering fields can shrink size; false sharing happens when threads write different fields on the same cache line" },
    { id: "allocators", text: "std::pmr polymorphic allocators + arenas reduce allocation cost — bump allocators for batch allocation" },
    { id: "measure-first", text: "Measure before optimizing — Google Benchmark for micro, perf for system; Compiler Explorer shows generated assembly" },
    { id: "hidden-costs", text: "Hidden costs: allocations in loops, unnecessary copies, bounds checks, virtual calls — profile finds them, intuition misses them" },
  ],

  misconceptions: [
    {
      id: "algorithm-only",
      belief: "Performance is about algorithms — Big-O is all that matters",
      correction: "Memory access patterns dominate — a O(n) algorithm with bad locality can lose to O(n log n) with good locality. Cache misses cost ~100 cycles; a well-ordered loop beats a 'better' algorithm.",
    },
    {
      id: "optimize-early",
      belief: "Optimize early — write fast code from the start",
      correction: "Premature optimization optimizes the wrong thing — profile first, find the actual bottleneck, then optimize that. Most 'optimizations' target code that wasn't the problem.",
    },
    {
      id: "vector-always",
      belief: "std::vector is always the fastest container",
      correction: "vector wins on locality for sequential access, but SoA layouts and custom allocators can beat it for specific access patterns. Measure your actual pattern.",
    },
    {
      id: "padding-waste",
      belief: "Struct padding is always waste to eliminate",
      correction: "Padding enables alignment — unaligned access is slower or faults on some architectures. Sometimes padding is free performance; reordering fields to minimize padding while keeping hot fields together is the real win.",
    },
    {
      id: "atomic-slow",
      belief: "std::atomic is always slower than mutex",
      correction: "For single values atomics are lock-free and fast; mutexes have overhead. But contended atomics can be slower than a well-designed lock-free structure — measure contention.",
    },
  ],

  sections: [
    {
      id: "cache",
      title: "Cache lines and locality",
      simpler:
        "The CPU doesn't read memory byte-by-byte — it fetches 64-byte chunks (cache lines) into a fast cache. Reading sequentially hits the same line repeatedly; jumping around misses constantly and stalls the pipeline waiting for memory.",
      blocks: [
        text(
          "cache-1",
          `The memory hierarchy: registers (~1 cycle) → L1 cache (~4) → L2 (~12) → L3 (~40) → RAM (~200+). Each level is bigger but slower. The CPU fetches memory in **cache lines** — typically 64 bytes — not individual values.

**Temporal locality**: recently used data stays in cache — loops benefit. **Spatial locality**: adjacent data comes free in the same line — sequential access wins.

A cache miss costs ~100+ cycles — often more than the computation itself. This is why **data layout beats algorithm** in real programs: a simple loop over contiguous memory can beat a 'smarter' algorithm that jumps around.

\`\`\`cpp
// Sequential — cache-friendly
for (int i = 0; i < n; ++i) sum += data[i];

// Strided/random — cache-hostile
for (int i = 0; i < n; ++i) sum += data[perm[i]];  // perm randomizes order
\`\`\``,
        ),
        {
          id: "cache-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// AoS: objects together — good for object-wise access
struct Particle { float x, y, z, vx, vy, vz; };
std::vector<Particle> particles;

// SoA: fields together — good for field-wise access
struct Particles {
  std::vector<float> x, y, z, vx, vy, vz;
};

// Access all x's: SoA reads contiguous, AoS strided`,
        },
        question(
          "q-locality",
          "cache-locality",
          "Why is sequential memory access faster than random access to the same data?",
          {
            lines: "CPU fetches 64-byte cache lines — sequential hits same line, random misses constantly",
            prefetch: "Prefetching is automatic",
            cache: "Random is cached better",
          },
          "lines",
          "Cache lines fetch 64B chunks — sequential access reuses the line, random access misses and stalls ~100 cycles each.",
          { difficulty: 2 }),
        realCase(
          "layout-case",
          "The particle simulation that was 10x slow",
          "A physics sim processed particles stored as array-of-structs but only needed positions — it read 24-byte structs to use 4 bytes of position, thrashing cache.",
          "AoS layout wasted cache bandwidth — each particle's position was separated by velocity/mass fields, so every access pulled a full cache line for 4 useful bytes.",
          "Array-of-structs is object-oriented but cache-hostile for field-wise access — the CPU fetched whole lines for partial data.",
          "Switched to struct-of-arrays — positions contiguous, velocities separate. Cache misses dropped, sim ran 10x faster.",
        ),
      ],
    },
    {
      id: "layout",
      title: "Data layout and false sharing",
      simpler:
        "Structs pad fields to alignment boundaries — reordering can shrink them. And two threads writing different fields on the same cache line 'share' it — they invalidate each other's cache constantly (false sharing), killing parallel performance.",
      blocks: [
        text(
          "layout-1",
          `**Padding**: structs align fields to their size — \`struct { char c; int i; }\` pads to 8 bytes (1 char + 3 pad + 4 int). Reordering fields (largest first) minimizes padding.

**False sharing**: two threads write different variables that happen to share a 64-byte cache line — each write invalidates the other's cache, forcing reloads. Fix: pad to separate cache lines or use alignas(64).

\`\`\`cpp
struct alignas(64) PaddedCounter {
  std::atomic<int> value;  // own cache line — no false sharing
};
\`\`\``,
        ),
        {
          id: "layout-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Bad: two counters share a cache line
struct Counters {
  std::atomic<int> a;
  std::atomic<int> b;   // same 64B line as a!
};
// Threads writing a and b invalidate each other's cache

// Good: each on own cache line
struct alignas(64) Counter {
  std::atomic<int> value;
};`,
        },
        question(
          "q-false",
          "layout-padding",
          "What is false sharing?",
          {
            cache: "Two threads writing different vars on the same cache line — constant invalidation",
            race: "A data race",
            pad: "Struct padding",
          },
          "cache",
          "Different variables on one cache line — each write evicts the other's cached copy, killing performance without a data race.",
          { difficulty: 3 }),
      ],
    },
    {
      id: "allocators",
      title: "Allocators and arenas",
      simpler:
        "Every new/delete is an allocator call — expensive for small frequent allocations. Arenas allocate big chunks and bump-allocate from them — one malloc, many objects, freed all at once. std::pmr makes allocators polymorphic.",
      blocks: [
        text(
          "alloc-1",
          `**std::pmr** (C++17): polymorphic memory resources — containers take an allocator that can be swapped at runtime. \`std::pmr::monotonic_buffer_resource\` is an arena: allocate from a pre-reserved buffer, never free individually, reset() frees all at once.

Use for: game objects, parse trees, batch processing — many small allocations with similar lifetimes. One big malloc instead of thousands of small ones — faster allocation, better locality, simpler cleanup.

\`\`\`cpp
std::pmr::monotonic_buffer_resource pool;
std::pmr::vector<int> v(&pool);  // allocates from pool
\`\`\``,
        ),
        {
          id: "alloc-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Arena allocation — one big block, bump-allocate
char buffer[1 << 20];  // 1MB arena
std::pmr::monotonic_buffer_resource arena(buffer);

std::pmr::vector<Node> nodes(&arena);
for (int i = 0; i < 10000; ++i)
  nodes.emplace_back(i);  // bump-allocated, no malloc each

// All freed when arena resets — O(1) cleanup`,
        },
        question(
          "q-arena",
          "allocators",
          "When is an arena/monotonic_buffer_resource better than new/delete?",
          {
            batch: "Many small allocations with similar lifetimes — one big block, bump-allocate, reset together",
            always: "Always",
            never: "Never",
          },
          "batch",
          "Arenas excel at batch allocation — games, parsers, temporary structures freed together.",
          { difficulty: 2 }),
        realCase(
          "alloc-case",
          "The game that stuttered on allocation",
          "A game allocated thousands of small objects per frame — particle effects, UI elements. Frame times spiked randomly when the allocator ran out of fast bins.",
          "Frequent small mallocs fragment the heap and hit slow paths — each allocation has overhead, and fragmentation makes some frames much slower.",
          "Per-object new/delete doesn't scale — thousands of small allocations per frame overwhelm the allocator.",
          "Switched to arena allocation — one big block per frame, bump-allocate all objects, reset at frame end. Allocation cost ~zero.",
        ),
      ],
    },
    {
      id: "measure",
      title: "Measure, don't guess",
      simpler:
        "Optimization without measurement is guessing — you optimize what you think is slow, not what is. Google Benchmark for microbenchmarks, perf for system profiling, Compiler Explorer for assembly. The bottleneck is rarely where intuition says.",
      blocks: [
        text(
          "meas-1",
          `**The golden rule**: measure first, optimize second. Profile shows where time actually goes — intuition is wrong ~80% of the time.

- **Google Benchmark** — microbenchmarks: time specific functions with warmup, repetitions, statistics
- **perf** — system profiler: where CPU time goes across the whole program
- **Compiler Explorer** (godbolt.org) — paste code, see generated assembly — understand what the compiler actually does
- **Valgrind/callgrind** — instruction-level profiling

Optimization workflow: profile → find hotspot → understand why → optimize → re-measure. Never optimize without the profile.`,
        ),
        {
          id: "meas-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Google Benchmark
static void BM_vector_push(benchmark::State &state) {
  for (auto _ : state) {
    std::vector<int> v;
    for (int i = 0; i < 1000; ++i) v.push_back(i);
  }
}
BENCHMARK(BM_vector_push);

// perf record ./app
// perf report — shows hotspots`,
        },
        question(
          "q-measure",
          "measure-first",
          "Why measure before optimizing?",
          {
            actual: "Intuition is wrong ~80% — the bottleneck is rarely where you think",
            fast: "It's faster",
            easy: "It's easier",
          },
          "actual",
          "Profile shows real hotspots — optimizing unmeasured code wastes effort on non-bottlenecks.",
          { difficulty: 1 }),
        realCase(
          "premature-case",
          "The optimization that made it slower",
          "A team 'optimized' a function with manual memory pooling — it got 15% slower. The function wasn't the bottleneck; the pool added overhead.",
          "They optimized without profiling — the function was already fast, and the 'optimization' added complexity and overhead.",
          "Premature optimization targets assumed bottlenecks — the real hotspot was elsewhere (I/O, cache misses).",
          "Profiled first — found the actual bottleneck was memory allocation in a different function. Fixed that instead.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Profile first — Google Benchmark for micro, perf for system",
      "Sequential memory access — cache lines reward locality",
      "SoA layout for field-wise access; AoS for object-wise",
      "alignas(64) to prevent false sharing in multithreaded code",
      "std::pmr arenas for batch allocation patterns",
      "Compiler Explorer to understand generated assembly",
    ],
    avoid: [
      "Optimizing without measuring — intuition is wrong",
      "Random access patterns — cache misses cost ~100 cycles",
      "Per-object allocation in hot loops — use arenas",
      "False sharing — pad shared atomics to cache lines",
      "Assuming vector is always fastest — measure your pattern",
      "Micro-optimizing non-bottlenecks — profile finds the real ones",
    ],
  },

  explain: {
    prompt:
      "Explain C++ performance: cache lines/locality, AoS vs SoA, padding/false sharing, allocators/arenas, and measurement.",
    modelAnswer:
      "CPU caches fetch 64-byte lines — sequential access hits, random misses stall ~100 cycles. Memory hierarchy (registers→L1→L2→L3→RAM) means locality dominates: temporal (reuse) and spatial (adjacent) both matter. AoS keeps objects together (good for object-wise access); SoA groups fields (good for field-wise). Struct padding aligns fields — reorder to minimize; false sharing happens when threads write different fields on one cache line — fix with alignas(64). std::pmr arenas allocate big blocks for batch allocation — games, parsers. Measure first: Google Benchmark for micro, perf for system, Compiler Explorer for assembly. Optimize the measured bottleneck, not the assumed one.",
  },

  reviewQuestions: [
    reviewQuestion("r-locality", "cache-locality", "Cache lines are...", {
      lines: "64-byte chunks — sequential access hits, random misses",
      bytes: "1-byte reads",
      pages: "4KB pages",
    }, "lines", "CPU fetches 64B lines — locality determines hit rate.", { difficulty: 1 }),
    reviewQuestion("r-aos", "aos-vs-soa", "SoA beats AoS when...", {
      field: "Accessing fields across all objects — contiguous field data",
      object: "Accessing whole objects",
      always: "Always",
    }, "field", "SoA groups fields — field-wise access is contiguous. AoS groups objects.", { difficulty: 2 }),
    reviewQuestion("r-false", "layout-padding", "False sharing is...", {
      cache: "Threads writing different vars on same cache line — constant invalidation",
      race: "A data race",
      pad: "Padding waste",
    }, "cache", "Same cache line, different vars — writes evict each other's cache.", { difficulty: 3 }),
    reviewQuestion("r-arena", "allocators", "Arena allocation is best for...", {
      batch: "Many small allocations with similar lifetimes — bump-allocate, reset together",
      always: "Always",
      never: "Never",
    }, "batch", "One big block, bump allocation, O(1) cleanup — games, parsers.", { difficulty: 2 }),
    reviewQuestion("r-measure", "measure-first", "Why measure before optimizing?", {
      actual: "Intuition is wrong — bottleneck is rarely where you think",
      fast: "It's faster",
      easy: "It's easier",
    }, "actual", "Profile shows real hotspots — unmeasured optimization wastes effort.", { difficulty: 1 }),
    reviewQuestion("r-miss", "cache-locality", "A cache miss costs roughly...", {
      cycles: "~100+ cycles — often more than the computation",
      ns: "1 nanosecond",
      free: "Nothing",
    }, "cycles", "Memory latency dominates — locality is the #1 optimization.", { difficulty: 1 }),
  ],

  summary: [
    "Cache lines = 64B chunks — sequential beats random by ~100x",
    "Memory hierarchy: registers→L1→L2→L3→RAM — locality dominates",
    "AoS for object-wise access; SoA for field-wise",
    "Padding aligns fields; false sharing kills parallel perf — alignas(64)",
    "std::pmr arenas for batch allocation — one malloc, many objects",
    "Measure first — Google Benchmark, perf, Compiler Explorer",
  ],

  sources: [
    { label: "cppreference: pmr", url: "https://en.cppreference.com/w/cpp/memory" },
    { label: "Google Benchmark", url: "https://github.com/google/benchmark" },
    { label: "Compiler Explorer", url: "https://godbolt.org/" },
    { label: "Agner Fog: Optimization resources", url: "https://www.agner.org/optimize/" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "Effective Modern C++ (Meyers)", url: "https://www.aristeia.com/books.html" },
  ],
};
