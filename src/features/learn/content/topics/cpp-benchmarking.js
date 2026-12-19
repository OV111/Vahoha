// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-benchmarking",
  title: "C++ benchmarking and profiling",
  mystery: "A function 'takes 50ms' in production but 5ms in tests — same code, same input. The difference: production runs under different compiler flags, CPU load, and cache state. Timing code with std::chrono in a loop gives misleading results. How do you measure performance correctly?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-cache-layout", "cpp-tooling"],

  shortAnswer:
    "Timing code with chrono in a loop is misleading — compiler optimizes away 'useless' work, cache state varies, CPU frequency scales. Google Benchmark runs iterations properly with statistical rigor. For deep analysis: gprof (call graph) or perf (sampling profiler). Measure before optimizing; benchmark in release mode (-O2/-O3) matching production.",

  ideas: [
    { id: "google-bench", text: "Google Benchmark — statistical benchmarking: iterations, warmup, outlier detection, proper measurement" },
    { id: "naive-timing", text: "Naive chrono timing misleading — compiler optimizes, cache varies, CPU scales" },
    { id: "gprof", text: "gprof — call graph profiler showing time per function and call counts" },
    { id: "perf", text: "perf — Linux sampling profiler: CPU cycles, cache misses, branch misses per instruction" },
    { id: "release-bench", text: "Benchmark in release mode (-O2/-O3) — debug builds have different performance characteristics" },
    { id: "workflow", text: "Workflow: baseline benchmark → profile → optimize → re-benchmark → CI regression checks" },
  ],

  misconceptions: [
    {
      id: "chrono-timing",
      belief: "std::chrono timing in a loop gives accurate results",
      correction: "Compiler may optimize the measured code away, cache state varies, CPU frequency scales — naive timing is unreliable.",
    },
    {
      id: "benchmark-debug",
      belief: "Benchmark in debug mode for accurate results",
      correction: "Debug builds are 10-100x slower with different optimization — benchmark in release mode matching production.",
    },
    {
      id: "optimize-first",
      belief: "Optimize first, measure later",
      correction: "Premature optimization wastes effort — profile first, optimize hotspots, measure improvement.",
    },
  ],

  sections: [
    {
      id: "naive",
      title: "Why naive timing fails",
      simpler: "Timing code with chrono seems simple but lies — compiler sees 'result unused' and deletes the work, cache is cold/warm unpredictably, CPU boosts frequency. You measure the optimizer, not your code.",
      blocks: [
        text("nt-1", `**Naive timing problems**:\n\n\`\`\`cpp\nauto start = steady_clock::now();\ndo_work();\nauto elapsed = steady_clock::now() - start;\n\`\`\`cpp\n\nIssues:\n- Compiler may optimize away 'unused' result\n- Cache state varies — cold vs warm\n- CPU frequency scaling — turbo vs idle\n- Single measurement — no statistics\n\nNeed: prevent optimization, multiple runs, statistical analysis.`),
        { id: "nt-code", type: "code", lang: "cpp", runnable: false, source: `// Compiler optimizes this away:
int sum = 0;
for (int i = 0; i < 1000000; ++i) sum += i;
// if sum unused → entire loop deleted!

// Fix: use result or compiler barrier:
asm volatile("" ::: "memory");  // prevents optimization` },
        question("q-nt", "naive-timing", "Naive chrono timing fails because...", {
          optimize: "Compiler optimizes measured code, cache/CPU vary",
          slow: "Too slow",
          accurate: "Accurate",
        }, "optimize", "Single timing doesn't control for optimization, cache state, or CPU frequency — need proper benchmarking.", { difficulty: 2 }),
        realCase("nt-case", "The benchmark that showed 0ms", "A function benchmarked with chrono showed 0ms — compiler had optimized the entire function call away because result was unused.", "Dead code elimination — compiler removed 'useless' computation.", "Benchmark didn't prevent optimization of measured code.", "Used Google Benchmark which prevents optimization and runs proper iterations."),
      ],
    },
    {
      id: "google-bench",
      title: "Google Benchmark",
      simpler: "Google Benchmark runs your function many times with proper methodology — warmup iterations, statistical analysis, prevents optimization. Reports mean, stddev, outliers. The standard for C++ microbenchmarks.",
      blocks: [
        text("gb-1", `**Google Benchmark** methodology:\n\n- Multiple iterations with warmup — stable measurements\n- Prevents dead-code elimination — result used\n- Statistical analysis — mean, stddev, outliers\n- Reports CPU time, not wall time\n\n\`\`\`cpp\n#include <benchmark/benchmark.h>\nstatic void BM_MyFunc(benchmark::State& state) {\n  for (auto _ : state) { do_work(); }\n}\nBENCHMARK(BM_MyFunc);\n\`\`\`cpp`),
        { id: "gb-code", type: "code", lang: "cpp", runnable: false, source: `// Benchmark comparing implementations:
static void BM_Version1(benchmark::State& state) {
  for (auto _ : state) version1();
}
static void BM_Version2(benchmark::State& state) {
  for (auto _ : state) version2();
}
BENCHMARK(BM_Version1)->Unit(benchmark::kMillisecond);
BENCHMARK(BM_Version2)->Unit(benchmark::kMillisecond);` },
        question("q-gb", "google-bench", "Google Benchmark provides...", {
          stats: "Statistical rigor — iterations, warmup, outlier detection",
          simple: "Simple timing",
          manual: "Manual control",
        }, "stats", "Proper methodology prevents optimization artifacts and provides reliable measurements.", { difficulty: 1 }),
        realCase("gb-case", "The 'optimization' that wasn't", "A developer 'optimized' a function and benchmarked with chrono — showed 30% improvement. Google Benchmark showed it was actually 5% SLOWER.", "Naive timing misled — single run, cache effects, no statistics.", "Improper benchmarking methodology.", "Switched to Google Benchmark — proper iterations revealed true performance."),
      ],
    },
    {
      id: "profilers",
      title: "gprof and perf",
      simpler: "Benchmarks tell you WHAT is slow; profilers tell you WHY. gprof shows call graph (time per function); perf samples CPU to find hotspots — cache misses, branch misses, instruction-level analysis.",
      blocks: [
        text("prof-1", `**Profilers**:\n\n- **gprof**: compile with -pg, run, gprof shows call graph — time per function, call counts\n- **perf** (Linux): sampling profiler — CPU cycles, cache misses, branch misses per instruction\n- **valgrind callgrind**: detailed call graph with cache simulation\n\nWorkflow: benchmark identifies slow function → profiler shows why → optimize → re-benchmark.`),
        { id: "prof-code", type: "code", lang: "cpp", runnable: false, source: `// gprof:
g++ -pg -O2 main.cpp -o main
./main
 gprof ./main gmon.out > profile.txt

// perf:
perf record ./app
perf report  # shows hotspots` },
        question("q-prof", "gprof", "gprof shows...", {
          callgraph: "Call graph — time per function, call counts",
          memory: "Memory usage",
          cache: "Cache misses",
        }, "callgraph", "gprof profiles call graph — which functions take time and how often they're called.", { difficulty: 2 }),
        realCase("prof-case", "The function that wasn't the bottleneck", "Profiling showed 'slow' function actually spent 90% time in a callee — optimizing the caller was wasted effort.", "Optimized wrong function — didn't profile call graph first.", "Assumed slow function was the bottleneck without profiling.", "gprof showed actual hotspot was in callee — optimized the right function."),
      ],
    },
    {
      id: "workflow",
      title: "Benchmarking workflow",
      simpler: "Measure → Profile → Optimize → Re-measure. Benchmark in release mode, use proper tools, don't trust naive timing. Optimization without measurement is guessing.",
      blocks: [
        text("wf-1", `**Benchmarking workflow**:\n\n1. **Baseline**: benchmark current performance (Google Benchmark)\n2. **Profile**: find hotspots (gprof/perf)\n3. **Optimize**: fix actual bottlenecks\n4. **Re-benchmark**: verify improvement\n5. **Regression test**: keep benchmark in CI\n\nRules: release mode, proper tools, measure before/after, don't optimize blindly.`),
        { id: "wf-code", type: "code", lang: "cpp", runnable: false, source: `// CI benchmark check:
// Run benchmarks, fail if >10% regression
benchmark --benchmark_min_time=1s
// Compare to baseline, alert on regression` },
        question("q-wf", "release-bench", "Benchmark in release mode because...", {
          match: "Matches production optimization — debug is 10-100x different",
          fast: "Faster to run",
          accurate: "More accurate",
        }, "match", "Debug builds have different optimization — benchmark what you'll ship.", { difficulty: 1 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Google Benchmark for microbenchmarks — statistical rigor",
      "gprof/perf for profiling hotspots",
      "Release mode (-O2/-O3) for realistic measurements",
      "Measure before AND after optimization",
      "Keep benchmarks in CI for regression detection",
      "CPU time not wall time for consistent results",
    ],
    avoid: [
      "Naive chrono timing — unreliable",
      "Debug mode benchmarks — different performance",
      "Optimizing without profiling — wasted effort",
      "Single measurements — need statistics",
      "Trusting wall-clock time — use CPU time",
    ],
  },

  explain: {
    prompt: "Explain C++ benchmarking: why naive timing fails, Google Benchmark methodology, gprof/perf profiling, and the measure-optimize-verify workflow.",
    modelAnswer: "Naive chrono timing fails — compiler optimizes measured code, cache/CPU vary, single measurements unreliable. Google Benchmark provides statistical rigor: iterations, warmup, outlier detection, CPU time. gprof shows call graph (time per function); perf samples CPU for instruction-level analysis. Workflow: baseline benchmark → profile hotspots → optimize → re-benchmark → CI regression. Always benchmark in release mode matching production; measure before and after; don't optimize blindly.",
  },

  reviewQuestions: [
    reviewQuestion("r-nt", "naive-timing", "Naive timing fails because...", { optimize: "Compiler optimizes + cache/CPU vary", slow: "Slow", accurate: "Accurate" }, "optimize", "Uncontrolled variables."),
    reviewQuestion("r-gb", "google-bench", "Google Benchmark provides...", { stats: "Statistical methodology", simple: "Simple", manual: "Manual" }, "stats", "Iterations, warmup, outliers."),
    reviewQuestion("r-gprof", "gprof", "gprof shows...", { callgraph: "Call graph time per function", memory: "Memory", cache: "Cache" }, "callgraph", "Function-level profiling."),
    reviewQuestion("r-perf", "perf", "perf provides...", { sampling: "CPU sampling — cycles, misses", callgraph: "Call graph", memory: "Memory" }, "sampling", "Instruction-level analysis."),
    reviewQuestion("r-rel", "release-bench", "Benchmark release mode because...", { match: "Matches production", fast: "Faster", accurate: "Accurate" }, "match", "Debug ≠ production performance."),
    reviewQuestion("r-wf", "workflow", "Correct workflow...", { measure: "Measure→profile→optimize→re-measure", optimize: "Optimize first", guess: "Guess" }, "measure", "Data-driven optimization."),
  ],

  summary: [
    "Naive timing unreliable — compiler/cache/CPU vary",
    "Google Benchmark = statistical rigor",
    "gprof = call graph; perf = CPU sampling",
    "Benchmark in release mode matching production",
    "Measure→profile→optimize→re-measure",
    "Keep benchmarks in CI for regressions",
  ],

  sources: [
    { label: "Google Benchmark", url: "https://github.com/google/benchmark" },
    { label: "perf wiki", url: "https://perf.wiki.kernel.org/index.php/Main_Page" },
    { label: "GCC: gprof", url: "https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html" },
    { label: "cppreference: chrono", url: "https://en.cppreference.com/w/cpp/chrono" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
