// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-allocation",
  title: "C++ memory allocation: pmr and avoiding hidden allocs",
  mystery: "A function creates 10,000 small objects — each individually new'd. Profiling shows 40% of time in malloc. Same objects, same logic — the only difference is HOW memory is allocated. One allocator call vs ten thousand. What if you could allocate from a pool?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-cache-layout"],

  shortAnswer:
    "Every new/delete calls malloc — expensive for small frequent allocations. std::pmr (C++17) provides polymorphic allocators: monotonic_buffer_resource allocates from a big block (arena), freeing all at once. Avoid hidden allocations: reserve containers, use stack/SMALL buffer optimization, reuse objects. Profile allocation hotspots with heaptrack or similar.",

  ideas: [
    { id: "pmr", text: "std::pmr::memory_resource + polymorphic_allocator — pluggable allocation strategies" },
    { id: "monotonic", text: "monotonic_buffer_resource = arena — allocate from big block, free all at once (fast, no per-object free)" },
    { id: "hidden-allocs", text: "Hidden allocations: vector growth, string ops, map nodes — reserve/avoid to reduce malloc calls" },
    { id: "sbo", text: "Small buffer optimization — std::string/vector store small data inline, no heap for small sizes" },
    { id: "profile", text: "Profile allocations with heaptrack/massif — find hotspots before optimizing" },
  ],

  misconceptions: [
    {
      id: "new-fast",
      belief: "new/delete is fast enough — don't worry about allocation",
      correction: "malloc is ~100ns+ per call — 10k small allocations = milliseconds. For hot paths, allocation strategy matters.",
    },
    {
      id: "pmr-complex",
      belief: "pmr is too complex for normal use",
      correction: "monotonic_buffer_resource is simple — create arena, use pmr::vector, done. Big win for batch allocations.",
    },
    {
      id: "arena-always",
      belief: "Arenas are always better than malloc",
      correction: "Arenas are great for batch/simultaneous-lifetime objects but waste memory for long-lived individual objects — use per case.",
    },
  ],

  sections: [
    {
      id: "pmr",
      title: "std::pmr and memory resources",
      simpler: "pmr lets you plug different allocation strategies — like choosing between 'pay per item' (malloc) and 'buy a warehouse' (arena). monotonic_buffer_resource allocates from a big block, frees all at once — perfect for batch work.",
      blocks: [
        text("pmr-1", `**std::pmr** (C++17) — polymorphic allocators:\n\n- \`std::pmr::memory_resource\` — abstract allocator interface\n- \`monotonic_buffer_resource\` — arena: allocate from block, no individual free\n- \`pmr::vector<T>\`, \`pmr::string\` — containers using pmr allocators\n\n\`\`\`cpp\nstd::array<char, 1MB> buf;\nstd::pmr::monotonic_buffer_resource pool(buf.data(), buf.size());\nstd::pmr::vector<Obj> v(&pool);  // allocates from arena\n\`\`\`cpp`),
        { id: "pmr-code", type: "code", lang: "cpp", runnable: false, source: `// Arena allocation:
std::pmr::monotonic_buffer_resource arena;
std::pmr::vector<int> data(&arena);
// All allocations from arena — freed when arena destroyed
// No per-object free — bump pointer allocation` },
        question("q-pmr", "pmr", "monotonic_buffer_resource is...", {
          arena: "Arena allocator — bump allocation, bulk free",
          malloc: "Malloc wrapper",
          stack: "Stack allocator",
        }, "arena", "Allocates from a block by bumping pointer — O(1) alloc, bulk dealloc.", { difficulty: 2 }),
        realCase("pmr-case", "The game level that stuttered", "Loading a level allocated thousands of small objects individually — frame drops during loading. Same objects needed simultaneously.", "Per-object malloc overhead — thousands of allocation calls.", "Individual new/delete for objects with same lifetime.", "Arena allocator — one big block, bump allocation, bulk free on level unload."),
      ],
    },
    {
      id: "hidden",
      title: "Avoiding hidden allocations",
      simpler: "Containers allocate behind your back — vector growth doubles, string ops allocate, map nodes allocate per element. Reserve when size known, use SBO-friendly types, reuse buffers. Small habits = big wins.",
      blocks: [
        text("hid-1", `**Hidden allocations** to avoid:\n\n- \`vector\` growth — doubles each realloc; \`reserve(n)\` upfront\n- \`string\` ops — concatenation allocates; use string_view or reserve\n- \`map\`/\`set\` — node per element; consider sorted vector for small N\n- \`push_back\` on full vector — realloc + copy/move all\n\n**reserve()** when size known — one allocation instead of log(n) reallocs.`),
        { id: "hid-code", type: "code", lang: "cpp", runnable: false, source: `std::vector<int> v;
v.reserve(10000);  // one alloc — no reallocs
for (int i = 0; i < 10000; ++i) v.push_back(i);

// vs without reserve: ~14 reallocs, each copying all elements` },
        question("q-hid", "hidden-allocs", "vector without reserve causes...", {
          reallocs: "Multiple reallocations — each copies all elements",
          slow: "Slow iteration",
          memory: "Memory leak",
        }, "reallocs", "Geometric growth means ~log(n) reallocs — each O(n) copy. reserve avoids entirely.", { difficulty: 1 }),
        realCase("hid-case", "The vector that reallocated 14 times", "A function built a vector in a loop — profiling showed 30% of time in memcpy during reallocations.", "No reserve — vector grew geometrically, copying all elements each time.", "Unknown final size → multiple reallocs.", "Added reserve(estimated_size) — single allocation, no copies."),
      ],
    },
    {
      id: "profile",
      title: "Profiling allocations",
      simpler: "Don't guess — profile. heaptrack, valgrind's massif, or compiler instrumentation shows exactly where allocations happen. Optimize the hotspots, not everywhere.",
      blocks: [
        text("prof-1", `**Allocation profiling tools**:\n\n- **heaptrack** — heap allocation profiler, shows allocation sites\n- **valgrind --tool=massif** — heap profiling over time\n- **AddressSanitizer** — detects leaks and bad allocs\n- Compiler flags: \`-finstrument-functions\` for custom tracking\n\nProfile first — allocation hotspots are usually few. Optimize those with arenas, pools, or SBO.`),
        { id: "prof-code", type: "code", lang: "cpp", runnable: false, source: `// heaptrack example:
heaptrack ./app
// Shows: allocation sites, sizes, lifetimes
// Find: "function X allocates 1M times, 100 bytes each"

// Then optimize THAT function — not everything` },
        question("q-prof", "profile", "Before optimizing allocations...", {
          profile: "Profile first — find actual hotspots",
          guess: "Guess and optimize everywhere",
          arena: "Use arena everywhere",
        }, "profile", "Most allocations come from few sites — profile to find them, then optimize surgically.", { difficulty: 1 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::pmr::monotonic_buffer_resource for batch allocations",
      "reserve() on vectors/strings when size known",
      "Arenas for objects with same lifetime",
      "Profile with heaptrack/massif before optimizing",
      "Small buffer optimization awareness (std::string)",
      "Object pools for frequently created/destroyed objects",
    ],
    avoid: [
      "Per-object new/delete in hot loops — batch or pool",
      "Assuming malloc is fast — profile first",
      "Arenas for long-lived individual objects — memory waste",
      "Ignoring hidden allocations in containers",
      "Optimizing allocation without profiling",
    ],
  },

  explain: {
    prompt: "Explain C++ allocation strategies: std::pmr memory resources, monotonic_buffer_resource arenas, avoiding hidden allocations, and profiling.",
    modelAnswer: "std::pmr (C++17) provides polymorphic allocators — monotonic_buffer_resource is an arena allocating from a block with bulk free (bump pointer, O(1) alloc). Use pmr::vector/string with arena for batch allocations. Hidden allocations: vector growth (reserve avoids reallocs), string ops, map nodes. Profile with heaptrack/massif to find hotspots — most allocations come from few sites. Arenas great for same-lifetime objects; wasteful for long-lived individuals. Object pools for frequent create/destroy cycles.",
  },

  reviewQuestions: [
    reviewQuestion("r-pmr", "pmr", "monotonic_buffer_resource is...", { arena: "Arena — bump alloc, bulk free", malloc: "Malloc", stack: "Stack" }, "arena", "Block allocation strategy."),
    reviewQuestion("r-hid", "hidden-allocs", "vector without reserve...", { reallocs: "Multiple reallocs copying elements", slow: "Slow", leak: "Leak" }, "reallocs", "Geometric growth copies."),
    reviewQuestion("r-prof", "profile", "Before optimizing...", { profile: "Profile hotspots", guess: "Guess", arena: "Arena everywhere" }, "profile", "Find actual hotspots first."),
    reviewQuestion("r-arena", "monotonic", "Arena best for...", { batch: "Batch same-lifetime objects", individual: "Individual long-lived", all: "Everything" }, "batch", "Bulk alloc/free wins."),
    reviewQuestion("r-sbo", "sbo", "Small buffer optimization...", { inline: "Small data stored inline — no heap", heap: "Always heap", slow: "Slow" }, "inline", "std::string/vector small-size optimization."),
    reviewQuestion("r-pool", "hidden-allocs", "Object pool for...", { frequent: "Frequent create/destroy cycles", rare: "Rare", never: "Never" }, "frequent", "Reuse objects — avoid alloc churn."),
  ],

  summary: [
    "pmr = pluggable allocation strategies",
    "monotonic_buffer_resource = arena, bulk free",
    "reserve() avoids vector/string reallocs",
    "Profile with heaptrack/massif first",
    "Arenas for same-lifetime batches",
    "Object pools for frequent create/destroy",
  ],

  sources: [
    { label: "cppreference: pmr", url: "https://en.cppreference.com/w/cpp/memory_resource" },
    { label: "cppreference: monotonic_buffer_resource", url: "https://en.cppreference.com/w/cpp/memory_resource/monotonic_buffer_resource" },
    { label: "cppreference: Polymorphic allocator", url: "https://en.cppreference.com/w/cpp/memory/polymorphic_allocator" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
