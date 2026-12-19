// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-move-constructor",
  title: "C++ move semantics: constructors, elision, noexcept",
  mystery: "`std::vector<T>` grew from 3 to 10,000 elements in a loop and never copied a single element — yet every push_back 'added' one. How does a vector double its buffer without copying everything? The answer is in how it moves.",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-value-categories", "cpp-rule-of-five"],

  shortAnswer:
    "Move constructor/assignment steal resources from an xvalue instead of copying — O(1) pointer swap vs O(n) copy. Must be noexcept or vector falls back to copying on reallocation. Copy elision (NRVO/guaranteed in C++17) means returning by value often constructs in place — no move at all. Write noexcept move ops and let the compiler elide; the result is both safe and fast.",

  ideas: [
    { id: "move-steal", text: "Move ctor/assign steal the source's resources (pointer swap) and leave source valid-but-unspecified — O(1) not O(n)" },
    { id: "noexcept-move", text: "Move ops should be noexcept — vector uses move_if_noexcept; a throwing move during reallocation forces copies" },
    { id: "copy-elision", text: "NRVO/guaranteed elision (C++17 prvalues) constructs the return directly — no copy or move happens" },
    { id: "vector-move", text: "vector reallocation moves elements if move is noexcept — otherwise copies for strong exception guarantee" },
    { id: "move-assign", text: "Move assignment must handle self-move and free existing resources before stealing" },
  ],

  misconceptions: [
    {
      id: "move-copies",
      belief: "Move semantics still copy the data",
      correction: "Move steals the buffer/pointer — O(1) transfer, no element copies. Only the handle moves.",
    },
    {
      id: "noexcept-optional",
      belief: "noexcept on move is optional polish",
      correction: "Without noexcept, vector copies instead of moves on reallocation — silently loses the performance benefit.",
    },
    {
      id: "elision-always",
      belief: "Copy elision always happens",
      correction: "Guaranteed only for prvalue returns (C++17). Named returns (NRVO) are optional — still need correct move ops as fallback.",
    },
  ],

  sections: [
    {
      id: "move-ctor",
      title: "Move constructor and assignment",
      simpler: "Copying a buffer duplicates every element. Moving it just hands over the pointer — the source keeps a hollowed-out shell. O(1) instead of O(n).",
      blocks: [
        text("mc-1", `**Move constructor** takes \`T&&\` and steals resources:\n\n\`\`\`cpp\nBuffer(Buffer&& o) noexcept : data(o.data), n(o.n) {\n  o.data = nullptr; o.n = 0;  // leave source empty\n}\n\`\`\`cpp\n\n**Move assignment** must: check self-move, free existing resources, steal source's, reset source. Both should be \`noexcept\` — containers rely on it.`),
        { id: "mc-code", type: "code", lang: "cpp", runnable: false, source: `Buffer& operator=(Buffer&& o) noexcept {
  if (this != &o) {          // self-move check
    delete[] data;           // free ours
    data = o.data; n = o.n;  // steal theirs
    o.data = nullptr; o.n = 0;
  }
  return *this;
}` },
        question("q-mc", "move-steal", "A move constructor should...", {
          steal: "Steal resources + leave source valid-but-unspecified + noexcept",
          copy: "Copy all data",
          null: "Just null the source",
        }, "steal", "Pointer swap + reset source — O(1), noexcept so containers can use it.", { difficulty: 2 }),
        realCase("mc-case", "The vector that copied everything", "A Buffer class had copy ops but no move ops. vector reallocation copied every element on growth.", "No move ctor → vector used copies during reallocation — O(n) copies per growth, O(n²) total.", "Missing move semantics — compiler couldn't elide or move, only copy.", "Added noexcept move ctor/assign — vector now moves buffers in O(1) per reallocation."),
      ],
    },
    {
      id: "noexcept",
      title: "noexcept moves and vector",
      simpler: "vector guarantees strong exception safety — if a move throws mid-reallocation, it must restore the old state. So it only moves elements if the move is noexcept; otherwise it copies (copy might throw before mutating).",
      blocks: [
        text("nx-1", `**std::vector** uses \`std::move_if_noexcept\` on reallocation: if the move ctor is \`noexcept\`, it moves; otherwise it copies to preserve the strong guarantee — a throwing move could leave elements in moved-from state.\n\nMark move ops \`noexcept\` when they can't throw (pointer swaps can't) — this unlocks moves in containers. is_trivially_move_constructible types also get fast paths.`),
        { id: "nx-code", type: "code", lang: "cpp", runnable: false, source: `// Without noexcept:
Buffer(Buffer&& o) { /* might throw? */ }
// vector copies on realloc — slow

// With noexcept:
Buffer(Buffer&& o) noexcept { /* steal */ }
// vector moves on realloc — O(1) per element` },
        question("q-nx", "noexcept-move", "Why does vector need noexcept moves?", {
          guarantee: "Strong exception guarantee — throwing move mid-realloc would corrupt state",
          speed: "It's faster",
          style: "Style",
        }, "guarantee", "If move throws during reallocation, elements are already moved-from — can't restore. noexcept lets vector move safely.", { difficulty: 3 }),
      ],
    },
    {
      id: "elision",
      title: "Copy elision and RVO",
      simpler: "Returning a local by value doesn't copy — the compiler constructs it directly in the caller's space (NRVO). For prvalues it's guaranteed since C++17. Often zero copies/moves happen at all.",
      blocks: [
        text("el-1", `**Copy elision**: returning by value can construct the result directly in the caller — no copy/move.\n\n- **NRVO** (named return): \`return local;\` — optional, compiler's choice\n- **Guaranteed elision** (C++17): \`return T{};\` prvalue — mandatory, no move needed\n\nEven without elision, move ops make returns cheap. But elision means your move ctor might never be called — don't rely on side effects in it.`),
        { id: "el-code", type: "code", lang: "cpp", runnable: false, source: `Buffer make() {
  Buffer b;
  return b;         // NRVO — likely constructs in place, no move
}

Buffer b2 = make();   // prvalue → guaranteed elision C++17
Buffer b3 = Buffer(); // also elided` },
        question("q-el", "copy-elision", "Returning a named local by value...", {
          nrvo: "NRVO — likely elides copy/move entirely (optional)",
          copy: "Always copies",
          move: "Always moves",
        }, "nrvo", "Named return value optimization constructs in place when the compiler can prove it.", { difficulty: 2 }),
        realCase("el-case", "The move ctor that never ran", "A Buffer move ctor logged every call for debugging. Tests showed zero calls — developers thought moves were broken.", "NRVO elided all moves — the move ctor was correct but never invoked.", "Copy elision meant returns constructed in place — move ctor bypassed.", "Not a bug — elision is legal and desirable. Logging confirmed via -fno-elide-constructors."),
      ],
    },
    {
      id: "rvo-practice",
      title: "Writing move-aware code",
      simpler: "The pattern: noexcept move ops, rule of zero members, trust elision. Return by value freely — it's cheap. Pass ownership with std::move only at transfer points.",
      blocks: [
        text("prac-1", `Move-aware class checklist:\n\n- Members self-manage (rule of zero) or you write all 5 special members\n- Move ctor/assign: \`noexcept\`, steal + reset source, self-move check\n- Copy ops: deep copy or \`= delete\` if non-copyable\n- Return by value — elision + moves make it cheap\n- \`std::move\` only at ownership transfer points`),
        { id: "prac-code", type: "code", lang: "cpp", runnable: false, source: `class Buffer {
  std::vector<int> data;  // rule of zero member
public:
  // No special members needed — vector handles all
};

Buffer make_buffer() { return Buffer{}; }  // elided
auto b = make_buffer();                     // move or elide — cheap` },
        question("q-prac", "move-assign", "Move assignment must handle...", {
          self: "Self-move check + free existing + steal + reset source",
          copy: "Deep copy",
          nothing: "Nothing special",
        }, "self", "Self-move (a = std::move(a)) must not free-then-steal from itself.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "noexcept on all move ops — unlocks container moves",
      "Return by value — elision + moves make it cheap",
      "std::move only at ownership transfer points",
      "Rule of zero members where possible — let them handle moves",
      "vector/deque rely on noexcept moves for reallocation",
      "Test with -fno-elide-constructors to verify move correctness",
    ],
    avoid: [
      "Move ops without noexcept — vector silently copies",
      "std::move on const objects — binds to const&&, copies",
      "Returning std::move(local) — blocks NRVO",
      "Assuming moved-from is empty — unspecified",
      "Writing move ops that can throw — breaks container guarantees",
    ],
  },

  explain: {
    prompt: "Explain move constructors and assignment: what they do, why noexcept matters for vector, how copy elision/NRVO works, and best practices for move-aware code.",
    modelAnswer: "Move ctor/assign take T&& and steal resources via pointer swap — O(1) vs O(n) copy, leaving source valid-but-unspecified. They must be noexcept: vector uses move_if_noexcept on reallocation to preserve strong exception guarantee — non-noexcept moves force copies. Copy elision (NRVO for named returns, guaranteed for prvalues since C++17) often means zero copies/moves happen. Best practice: noexcept move ops, rule-of-zero members, return by value freely, std::move only at transfer points, never std::move a return value (blocks NRVO).",
  },

  reviewQuestions: [
    reviewQuestion("r-mc", "move-steal", "Move ctor should...", { steal: "Steal + reset source + noexcept", copy: "Copy", null: "Null only" }, "steal", "Pointer swap, O(1), noexcept for containers."),
    reviewQuestion("r-nx", "noexcept-move", "Vector needs noexcept moves because...", { guarantee: "Strong exception guarantee during realloc", speed: "Faster", style: "Style" }, "guarantee", "Throwing move mid-realloc corrupts — copies are the fallback."),
    reviewQuestion("r-el", "copy-elision", "NRVO...", { optional: "Optional elision for named returns", always: "Always happens", never: "Never" }, "optional", "Compiler's choice; prvalue elision is guaranteed C++17."),
    reviewQuestion("r-prac", "move-assign", "Move assignment must...", { self: "Self-move check + free + steal + reset", copy: "Deep copy", none: "Nothing" }, "self", "a = std::move(a) must not corrupt."),
    reviewQuestion("r-const", "noexcept-move", "std::move on const...", { copy: "Binds const&& — copies", move: "Moves", error: "Error" }, "copy", "const prevents resource steal."),
    reviewQuestion("r-rvo", "copy-elision", "Guaranteed elision applies to...", { prvalue: "Prvalue returns (C++17)", named: "Named returns", all: "All returns" }, "prvalue", "return T{} is mandatory elision; NRVO is optional."),
  ],

  summary: [
    "Move steals resources — O(1) pointer swap, source valid-but-unspecified",
    "noexcept moves required for vector reallocation moves",
    "Copy elision/NRVO often means zero copies happen",
    "Return by value is cheap — elision + moves",
    "std::move only at ownership transfer points",
    "Never std::move return values — blocks NRVO",
  ],

  sources: [
    { label: "cppreference: Move constructor", url: "https://en.cppreference.com/w/cpp/language/move_constructor" },
    { label: "cppreference: Copy elision", url: "https://en.cppreference.com/w/cpp/language/copy_elision" },
    { label: "cppreference: std::vector", url: "https://en.cppreference.com/w/cpp/container/vector" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
