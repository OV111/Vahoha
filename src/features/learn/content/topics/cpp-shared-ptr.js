// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-shared-ptr",
  title: "C++ shared_ptr and reference counting",
  mystery: "Three components need the same connection object — but nobody knows which one will finish last. A shared_ptr counts references automatically: when the count hits zero, the object dies. How does it know when everyone's done?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-unique-ptr", "cpp-memory"],

  shortAnswer:
    "shared_ptr<T> is shared ownership — a control block holds a strong count (owners) and weak count (observers). Copies increment strong count; destruction decrements; at zero the object is deleted. weak_ptr observes without owning (lock() to access). Reference cycles (A owns B owns A) leak — break them with weak_ptr. Prefer unique_ptr; use shared_ptr only for genuine shared ownership.",

  ideas: [
    { id: "refcount", text: "Control block holds strong count (shared_ptr copies) + weak count (weak_ptr) — object dies when strong hits 0" },
    { id: "weak-ptr", text: "weak_ptr observes without owning — lock() returns shared_ptr if object alive, empty if expired" },
    { id: "cycles", text: "Reference cycles leak — A→B→A keeps both alive forever; break with weak_ptr on one edge" },
    { id: "make-shared", text: "make_shared allocates object+control block together — one allocation, atomic count ops on same cache line" },
    { id: "passing", text: "Pass shared_ptr by value for shared ownership, const& for borrow, unique_ptr for transfer — match semantics to need" },
  ],

  misconceptions: [
    {
      id: "shared-default",
      belief: "shared_ptr is the safe default for all pointers",
      correction: "unique_ptr is cheaper and should be default — shared_ptr has atomic refcount overhead and cycle risk. Use only for genuine sharing.",
    },
    {
      id: "weak-auto",
      belief: "weak_ptr automatically cleans up cycles",
      correction: "weak_ptr prevents cycles but you must USE it correctly — holding only weak_ptr means object dies when last shared_ptr goes. Cycles need explicit weak edges.",
    },
    {
      id: "refcount-threadsafe",
      belief: "shared_ptr reference counting is thread-safe",
      correction: "The count is atomic, but the OBJECT isn't — concurrent access to the pointee still needs synchronization.",
    },
  ],

  sections: [
    {
      id: "refcount",
      title: "Reference counting",
      simpler: "shared_ptr keeps a counter — every copy adds 1, every destruction subtracts 1. When it hits 0, the object is deleted. The counter lives in a separate control block shared by all copies.",
      blocks: [
        text("rc-1", `**shared_ptr** shares ownership via a **control block**:\n\n- Strong count: number of shared_ptr owners — object deleted when it hits 0\n- Weak count: number of weak_ptr observers — control block freed when both hit 0\n\n\`auto a = make_shared<T>(); auto b = a;\` — strong count = 2. \`a.reset();\` — count = 1, object alive. \`b.reset();\` — count = 0, object deleted.`),
        { id: "rc-code", type: "code", lang: "cpp", runnable: false, source: `auto a = std::make_shared<Widget>();
auto b = a;              // strong count = 2
auto c = a;              // strong count = 3
a.reset();               // count = 2 — object alive
std::cout << b.use_count();  // 2` },
        question("q-rc", "refcount", "shared_ptr deletes the object when...", {
          zero: "Strong count reaches 0",
          scope: "Scope exits",
          weak: "Weak count reaches 0",
        }, "zero", "Strong count = number of owners — at 0, no one owns it, delete runs.", { difficulty: 1 }),
        realCase("rc-case", "The connection that outlived its welcome", "A connection pool used shared_ptr for connections — but error paths kept extra references alive, so connections never returned to the pool.", "Extra shared_ptr copies kept strong count > 0 — object never destroyed.", "Unintended shared_ptr copies extending lifetime beyond need.", "Audited ownership — reduced copies, used weak_ptr for observers."),
      ],
    },
    {
      id: "weak",
      title: "weak_ptr and breaking cycles",
      simpler: "weak_ptr is a 'maybe' pointer — it can check if the object still exists but doesn't keep it alive. Use it to break reference cycles: A owns B, B weakly references A — when A dies, B's weak_ptr expires.",
      blocks: [
        text("wp-1", `**weak_ptr** observes without owning:\n\n- Doesn't increment strong count — object can die while weak_ptr exists\n- \`lock()\` returns shared_ptr if alive, empty shared_ptr if expired\n- \`expired()\` checks if object is gone\n- \`use_count()\` on weak gives current strong count\n\n**Cycles**: A→B→A via shared_ptr leaks forever. Break one edge with weak_ptr.`),
        { id: "wp-code", type: "code", lang: "cpp", runnable: false, source: `class Node {
  std::shared_ptr<Node> next;      // owns forward
  std::weak_ptr<Node> prev;        // observes backward — no cycle!
};

// vs both shared_ptr → cycle → leak` },
        question("q-wp", "weak-ptr", "weak_ptr prevents...", {
          cycle: "Reference cycles — observes without owning",
          leak: "All leaks",
          copy: "Copying",
        }, "cycle", "weak_ptr breaks ownership cycles — it can check existence but doesn't keep object alive.", { difficulty: 2 }),
        realCase("wp-case", "The parent-child cycle", "A scene graph had parent→children via shared_ptr and children→parent via shared_ptr — every node leaked when the scene was destroyed.", "Bidirectional shared_ptr created cycles — strong counts never reached 0.", "Both directions used shared_ptr — circular ownership.", "Changed parent link to weak_ptr — children observe parent without owning it."),
      ],
    },
    {
      id: "passing",
      title: "Passing smart pointers correctly",
      simpler: "How you pass a smart pointer signals ownership intent: by value = transfer/shared ownership, const& = borrow, unique_ptr = exclusive transfer. Match the signature to what the function actually needs.",
      blocks: [
        text("pass-1", `**Passing smart pointers**:\n\n- \`void f(std::shared_ptr<T> p)\` — takes shared ownership (increments count)\n- \`void f(const std::shared_ptr<T>& p)\` — borrows, no count change\n- \`void f(std::unique_ptr<T> p)\` — takes exclusive ownership (move required)\n\nDefault to const& for borrowing; by value when storing or sharing; unique_ptr for transfer.`),
        { id: "pass-code", type: "code", lang: "cpp", runnable: false, source: `void process(const std::shared_ptr<Widget>& w);  // borrow
void store(std::shared_ptr<Widget> w);               // take ownership
void consume(std::unique_ptr<Widget> w);             // exclusive transfer

process(w);                    // no count change
store(w);                      // count +1
consume(std::move(u));         // ownership moves` },
        question("q-pass", "passing", "Function only needs to READ the object — pass...", {
          constref: "const shared_ptr& — borrow without count change",
          value: "By value — increments count",
          raw: "Raw pointer",
        }, "constref", "const& borrows without touching refcount — cheapest option for read-only access.", { difficulty: 2 }),
        realCase("pass-case", "The function that copied everything", "A logging function took shared_ptr by value 'to be safe' — every call incremented/decremented the atomic refcount unnecessarily.", "By-value shared_ptr params caused atomic ops on every call — contention in multithreaded code.", "shared_ptr passed by value when only borrowing was needed.", "Changed to const& — eliminated atomic refcount traffic."),
      ],
    },
    {
      id: "cycles-detail",
      title: "Cycle detection and make_shared",
      simpler: "make_shared allocates object+control block together — one allocation instead of two, better cache locality. But it can delay destruction (control block keeps memory alive). For cycles: use weak_ptr on one edge, or design ownership hierarchies.",
      blocks: [
        text("mk-1", `**make_shared** allocates object + control block in ONE allocation:\n\n- Better cache locality — count and object on same cache line\n- One allocation instead of two — faster\n- BUT: object memory kept alive until ALL weak_ptrs die too (control block holds it)\n\nFor most cases make_shared is preferred; use separate new + shared_ptr when you need object freed before control block.`),
        { id: "mk-code", type: "code", lang: "cpp", runnable: false, source: `auto p = std::make_shared<Widget>();  // one alloc
// vs: shared_ptr<Widget>(new Widget) — two allocs

// Cycle prevention:
struct A { std::shared_ptr<B> b; };
struct B { std::weak_ptr<A> a; };  // weak — no cycle` },
        question("q-mk", "make-shared", "make_shared advantage...", {
          together: "One allocation — object + control block together",
          faster: "Always faster",
          safer: "Safer",
        }, "together", "Single allocation improves locality and speed; slight downside: memory held until weak_ptrs die.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "shared_ptr only for genuine shared ownership — prefer unique_ptr",
      "make_shared — one allocation, better locality",
      "weak_ptr for observers and cycle-breaking",
      "const& for borrowing — no refcount change",
      "By value when function stores or shares ownership",
      "Design ownership hierarchies — parent owns children, children weak-reference parent",
    ],
    avoid: [
      "shared_ptr as default — unique_ptr is cheaper",
      "Bidirectional shared_ptr — creates cycles → leaks",
      "By-value shared_ptr params for read-only access — use const&",
      "Assuming refcount makes object access thread-safe — it doesn't",
      "Storing shared_ptr in places that outlive need — extends lifetime",
    ],
  },

  explain: {
    prompt: "Explain shared_ptr: reference counting, control blocks, weak_ptr for cycles, make_shared, and passing conventions.",
    modelAnswer: "shared_ptr shares ownership via a control block holding strong count (shared_ptr copies) and weak count (weak_ptr). Object deleted when strong count hits 0; control block freed when both hit 0. weak_ptr observes without owning — lock() to access, prevents cycles (A→B→A via shared_ptr leaks forever; break with weak_ptr). make_shared allocates object+control block together (one alloc, better locality) but holds memory until weak_ptrs die. Pass const& for borrowing, by value for shared ownership, unique_ptr for exclusive transfer. Refcount is atomic but object access still needs synchronization.",
  },

  reviewQuestions: [
    reviewQuestion("r-rc", "refcount", "Object deleted when...", { zero: "Strong count = 0", scope: "Scope exit", weak: "Weak count = 0" }, "zero", "No owners = delete."),
    reviewQuestion("r-wp", "weak-ptr", "weak_ptr...", { observe: "Observes without owning — breaks cycles", own: "Owns", copy: "Copies" }, "observe", "lock() to access; doesn't prevent deletion."),
    reviewQuestion("r-cycle", "cycles", "shared_ptr cycle causes...", { leak: "Leak — counts never reach 0", crash: "Crash", slow: "Slow" }, "leak", "Circular ownership keeps both alive."),
    reviewQuestion("r-pass", "passing", "Read-only access → pass...", { constref: "const shared_ptr&", value: "By value", raw: "Raw" }, "constref", "No refcount overhead."),
    reviewQuestion("r-mk", "make-shared", "make_shared...", { together: "One alloc — object + control block", two: "Two allocs", slow: "Slower" }, "together", "Better locality, single allocation."),
    reviewQuestion("r-pref", "refcount", "Default smart pointer should be...", { unique: "unique_ptr — cheaper", shared: "shared_ptr", raw: "Raw" }, "unique", "shared_ptr only for genuine sharing."),
  ],

  summary: [
    "shared_ptr = shared ownership via control block refcount",
    "Strong count = owners; weak count = observers",
    "weak_ptr breaks cycles — observes without owning",
    "make_shared = one allocation, better locality",
    "Pass const& to borrow, by value to share",
    "Prefer unique_ptr — shared_ptr has overhead + cycle risk",
  ],

  sources: [
    { label: "cppreference: shared_ptr", url: "https://en.cppreference.com/w/cpp/memory/shared_ptr" },
    { label: "cppreference: weak_ptr", url: "https://en.cppreference.com/w/cpp/memory/weak_ptr" },
    { label: "cppreference: make_shared", url: "https://en.cppreference.com/w/cpp/memory/shared_ptr/make_shared" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
