// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-cache-layout",
  title: "C++ cache layout and performance",
  mystery: "Two arrays of the same structs — one iterated in order (fast), one 'shuffled' via index indirection (10x slower). Same data, same operations, same algorithm. The only difference: memory access pattern. Your CPU is fast; your memory is slow. Cache is the bridge.",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-containers"],

  shortAnswer:
    "CPUs are fast but memory is slow — caches (L1/L2/L3) bridge the gap by keeping recently-used data close. Cache lines are 64 bytes; accessing one byte loads the whole line. Spatial locality (sequential access) and temporal locality (reuse) determine performance. False sharing (two threads writing adjacent data in same cache line) kills parallel performance. AoS vs SoA layout affects vectorization.",

  ideas: [
    { id: "cache-lines", text: "Cache lines are 64 bytes — accessing one byte loads the whole line; sequential access is free" },
    { id: "locality", text: "Spatial locality (nearby data) + temporal locality (recently used) = fast; random access = cache misses" },
    { id: "false-sharing", text: "False sharing: two threads write adjacent data in same cache line — cache ping-pongs, kills performance" },
    { id: "aos-soa", text: "AoS (array of structs) good for whole-object access; SoA (struct of arrays) good for field-wise/vectorized ops" },
    { id: "padding", text: "Struct padding aligns members — can waste space; reorder members to minimize padding" },
  ],

  misconceptions: [
    {
      id: "algorithm-only",
      belief: "Algorithm complexity determines performance",
      correction: "Cache misses can dominate — O(n) with bad locality can be slower than O(n log n) with good locality.",
    },
    {
      id: "false-sharing-myth",
      belief: "False sharing is a theoretical concern",
      correction: "False sharing causes real 10-100x slowdowns in multithreaded code — pad shared structures to cache line boundaries.",
    },
    {
      id: "padding-waste",
      belief: "Struct padding is always wasteful",
      correction: "Padding enables alignment — sometimes necessary. Reorder members to minimize padding without breaking alignment requirements.",
    },
  ],

  sections: [
    {
      id: "cache-basics",
      title: "Cache lines and locality",
      simpler: "Your CPU is a sprinter, memory is a marathon runner — caches are the relay team in between. Cache lines are 64-byte chunks; touching one byte loads the whole line. Sequential access gets free neighbors; random access misses constantly.",
      blocks: [
        text("cb-1", `**Cache hierarchy**: L1 (~4 cycles) → L2 (~12) → L3 (~40) → RAM (~200+). Smaller = faster.\n\n**Cache line** = 64 bytes — minimum transfer unit. Accessing byte 0 loads bytes 0-63.\n\n**Locality**:\n- **Spatial**: nearby data likely needed soon — sequential access wins\n- **Temporal**: recently used data likely reused — keep hot data in cache\n\nRandom access patterns = cache misses = slow.`),
        { id: "cb-code", type: "code", lang: "cpp", runnable: false, source: `struct Point { float x, y, z; };  // 12 bytes
std::vector<Point> points(1000000);

// Sequential — fast (spatial locality):
for (auto& p : points) p.x += 1;

// Strided/random — slow (cache misses):
for (int i = 0; i < points.size(); i += 100)
  points[i].x += 1;  // touches every ~1200 bytes` },
        question("q-cb", "cache-lines", "Cache line size is typically...", {
          64: "64 bytes — minimum transfer unit",
          4: "4 bytes",
          1024: "1KB",
        }, "64", "64-byte lines — accessing one byte loads all 64. Sequential access amortizes this.", { difficulty: 1 }),
        realCase("cb-case", "The loop that was 10x slower", "Two loops did identical work — one sequential, one via index indirection. Same algorithm, 10x difference.", "Random memory access pattern — every access likely cache miss.", "Index indirection broke spatial locality — scattered memory access.", "Reordered for sequential access — cache-friendly iteration pattern."),
      ],
    },
    {
      id: "false-sharing",
      title: "False sharing",
      simpler: "Two threads write to different variables that happen to share a cache line — the cache can't keep both, so it ping-pongs between cores. Like two people editing the same page of a shared document.",
      blocks: [
        text("fs-1", `**False sharing**: two threads write to DIFFERENT variables in the SAME cache line — cache coherence protocol invalidates the line on each write, ping-ponging between cores.\n\n\`\`\`cpp\nstruct alignas(64) Padded { int x; };  // pad to cache line\n// Without padding: x and y share line → false sharing\n// With padding: separate lines → no sharing\n\`\`\`cpp\n\nFix: alignas(64) or pad structures to cache line size.`),
        { id: "fs-code", type: "code", lang: "cpp", runnable: false, source: `// BAD — false sharing:
struct Counters { int a, b; };  // same cache line
Counters c;
// Thread 1: c.a++  Thread 2: c.b++ — ping-pong!

// GOOD — separate lines:
struct alignas(64) CounterA { int a; char pad[60]; };
struct alignas(64) CounterB { int b; char pad[60]; };` },
        question("q-fs", "false-sharing", "False sharing occurs when...", {
          same: "Two threads write adjacent data in same cache line",
          race: "Data race",
          atomic: "Atomic ops",
        }, "same", "Different variables, same cache line — coherence ping-pong kills performance.", { difficulty: 3 }),
        realCase("fs-case", "The parallel code that was slower than serial", "A parallel sum split work across threads — each thread had its own counter but they shared cache lines. Parallel was SLOWER than single-threaded.", "False sharing — thread counters in same cache lines ping-ponged.", "Adjacent counters without padding — same cache line.", "alignas(64) padding — each counter on own cache line."),
      ],
    },
    {
      id: "aos-soa",
      title: "AoS vs SoA layout",
      simpler: "Array of Structs (AoS) groups all fields together — good for accessing whole objects. Struct of Arrays (SoA) groups each field across objects — good for processing one field at a time (vectorization). Choose by access pattern.",
      blocks: [
        text("as-1", `**AoS vs SoA**:\n\n- **AoS**: \`struct P {x,y,z}; vector<P>\` — all fields together per object\n  - Good: access whole object, cache-friendly for object iteration\n- **SoA**: \`struct Ps {vector xs, ys, zs;}\` — each field separate array\n  - Good: process one field across all objects — SIMD/vectorization friendly\n\nGame engines, physics sims use SoA for field-wise operations.`),
        { id: "as-code", type: "code", lang: "cpp", runnable: false, source: `// AoS — whole object access:
struct Particle { float x,y,z,vx,vy,vz; };
std::vector<Particle> particles;
for (auto& p : particles) { p.x += p.vx; p.y += p.vy; }  // all fields

// SoA — field-wise:
struct Particles {
  std::vector<float> x, y, z, vx, vy, vz;
};
for (size_t i = 0; i < n; ++i) { p.x[i] += p.vx[i]; }  // one field` },
        question("q-as", "aos-soa", "SoA is better when...", {
          field: "Processing one field across all objects — SIMD friendly",
          object: "Accessing whole objects",
          simple: "Simple code",
        }, "field", "SoA groups same fields together — vectorizable field-wise operations.", { difficulty: 3 }),
        realCase("as-case", "The physics sim that couldn't vectorize", "A particle system used AoS — updating velocities required loading whole structs, preventing SIMD.", "AoS layout — fields interleaved, can't vectorize field-wise ops.", "Struct-of-arrays would group fields for SIMD.", "Switched to SoA — separate arrays per field, auto-vectorization engaged."),
      ],
    },
    {
      id: "padding",
      title: "Struct padding and alignment",
      simpler: "Compilers pad structs so members align to their natural boundaries — int needs 4-byte alignment, double needs 8. Reordering members can eliminate padding; alignas controls alignment explicitly.",
      blocks: [
        text("pad-1", `**Struct padding**: members aligned to natural boundaries —\n\n\`\`\`cpp\nstruct Bad { char c; double d; char e; };  // padding after c and e\nstruct Good { double d; char c; char e; };   // minimal padding\n\`\`\`cpp\n\nReorder members largest-first to minimize padding. \`alignas(N)\` forces alignment. \`sizeof\` reveals padding.`),
        { id: "pad-code", type: "code", lang: "cpp", runnable: false, source: `struct Bad { char c; int i; char d; };   // sizeof = 12 (padding)
struct Good { int i; char c; char d; char pad[2]; };  // sizeof = 8? check
// Reorder: largest alignment first minimizes padding

static_assert(sizeof(Bad) == 12);  // verify` },
        question("q-pad", "padding", "Struct padding exists because...", {
          align: "Members need natural alignment for efficient access",
          waste: "Compiler waste",
          cache: "Cache lines",
        }, "align", "Alignment enables efficient memory access — padding fills gaps to maintain it.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Sequential access patterns — spatial locality",
      "alignas(64) padding for multithreaded counters — avoid false sharing",
      "SoA layout for field-wise/vectorized operations",
      "Reorder struct members to minimize padding",
      "Profile with perf to find cache misses",
      "Contiguous containers (vector) over linked (list) for cache",
    ],
    avoid: [
      "Random access patterns in hot loops — cache misses",
      "Adjacent thread counters without padding — false sharing",
      "AoS when SoA would enable vectorization",
      "Assuming algorithm complexity = performance — cache matters",
      "Ignoring struct padding in memory-critical code",
    ],
  },

  explain: {
    prompt: "Explain cache layout: cache lines, locality, false sharing, AoS vs SoA, and struct padding — how memory layout affects performance.",
    modelAnswer: "Cache lines are 64 bytes — minimum transfer unit. Spatial locality (nearby data) and temporal locality (recent use) determine speed; random access = misses. False sharing: threads writing adjacent variables in same cache line ping-pong — fix with alignas(64) padding. AoS groups all fields per object (good for whole-object access); SoA groups fields across objects (good for field-wise/SIMD ops). Struct padding aligns members — reorder largest-first to minimize. Algorithm complexity isn't everything — cache-friendly O(n) beats cache-hostile O(n log n).",
  },

  reviewQuestions: [
    reviewQuestion("r-cl", "cache-lines", "Cache line = ...", { 64: "64 bytes — min transfer", 4: "4 bytes", 1024: "1KB" }, "64", "Whole line loaded per access."),
    reviewQuestion("r-loc", "locality", "Spatial locality means...", { nearby: "Nearby data likely needed — sequential wins", recent: "Recent data", random: "Random" }, "nearby", "Sequential access amortizes line loads."),
    reviewQuestion("r-fs", "false-sharing", "False sharing = ...", { same: "Adjacent vars same cache line — ping-pong", race: "Race", atomic: "Atomic" }, "same", "Different vars, same line."),
    reviewQuestion("r-aos", "aos-soa", "SoA better for...", { field: "Field-wise ops — SIMD", object: "Whole objects", simple: "Simple" }, "field", "Groups same fields together."),
    reviewQuestion("r-pad", "padding", "Padding exists for...", { align: "Natural member alignment", waste: "Waste", cache: "Cache" }, "align", "Efficient aligned access."),
    reviewQuestion("r-perf", "cache-lines", "Cache-friendly O(n) vs cache-hostile O(nlogn)...", { on: "Cache-friendly wins — misses dominate", logn: "nlogn wins", same: "Same" }, "on", "Memory access pattern matters."),
  ],

  summary: [
    "Cache lines = 64 bytes — sequential access is free",
    "Locality (spatial + temporal) determines speed",
    "False sharing = adjacent vars same line — pad with alignas(64)",
    "AoS for objects; SoA for field-wise/SIMD",
    "Struct padding aligns members — reorder to minimize",
    "Cache-friendly beats algorithmically 'better'",
  ],

  sources: [
    { label: "cppreference: alignas", url: "https://en.cppreference.com/w/cpp/language/alignas" },
    { label: "cppreference: std::hardware_destructive_interference_size", url: "https://en.cppreference.com/w/cpp/thread/hardware_destructive_interference_size" },
    { label: "Agner Fog's optimization manuals", url: "https://www.agner.org/optimize/" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
