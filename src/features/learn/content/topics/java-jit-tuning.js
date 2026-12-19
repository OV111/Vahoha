// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-jit-tuning",
  title: "JIT compilation, inlining and measurement",
  mystery: "A benchmark says the new implementation is twice as fast. In production it is slightly slower. The loop ran for two seconds in one JVM with no warmup. What did the benchmark measure?",
  minutes: 35,
  lang: "java",
  requires: ["java-jvm-basics", "java-production-ops"],

  shortAnswer:
    "HotSpot interprets code first, then compiles hot methods with C1 and finally C2 through tiered compilation. Compilers inline small hot methods, use profile data for speculative optimisations, and can deoptimise if an assumption breaks. Escape analysis may remove allocations and locks for objects that never escape. Real performance work starts with JFR and JMH, not hand-written nanoTime loops.",

  ideas: [
    { id: "tiers", text: "Tiered compilation moves methods from the interpreter through C1 levels with profiling to C2, which spends more time producing faster code" },
    { id: "hot", text: "Invocation and loop backedge counters trigger compilation; on-stack replacement can compile a running loop" },
    { id: "inlining", text: "Inlining replaces a call with the callee's body, enabling further optimisation; large or polymorphic methods resist inlining" },
    { id: "escape", text: "Escape analysis can scalar-replace objects that never leave a method and remove synchronization on them" },
    { id: "deopt", text: "Speculative optimisations rely on profiles and can deoptimise back to lower tiers when an assumption fails" },
    { id: "measure", text: "JMH controls warmup, forks and black holes; JFR shows where the JVM actually spent time in production" },
  ],

  misconceptions: [
    {
      id: "java-slow",
      belief: "Java is slow because it is interpreted",
      correction: "Hot code is compiled to native machine code by the JIT. Interpretation mainly affects startup and cold code.",
    },
    {
      id: "nano-bench",
      belief: "A loop with System.nanoTime around a method is a reliable microbenchmark",
      correction: "It ignores warmup, dead-code elimination, GC and CPU frequency effects. Use JMH.",
    },
    {
      id: "inline-attribute",
      belief: "Marking every method final guarantees inlining",
      correction: "Size, hotness, bytecode limits and inlining budgets matter. Check PrintInlining instead of guessing.",
    },
  ],

  sections: [
    {
      id: "tiers",
      title: "Tiered compilation",
      simpler: "The JVM starts by interpreting code, then makes a quick compiled version, and finally spends more effort on the methods that matter most.",
      blocks: [
        text(
          "tiers-text",
          "HotSpot starts in the interpreter, which is quick to start but slower per call. As methods get hot, C1 compiles them with little optimisation and collects profiling data. C2 later uses that profile to produce highly optimised native code. Levels 0 to 4 describe this ladder; tiered compilation is enabled by default.\\n\\nThis is why a short-lived command-line program may never reach C2, while a long-running server spends most of its time in compiled code. Warmup is the period while this transition happens.\\n\\n`-XX:TieredStopAtLevel=1` limits compilation to C1, which can start faster but yields lower peak throughput. It is a trade-off for short-lived processes, not a general speed trick.",
        ),
        compare(
          "tiers-compare",
          `Start: interpreter -> fast startup, slow steady state`,
          `Hot: C1 profile -> C2 optimised native code\n// -XX:+PrintCompilation shows the transitions`,
          "The JVM invests compilation time only in code that earns it.",
        ),
        question(
          "q-tiers",
          "tiers",
          "Which compiler produces the most optimised code in tiered compilation?",
          {
            c2: "C2",
            c1: ["C1", "java-slow"],
            interpreter: "The interpreter",
          },
          "c2",
          "C2 uses profile data gathered in earlier tiers.",
        ),
      ],
    },
    {
      id: "hot",
      title: "What makes a method hot",
      simpler: "The JVM counts calls and loop iterations. When the count crosses a threshold, it decides the code is worth compiling.",
      blocks: [
        text(
          "hot-text",
          "Invocation counters and loop backedge counters drive compilation decisions. A method called many times or a loop that runs many iterations becomes a candidate. On-stack replacement, or OSR, compiles a loop while it is running so a long loop does not wait for the method to return.\\n\\nCounters decay over time, so a method that was hot once does not stay compiled forever. The JVM also recompiles with different optimisation paths when profiles change.\\n\\n`-XX:+PrintCompilation` prints compilation events with timestamps and levels. A program that finishes before its hot methods reach C2 is measuring cold performance, which matters for CLIs but not for long-running services.",
        ),
        question(
          "q-hot",
          "hot",
          "Which counter makes a long loop compile while it is still running?",
          {
            osr: "The loop backedge counter with OSR",
            static: ["The number of static fields", "java-slow"],
            heap: "The heap occupancy",
          },
          "osr",
          "On-stack replacement swaps in compiled code for the active loop.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "inlining",
      title: "Inlining",
      simpler: "If a method is small and called often, the compiler pastes its body into the caller. That removes a call and opens up more optimisations.",
      blocks: [
        text(
          "inlining-text",
          "Inlining removes call overhead and lets the compiler reason across method boundaries: a constant argument may fold branches, and a field may become a local. Small, hot, monomorphic methods are the best candidates.\\n\\nLarge bytecode methods, cold methods and virtual calls with several receivers resist inlining. The JIT uses profiles to inline the common receiver and inserts a guard for rare ones. That is a speculative optimisation and can be undone.\\n\\nInspect decisions with `-XX:+UnlockDiagnosticVMOptions -XX:+PrintInlining`. Application code does not normally need manual hints; class hierarchy and method size matter more than keywords.",
        ),
        question(
          "q-inlining",
          "inlining",
          "Which method is most likely to be inlined?",
          {
            small: "A small, frequently called method",
            huge: ["A 500-line cold method", "inline-attribute"],
            abstract: "An abstract method with many implementations",
          },
          "small",
          "Hot size and call frequency guide the inlining budget.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "escape",
      title: "Escape analysis",
      simpler: "If an object never leaves a method, the compiler can treat its fields as plain values instead of allocating an object for it.",
      blocks: [
        text(
          "escape-text",
          "Escape analysis tracks whether an object is used only within the current method or thread. A non-escaping object can be scalar-replaced: its fields are kept in registers or stack slots instead of being allocated on the heap. Synchronization on an object that cannot escape may be eliminated.\\n\\nThis reduces allocation and GC pressure, but it is not guaranteed. Objects stored in fields, passed to unknown methods or returned are considered escaping. A large method that defeats analysis can prevent the optimisation.\\n\\nWrite straightforward code and let the compiler try. Restructuring code to help escape analysis is only worthwhile after a profile shows allocation in that path.",
        ),
        question(
          "q-escape",
          "escape",
          "What can happen to an object that never escapes its method?",
          {
            scalar: "Its fields may be scalar-replaced instead of allocated",
            heap: ["It is always allocated on the heap", "java-slow"],
            moved: "It is moved to metaspace",
          },
          "scalar",
          "This is not guaranteed and depends on analysis.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "deopt",
      title: "Speculation and deoptimisation",
      simpler: "The compiler makes a bet based on past behaviour. If the program later does something different, it throws away that compiled code and falls back safely.",
      blocks: [
        text(
          "deopt-text",
          "C2 optimises using profiles: it may inline the one implementation seen so far or assume a branch is never taken. Guards check those assumptions at runtime. When a guard fails, the JVM deoptimises to an unoptimised version and reprofiles, then may recompile with a better model.\\n\\nThis is why the first request that uses a new implementation can be slower, and why benchmarks must warm up all the paths they intend to measure. Deoptimisation is correctness machinery, not a failure.\\n\\nJFR events such as compilation and deoptimization show when it happens. Frequent deoptimisation of one method suggests a profile that keeps changing or a benchmark that exercises too many shapes.",
        ),
        question(
          "q-deopt",
          "deopt",
          "Why does a JVM deoptimise compiled code?",
          {
            assumption: "A speculative assumption from profiling failed",
            error: ["The bytecode had a syntax error", "java-slow"],
            gc: "A garbage collection moved a class",
          },
          "assumption",
          "Execution falls back to a safe lower tier and can recompile.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "measure",
      title: "Measuring properly",
      simpler: "Use a harness that warms up the code, prevents results from being discarded, and repeats the run. Then check that production behaves the same way.",
      blocks: [
        text(
          "measure-text",
          "JMH is the standard microbenchmark harness for the JVM. It controls warmup iterations, measurement iterations, forks and JVM state. `Blackhole.consume` or returns prevent the JIT from eliminating the result. Benchmarking a method without that can measure an empty loop.\\n\\nAlways benchmark the same JVM flags as production, report throughput or latency with error bars, and avoid comparing a cold run to a warm one. Allocation benchmarks need GC settings and enough heap to avoid noise.\\n\\nFor production behaviour, use JFR: compilation events show which methods reached C2, execution samples show where time went, and allocation events show pressure. A JMH win that never appears in a JFR recording may be a benchmark artefact.",
        ),
        realCase(
          "measure-case",
          "The benchmark that measured nothing",
          "A team timed a helper method in a two-second loop with nanoTime and discarded the result.",
          "The new version looked twice as fast, but production latency did not improve.",
          "The JIT eliminated the unused result and optimised the loop, not the helper.",
          "Rewrite it as a JMH benchmark with a Blackhole and a warmup phase, then verify with JFR.",
        ),
        question(
          "q-measure",
          "measure",
          "Why does JMH use Blackhole or return values?",
          {
            eliminate: "To stop the JIT removing unused results",
            speed: ["To make the loop faster", "nano-bench"],
            output: "To print every result",
          },
          "eliminate",
          "Dead-code elimination would otherwise invalidate the benchmark.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "JFR for production evidence before optimising",
      "JMH for repeatable microbenchmarks with warmup",
      "PrintCompilation or PrintInlining when investigating a specific method",
      "allocation fixes before micro-level rewrites",
    ],
    avoid: [
      "nanoTime loops as benchmarks",
      "assuming final guarantees inlining",
      "tuning compiler flags without a measured problem",
      "comparing cold startup with warm steady-state throughput",
    ],
  },

  explain: {
    prompt: "Explain tiered compilation, hot methods, inlining, escape analysis, deoptimisation and how to measure performance properly.",
    modelAnswer:
      "HotSpot interprets code first, then C1 compiles hot methods and gathers profiles, and C2 later uses them for optimised native code. Invocation and backedge counters trigger compilation, and on-stack replacement handles running loops. Inlining pastes small hot callees into callers, enabling further optimisations, while large or polymorphic methods are harder to inline. Escape analysis can scalar-replace objects that never leave a method and remove lock operations. Speculative optimisations are guarded and deoptimise safely when a profile breaks. Because of warmup and dead-code elimination, hand-written nanoTime loops are unreliable; JMH controls warmup, forks and black holes. In production, use JFR compilation and sampling events to confirm where the time goes before changing code or flags.",
  },

  reviewQuestions: [
    reviewQuestion("r-tier", "tiers", "Which tier produces the most optimised native code?", { c2: "C2", c1: ["C1", "java-slow"], zero: "Interpreter" }, "c2", "C2 uses profiles collected earlier."),
    reviewQuestion("r-inline", "inlining", "Which method is a good inlining candidate?", { small: "Small and hot", huge: ["Large and cold", "inline-attribute"], native: "Native method" }, "small", "Size and hotness drive the budget."),
    reviewQuestion("r-escape", "escape", "What may happen to a non-escaping object?", { scalar: "Scalar replacement", heap: ["Guaranteed heap allocation", "java-slow"], meta: "Move to metaspace" }, "scalar", "It is an optimisation, not a promise."),
    reviewQuestion("r-jmh", "measure", "What prevents JMH benchmarks from being optimised away?", { blackhole: "Blackhole or returning the result", nano: ["System.nanoTime", "nano-bench"], print: "Printing in the loop" }, "blackhole", "Dead-code elimination would otherwise remove the work."),
  ],

  summary: [
    "Tiered compilation moves hot code from interpreter to C1 to C2",
    "Invocation and loop counters trigger compilation and OSR",
    "Inlining helps small hot methods and resists large or polymorphic ones",
    "Escape analysis can remove allocations and locks for local objects",
    "Speculative optimisations deoptimise when profiles change",
    "Use JMH and JFR instead of hand-written timing loops",
  ],

  sources: [
    { label: "Oracle: HotSpot Virtual Machine Performance Enhancements", url: "https://docs.oracle.com/en/java/javase/21/vm/performance.html" },
    { label: "OpenJDK: HotSpot Glossary", url: "https://openjdk.org/groups/hotspot/docs/HotSpotGlossary.html" },
    { label: "JMH", url: "https://github.com/openjdk/jmh" },
    { label: "Oracle: Java Flight Recorder", url: "https://docs.oracle.com/en/java/javase/21/jfcl/JFR.html" },
  ],
};
