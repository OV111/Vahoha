// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-rule-of-five",
  title: "C++ rule of zero, three and five",
  mystery: "A class looks perfectly normal — a constructor, some members, nothing fancy. Yet copying it leaks memory, and moving it leaves the source holding a dangling pointer. The compiler 'helpfully' generated all the copy/move code for you. What did it actually generate?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-inheritance"],

  shortAnswer:
    "The special member functions — destructor, copy ctor/assignment, move ctor/assignment — are auto-generated if you don't declare them, and the generated versions do the WRONG thing for owning raw pointers (shallow copy → double-free). Rule of zero: let members handle everything (use smart pointers/containers). Rule of three/five: if you declare any of dtor/copy/move, declare all you need and make them correct. Rule of zero is preferred.",

  ideas: [
    { id: "special-members", text: "Destructor, copy ctor/assign, move ctor/assign are auto-generated — for raw-pointer members they do shallow copies → double-free" },
    { id: "rule-zero", text: "Rule of zero: use members that manage themselves (vector, string, smart pointers) — no special members needed" },
    { id: "rule-three", text: "Rule of three: if you declare destructor or copy ops, declare ALL copy ops correctly — compiler won't generate the missing ones" },
    { id: "rule-five", text: "Rule of five (C++11+): with move semantics, manage all five: dtor, copy ctor/assign, move ctor/assign" },
    { id: "noncopyable", text: "Delete copy ops (= delete) for move-only types like unique_ptr wrappers; Pimpl hides implementation behind a pointer" },
  ],

  misconceptions: [
    {
      id: "auto-safe",
      belief: "The compiler-generated copy is always safe",
      correction: "For raw owning pointers it does a shallow copy — two objects think they own the same memory → double-free.",
    },
    {
      id: "rule-three-only",
      belief: "Rule of three covers everything in modern C++",
      correction: "C++11 added move semantics — rule of five includes move ctor/assignment too.",
    },
    {
      id: "always-write",
      belief: "You must write all five special members for every class",
      correction: "Rule of zero: if members self-manage, write NONE — the generated ones are correct.",
    },
  ],

  sections: [
    {
      id: "special",
      title: "The special member functions",
      simpler: "C++ silently generates six functions for your class: destructor, copy constructor, copy assignment, move constructor, move assignment, default constructor. For a class holding a raw owning pointer, the generated copy just copies the pointer — two owners, one pointer, double-free.",
      blocks: [
        text("sm-1", `**Special member functions** the compiler auto-generates when not declared:\n\n- default ctor, copy ctor, copy assignment, move ctor, move assignment, destructor\n\nFor a class with a raw owning pointer, generated copy does a **shallow copy** — both objects point to the same memory. Destructor frees it twice. This is THE classic C++ bug.\n\nDeclaring ANY of dtor/copy/move suppresses generation of related ones — the compiler won't 'help' anymore.`),
        { id: "sm-code", type: "code", lang: "cpp", runnable: false, source: `class Buffer {
  int *data;  // raw owning pointer
public:
  Buffer() : data(new int[100]) {}
  ~Buffer() { delete[] data; }
  // compiler still generates copy ctor + copy assign!
};

Buffer a, b = a;  // shallow copy — both own same data
delete[] twice → double-free, heap corruption` },
        question("q-sm", "special-members", "A class with a raw owning pointer and only a destructor gets...", {
          shallow: "Compiler-generated shallow copies → double-free",
          deep: "Deep copies automatically",
          none: "No copies",
        }, "shallow", "Generated copy just copies the pointer — two owners of one buffer.", { difficulty: 2 }),
        realCase("sm-case", "The double-free in production", "A Buffer class had a destructor freeing data — but no copy constructor. A function returned Buffer by value (pre-C++17 semantics).", "Two Buffers briefly shared the pointer — both destructors freed it. Crash under memory pressure.", "Shallow copy from compiler-generated copy ctor — copy and original both 'owned' the buffer.", "Added move semantics + deleted copy ops — single ownership transferred correctly."),
      ],
    },
    {
      id: "rule-zero",
      title: "Rule of zero",
      simpler: "The best special members are the ones you never write. If your members manage themselves — std::vector, std::string, std::unique_ptr — the compiler-generated copy/move/destroy do exactly the right thing.",
      blocks: [
        text("rz-1", `**Rule of zero**: if every member manages its own resources (containers, strings, smart pointers, RAII types), you write NO special member functions — the compiler-generated ones are correct because they just call each member's correct special members.\n\nThis is the preferred default. Reach for it first; only write special members when members CAN'T manage themselves.`),
        { id: "rz-code", type: "code", lang: "cpp", runnable: false, source: `class SafeBuffer {  // rule of zero
  std::vector<int> data;  // manages itself
  std::string name;       // manages itself
public:
  // NO special members — all generated correctly
};

SafeBuffer a, b = a;  // vector deep-copies — safe` },
        question("q-rz", "rule-zero", "Rule of zero means...", {
          none: "Write no special members — members manage themselves",
          five: "Write all five",
          three: "Write three",
        }, "none", "Self-managing members make generated special members correct — write nothing.", { difficulty: 1 }),
      ],
    },
    {
      id: "rule-five",
      title: "Rule of three and five",
      simpler: "If you MUST manage raw resources yourself — declare all the special members it needs and make them correct. Destructor or copy ops? You need all three (copy). With moves? All five.",
      blocks: [
        text("rf-1", `**Rule of three** (pre-C++11): declaring destructor or copy ctor/assignment means you probably need ALL of: destructor, copy ctor, copy assignment — the compiler won't generate what you suppress.\n\n**Rule of five** (C++11+): add move ctor + move assignment to the list. If you manage resources manually, handle all five correctly — or delete the ones you don't want.\n\nAlmost always prefer rule of zero — write special members only when unavoidable.`),
        { id: "rf-code", type: "code", lang: "cpp", runnable: false, source: `class ManualBuffer {  // must manage raw memory
  int *data; size_t n;
public:
  ~ManualBuffer() { delete[] data; }
  ManualBuffer(const ManualBuffer& o) { /* deep copy */ }
  ManualBuffer& operator=(const ManualBuffer& o) { /* deep copy */ }
  ManualBuffer(ManualBuffer&& o) noexcept { /* steal pointer */ }
  ManualBuffer& operator=(ManualBuffer&& o) noexcept { /* steal */ }
};` },
        question("q-rf", "rule-three", "Declaring a destructor means you should also declare...", {
          all: "Copy ctor + copy assignment (rule of three) — or better, use rule of zero",
          none: "Nothing — compiler fills in",
          move: "Only move ops",
        }, "all", "Suppressing generation means you own correctness — declare all related ops.", { difficulty: 2 }),
      ],
    },
    {
      id: "noncopyable-pimpl",
      title: "Non-copyable types and Pimpl",
      simpler: "Some types should never be copied — file handles, mutexes, unique_ptr wrappers. Delete the copy ops. 'Pimpl' (pointer to implementation) hides all internals behind one pointer — your header stays stable, implementation can change freely.",
      blocks: [
        text("np-1", `**Non-copyable/move-only**: delete copy ops to prevent copying — \`Type(const Type&) = delete;\`. unique_ptr itself is move-only for this reason.\n\n**Pimpl idiom**: class holds a single \`std::unique_ptr<Impl>\` — Impl defined only in .cpp. Benefits: header doesn't expose internals, ABI stability, faster compiles (impl changes don't recompile users), exception-safe moves.`),
        { id: "np-code", type: "code", lang: "cpp", runnable: false, source: `// Non-copyable:
class FileHandle {
  FileHandle(const FileHandle&) = delete;
  FileHandle& operator=(const FileHandle&) = delete;
};

// Pimpl:
class Widget {  // widget.h
  struct Impl;  // forward declare
  std::unique_ptr<Impl> pImpl;
public:
  Widget(); ~Widget();  // define in .cpp where Impl is complete` },
        question("q-pimpl", "noncopyable", "Pimpl idiom gives you...", {
          hide: "Hidden implementation — ABI stability, faster compiles, exception-safe",
          fast: "Faster runtime",
          simple: "Simpler code",
        }, "hide", "unique_ptr<Impl> hides everything — header stays clean, impl free to change.", { difficulty: 3 }),
        realCase("pimpl-case", "The header that broke everything", "A library's public header exposed every internal — changing an impl detail forced recompiling every dependent project.", "Internals in the header — any change cascaded to all users.", "Implementation details leaked through the public interface.", "Pimpl moved Impl to .cpp — header stable, only impl recompiles."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Rule of zero first — members that manage themselves",
      "Rule of five only when manual resource management is unavoidable",
      "= delete copy ops for non-copyable types (handles, mutexes)",
      "Pimpl for stable ABI and hidden implementation",
      "noexcept on move ops — enables vector optimizations",
      "unique_ptr for exclusive ownership — makes classes move-only",
    ],
    avoid: [
      "Raw owning pointers in classes — shallow copy → double-free",
      "Declaring only some special members — suppresses the rest",
      "Copying non-copyable types — delete the ops explicitly",
      "Exposing implementation in headers — use Pimpl",
      "Assuming compiler-generated members are always correct",
    ],
  },

  explain: {
    prompt: "Explain the rule of zero, three and five: special member functions, why generated copies can be dangerous, and when to use Pimpl or delete copy operations.",
    modelAnswer: "C++ auto-generates destructor, copy/move ctor and assignment. For raw owning pointers they do shallow copies — two owners, double-free. Rule of zero: members that self-manage (containers, strings, smart pointers) need NO special members — generated ones are correct; this is the preferred default. Rule of three (dtor + copy ops) extends to rule of five with C++11 move ops — declare all five correctly or delete unwanted ones. Delete copy ops for non-copyable types (handles, mutexes). Pimpl (unique_ptr<Impl>) hides implementation — stable ABI, faster compiles, exception-safe moves.",
  },

  reviewQuestions: [
    reviewQuestion("r-sm", "special-members", "Compiler-generated copy of raw-pointer class does...", { shallow: "Shallow copy — double-free risk", deep: "Deep copy", none: "Nothing" }, "shallow", "Copies the pointer — two owners of one buffer."),
    reviewQuestion("r-rz", "rule-zero", "Rule of zero = ...", { none: "No special members — members self-manage", five: "Write five", three: "Write three" }, "none", "Generated members are correct when members manage themselves."),
    reviewQuestion("r-rf", "rule-three", "Declaring a destructor requires...", { all: "Also declare copy ops (rule of three/five)", none: "Nothing", move: "Only moves" }, "all", "You suppress generation — own correctness for all related ops."),
    reviewQuestion("r-pimpl", "noncopyable", "Pimpl idiom provides...", { hide: "Hidden impl — ABI stability, faster compiles", fast: "Faster runtime", simple: "Simpler" }, "hide", "unique_ptr<Impl> keeps internals out of headers."),
    reviewQuestion("r-delete", "noncopyable", "Non-copyable types use...", { delete: "= delete on copy ctor/assignment", virtual: "virtual", static: "static" }, "delete", "Explicitly prevent copying."),
  ],

  summary: [
    "Special members auto-generated — shallow copy for raw pointers",
    "Rule of zero: self-managing members → write nothing",
    "Rule of three/five: manual resources → declare all correctly",
    "= delete copy ops for non-copyable types",
    "Pimpl hides implementation — ABI stability, faster builds",
    "noexcept moves enable vector optimizations",
  ],

  sources: [
    { label: "C++ Core Guidelines: Special member functions", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#rule-of-five" },
    { label: "cppreference: Special member functions", url: "https://en.cppreference.com/w/cpp/language/rule_of_three" },
    { label: "cppreference: Pimpl", url: "https://en.cppreference.com/w/cpp/language/pimpl" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
