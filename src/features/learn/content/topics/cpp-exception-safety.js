// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-exception-safety",
  title: "C++ exception safety",
  mystery: "A function modifies a container — inserts elements one by one. On element 500, allocation throws. The container is now half-modified: some elements added, some not, internal state inconsistent. The exception propagated 'safely' but left the object corrupted. What guarantee was missing?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-rule-of-five"],

  shortAnswer:
    "Exception safety levels: basic (no leaks, valid but unspecified state), strong (transactional — object unchanged on throw), nothrow (never throws). RAII provides basic safety automatically. Strong guarantee via copy-and-swap. noexcept on destructors/move ops prevents terminate. Design functions to provide the strongest guarantee feasible.",

  ideas: [
    { id: "basic-guarantee", text: "Basic: no leaks, objects in valid (unspecified) state — RAII gives this automatically" },
    { id: "strong-guarantee", text: "Strong: object unchanged on exception — copy-and-swap idiom achieves this" },
    { id: "nothrow", text: "nothrow: never throws — destructors, move ops, swap should be noexcept" },
    { id: "copy-swap", text: "Copy-and-swap: copy to temp, swap, let temp destruct — strong guarantee if copy is safe" },
    { id: "raii-safety", text: "RAII gives basic guarantee — resources cleaned on unwind, objects stay valid" },
  ],

  misconceptions: [
    {
      id: "exceptions-rare",
      belief: "Exceptions are rare — don't design for them",
      correction: "Exceptions happen (bad_alloc, I/O) — code must be exception-safe even if you 'never throw'. RAII makes it automatic.",
    },
    {
      id: "try-catch-fixes",
      belief: "try/catch makes code exception-safe",
      correction: "try/catch handles errors but doesn't guarantee state consistency — you need RAII + strong guarantee design.",
    },
    {
      id: "nothrow-everything",
      belief: "Mark everything noexcept to be safe",
      correction: "nothrow on functions that CAN throw = terminate on exception — worse than letting it propagate. Only mark truly non-throwing ops.",
    },
  ],

  sections: [
    {
      id: "guarantees",
      title: "The three exception safety levels",
      simpler: "Basic = 'don't leak, stay valid' (RAII gives this free). Strong = 'all-or-nothing' (object unchanged on throw). Nothrow = 'never throws' (destructors, moves, swap). Aim for the strongest you can achieve.",
      blocks: [
        text("guar-1", `**Exception safety levels**:\n\n- **Basic guarantee**: no leaks, all objects in valid (unspecified) state — RAII provides automatically\n- **Strong guarantee**: object unchanged if exception thrown — transactional semantics\n- **Nothrow guarantee**: function never throws — destructors, move ops, swap\n\nDesign goal: provide strongest guarantee feasible. Strong is ideal but not always possible — document what you provide.`),
        { id: "guar-code", type: "code", lang: "cpp", runnable: false, source: `void append_items(Container& c, const Items& items) {
  // Basic: if throw mid-way, c valid but partially modified
  for (auto& item : items) c.add(item);  // may throw on alloc
}

// Strong: copy first, modify copy, swap on success
void append_items_strong(Container& c, const Items& items) {
  Container tmp = c;          // copy
  for (auto& item : items) tmp.add(item);  // modify copy
  c.swap(tmp);                // atomic swap — strong!
}` },
        question("q-guar", "basic-guarantee", "Basic guarantee means...", {
          valid: "No leaks, valid but unspecified state — RAII provides",
          unchanged: "Object unchanged on throw",
          never: "Never throws",
        }, "valid", "RAII cleans up resources on unwind — objects stay valid but contents may be partially modified.", { difficulty: 2 }),
        realCase("guar-case", "The half-saved document", "A save function wrote to file incrementally — disk full at 80%, file left corrupted with partial content.", "No strong guarantee — partial write left file in inconsistent state.", "Incremental writes without transactional semantics.", "Write to temp file, rename on success — all-or-nothing."),
      ],
    },
    {
      id: "copy-swap",
      title: "Copy-and-swap for strong guarantee",
      simpler: "Copy the object, modify the copy, swap on success — if modification throws, original is untouched. This is THE pattern for strong exception guarantee in assignment operators.",
      blocks: [
        text("cs-1", `**Copy-and-swap idiom**:\n\n\`\`\`cpp\nT& operator=(const T& other) {\n  T tmp(other);   // copy — may throw, original safe\n  swap(tmp);       // noexcept swap — commit\n  return *this;    // tmp destructs old state\n}\n\`\`\`cpp\n\nSteps: copy (may throw → original unchanged), swap (noexcept), destructor cleans old. Self-assignment safe. Requires copy ctor + noexcept swap.`),
        { id: "cs-code", type: "code", lang: "cpp", runnable: false, source: `class Buffer {
  std::vector<int> data;
public:
  Buffer& operator=(const Buffer& o) {
    Buffer tmp(o);        // copy — throws safely
    data.swap(tmp.data);  // noexcept swap
    return *this;
  }
};` },
        question("q-cs", "copy-swap", "Copy-and-swap provides...", {
          strong: "Strong guarantee — original unchanged on throw",
          basic: "Basic guarantee",
          nothrow: "Nothrow",
        }, "strong", "Copy first (throws safely), swap (noexcept commits), destructor cleans — transactional.", { difficulty: 3 }),
        realCase("cs-case", "The assignment that corrupted state", "A custom assignment operator modified members one by one — exception mid-way left object half-updated.", "Sequential member modification — no transactional guarantee.", "Field-by-field assignment without copy-and-swap.", "Copy-and-swap — copy to temp, swap atomically, original preserved on throw."),
      ],
    },
    {
      id: "noexcept-raii",
      title: "noexcept and RAII",
      simpler: "Destructors, move operations, and swap MUST be noexcept — if they throw during stack unwinding, std::terminate. RAII gives basic guarantee automatically: resources clean up on exception, objects stay valid.",
      blocks: [
        text("nr-1", `**noexcept requirements**:\n\n- Destructors — implicitly noexcept; throwing = terminate\n- Move ctor/assign — should be noexcept (enables vector optimizations)\n- swap — should be noexcept\n\n**RAII** gives basic guarantee: resources freed on unwind via destructors. Objects remain valid but contents may be partially modified. For strong guarantee, add copy-and-swap.`),
        { id: "nr-code", type: "code", lang: "cpp", runnable: false, source: `class Buffer {
public:
  ~Buffer() noexcept;  // implicit, but explicit is clear
  Buffer(Buffer&&) noexcept;           // move — must be noexcept
  Buffer& operator=(Buffer&&) noexcept;
  void swap(Buffer& o) noexcept { data.swap(o.data); }
};

// RAII — automatic cleanup:
void process() {
  std::lock_guard lock(m);  // unlocks on ANY exit
  might_throw();            // exception → lock released
}` },
        question("q-nr", "nothrow", "Destructor throwing during unwinding causes...", {
          terminate: "std::terminate — noexcept violation",
          propagate: "Propagates",
          ignore: "Ignored",
        }, "terminate", "Throwing from noexcept context (dtor, unwind) = terminate — program aborts.", { difficulty: 2 }),
        realCase("nr-case", "The destructor that terminated", "A custom destructor called a function that could throw — during stack unwinding from another exception, terminate was called.", "Destructor threw during unwind — noexcept violation.", "Destructor not marked noexcept / could throw.", "Made destructor noexcept — never throws, safe during unwinding."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "RAII for basic guarantee — automatic resource cleanup",
      "Copy-and-swap for strong guarantee in assignment ops",
      "noexcept on destructors, move ops, swap",
      "Strong guarantee for critical operations (transactions)",
      "Document which guarantee each function provides",
      "Commit-or-rollback patterns for multi-step operations",
    ],
    avoid: [
      "Throwing destructors — terminate during unwind",
      "Throwing move ops — breaks vector optimizations",
      "Assuming try/catch = exception safety — need RAII + design",
      "Partial modifications without rollback — inconsistent state",
      "noexcept on functions that can throw — terminate",
    ],
  },

  explain: {
    prompt: "Explain exception safety levels: basic, strong, nothrow — how RAII provides basic, copy-and-swap provides strong, and noexcept requirements.",
    modelAnswer: "Three levels: basic (no leaks, valid unspecified state — RAII provides automatically via destructors), strong (object unchanged on throw — transactional), nothrow (never throws — destructors, move ops, swap). Copy-and-swap achieves strong guarantee: copy to temp (throws safely), swap (noexcept commits), destructor cleans. noexcept on destructors/move/swap is required — throwing during unwinding = terminate. Document which guarantee each function provides; aim for strongest feasible.",
  },

  reviewQuestions: [
    reviewQuestion("r-guar", "basic-guarantee", "Basic guarantee = ...", { valid: "No leaks, valid unspecified state", unchanged: "Unchanged", never: "Never throws" }, "valid", "RAII provides automatically."),
    reviewQuestion("r-cs", "copy-swap", "Copy-and-swap gives...", { strong: "Strong guarantee", basic: "Basic", nothrow: "Nothrow" }, "strong", "Copy→swap→destruct = transactional."),
    reviewQuestion("r-nr", "nothrow", "Throwing destructor during unwind...", { terminate: "std::terminate", propagate: "Propagates", ignore: "Ignored" }, "terminate", "noexcept violation."),
    reviewQuestion("r-raii", "raii-safety", "RAII provides...", { basic: "Basic guarantee automatically", strong: "Strong", nothrow: "Nothrow" }, "basic", "Resources clean on unwind."),
    reviewQuestion("r-move", "nothrow", "Move ops should be noexcept because...", { vector: "Vector optimizations + safety", fast: "Faster", style: "Style" }, "vector", "move_if_noexcept + terminate prevention."),
    reviewQuestion("r-design", "strong-guarantee", "Strong guarantee ideal for...", { critical: "Critical ops — transactions, assignments", all: "Everything", none: "Nothing" }, "critical", "All-or-nothing semantics."),
  ],

  summary: [
    "Basic = no leaks, valid state (RAII free)",
    "Strong = unchanged on throw (copy-and-swap)",
    "Nothrow = never throws (dtor, move, swap)",
    "Throwing dtor/move during unwind = terminate",
    "Document guarantees per function",
    "Aim for strongest feasible guarantee",
  ],

  sources: [
    { label: "C++ Core Guidelines: Exception safety", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Re-errors" },
    { label: "cppreference: Exception specifications", url: "https://en.cppreference.com/w/cpp/language/noexcept" },
    { label: "cppreference: Copy and swap", url: "https://en.cppreference.com/w/cpp/language/noexcept" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
