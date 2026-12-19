// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-smart-pointers",
  title: "C++ smart pointers and modern memory management",
  mystery: "Two objects held shared_ptrs to each other — parent to child, child back to parent. Both refcounts stayed at 1 forever. Neither could ever be deleted, and the leak detector reported nothing wrong. What was missing?",
  minutes: 50,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-classes"],

  shortAnswer:
    "Smart pointers are RAII wrappers that own heap objects: unique_ptr for sole ownership (move-only), shared_ptr for shared ownership (reference counted), weak_ptr for non-owning observation that breaks cycles. Always create them with make_unique/make_shared — never raw new. Custom deleters handle non-standard resources; moving transfers ownership. They replace manual new/delete with compile-time-enforced ownership rules.",

  ideas: [
    { id: "unique-ptr", text: "std::unique_ptr owns exclusively — move-only, can't be copied, destructor deletes automatically" },
    { id: "shared-ptr", text: "std::shared_ptr shares ownership via reference counting — last owner deletes; thread-safe refcount but not the object" },
    { id: "weak-ptr", text: "std::weak_ptr observes without owning — breaks reference cycles; lock() upgrades to shared_ptr if still alive" },
    { id: "make-functions", text: "Always use make_unique/make_shared — single allocation for shared_ptr control block, exception-safe" },
    { id: "custom-deleter", text: "unique_ptr<T, Deleter> wraps non-new resources — files, handles, custom cleanup" },
    { id: "ownership-transfer", text: "Moving a smart pointer transfers ownership — the source becomes empty, the destination owns" },
  ],

  misconceptions: [
    {
      id: "shared-everywhere",
      belief: "shared_ptr is the safe default for everything",
      correction: "unique_ptr should be the default — shared ownership is expensive (atomic refcount) and hides lifetime coupling. Only use shared_ptr when ownership is genuinely shared.",
    },
    {
      id: "cycle-leak",
      belief: "shared_ptr prevents all leaks automatically",
      correction: "Reference cycles defeat it — two shared_ptrs owning each other keep refcount > 0 forever. Use weak_ptr for back-references.",
    },
    {
      id: "make-slower",
      belief: "make_shared is slower than new + shared_ptr",
      correction: "make_shared allocates object + control block together — one allocation instead of two, better cache locality. It's almost always faster.",
    },
    {
      id: "unique-copyable",
      belief: "unique_ptr can be copied like a normal pointer",
      correction: "unique_ptr is move-only — copying would create two owners. std::move transfers ownership; the source becomes nullptr.",
    },
    {
      id: "weak-safe",
      belief: "weak_ptr can be dereferenced directly",
      correction: "weak_ptr has no operator* — you must lock() it to get a shared_ptr first, which fails (returns empty) if the object died.",
    },
  ],

  sections: [
    {
      id: "unique",
      title: "unique_ptr — sole ownership",
      simpler:
        "unique_ptr is a key with only one copy — whoever holds it owns the house. You can hand the key to someone else (move), but you can't duplicate it. When the holder dies, the house is demolished automatically.",
      blocks: [
        text(
          "uniq-1",
          `\`std::unique_ptr<T>\` represents **exclusive ownership** — exactly one owner at a time. It's **move-only**: copying is deleted, moving transfers ownership and leaves the source \`nullptr\`.

The destructor deletes the object automatically — RAII for heap memory. Use it for any heap object with a single owner: return values, member resources, function results. It's zero-overhead — just a pointer with a deleter.

\`\`\`cpp
std::unique_ptr<Widget> makeWidget() {
  return std::make_unique<Widget>(args);
}
\`\`\``,
        ),
        {
          id: "uniq-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `auto p = std::make_unique<int>(42);
// p owns the int — deleted when p dies

auto q = std::move(p);   // ownership transfers
// p is now nullptr, q owns
// p.reset(new int(7));    // delete old, own new
// p.get()                 // raw pointer, non-owning

// unique_ptr<int[]> for arrays:
auto arr = std::make_unique<int[]>(100);`,
        },
        question(
          "q-unique",
          "unique-ptr",
          "Why can't you copy a unique_ptr?",
          {
            owners: "Two copies would mean two owners — double-delete; move-only enforces single ownership",
            slow: "Copies are slow",
            legal: "It's illegal in C++",
          },
          "owners",
          "unique_ptr's whole point is exclusive ownership — copying would break it. Move transfers, copy is deleted.",
          { difficulty: 1 },
        ),
        text(
          "uniq-2",
          `Prefer \`std::make_unique<T>(args)\` over \`std::unique_ptr<T>(new T(args))\` — it's shorter, exception-safe (if the constructor throws, no leak), and clearer. The raw \`new\` inside unique_ptr is an anti-pattern.`,
        ),
      ],
    },
    {
      id: "shared",
      title: "shared_ptr — shared ownership",
      simpler:
        "shared_ptr is a house with multiple co-owners — each holds a deed, and a shared counter tracks how many. The last owner to leave demolishes the house. The counter is atomic, so it's thread-safe — but the house itself isn't protected.",
      blocks: [
        text(
          "shared-1",
          `\`std::shared_ptr<T>\` allows **multiple owners** — a reference count tracks them, and the last destructor deletes the object. Use it only when ownership is genuinely shared: caches, shared resources, observer patterns.

Costs: atomic refcount increments (thread-safe but not free), larger object (control block), and **reference cycles** — two shared_ptrs owning each other keep each other alive forever. That's what weak_ptr solves.

\`make_shared\` allocates the object and control block together — one allocation, better locality. Prefer it over \`shared_ptr<T>(new T)\`.`,
        ),
        {
          id: "shared-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `auto p = std::make_shared<Cache>(config);
auto q = p;              // refcount = 2 — both own
// p and q both valid; object dies when BOTH die

// Cycle problem:
struct Node {
  std::shared_ptr<Node> next;
  std::shared_ptr<Node> prev;  // cycle: next->prev->next...
};
// Leak! Use weak_ptr for the back-pointer instead`,
        },
        question(
          "q-shared-cost",
          "shared-ptr",
          "What does shared_ptr's reference count actually protect?",
          {
            count: "Only the count itself is atomic/thread-safe — the object is NOT protected",
            object: "The object's data is thread-safe",
            all: "Everything is thread-safe",
          },
          "count",
          "The refcount is atomic, but concurrent access to the object still needs synchronization — shared_ptr ≠ thread-safe object.",
          { difficulty: 2 },
        ),
        realCase(
          "cycle-case",
          "The cache that never evicted",
          "A session cache used shared_ptr for parent→child links and child→parent back-references. Memory grew forever — entries were never freed.",
          "Reference cycle: parent held child, child held parent. Each refcount stayed ≥1 — neither could be the 'last owner', so neither was ever deleted.",
          "shared_ptr counts ownership, not reachability — cyclic ownership is invisible to it.",
          "Changed back-references to weak_ptr — the cycle broke, entries freed when external owners dropped them.",
        ),
      ],
    },
    {
      id: "weak",
      title: "weak_ptr — observing without owning",
      simpler:
        "weak_ptr is a 'may I come in?' note instead of a key — it lets you check if the house still exists and get temporary access, but it doesn't keep the house standing. Perfect for back-references and caches.",
      blocks: [
        text(
          "weak-1",
          `\`std::weak_ptr<T>\` holds a **non-owning** reference — it doesn't increment the refcount. Use it for:

- **Breaking cycles** — back-references that shouldn't keep the object alive
- **Caches** — observing objects without preventing their deletion
- **Observers** — notified of objects that may already be gone

You can't dereference a weak_ptr directly — call \`lock()\` to get a \`shared_ptr\` (empty if the object died), or \`expired()\` to check. The **lock() pattern**: \`if (auto sp = weak.lock()) { use(sp); }\` — atomic upgrade, safe even if another thread is deleting.

\`\`\`cpp
struct Node {
  std::shared_ptr<Node> next;
  std::weak_ptr<Node> prev;   // back-pointer doesn't own
};
\`\`\``,
        ),
        {
          id: "weak-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::weak_ptr<Widget> observer;

void check() {
  if (auto sp = observer.lock()) {  // upgrade to shared
    sp->render();                    // safe — sp owns now
  } else {
    // object already gone — handle gracefully
  }
}

bool alive = !observer.expired();   // quick check`,
        },
        question(
          "q-weak",
          "weak-ptr",
          "Why use weak_ptr for a back-reference in a doubly-linked structure?",
          {
            cycle: "It doesn't own — breaks the reference cycle that would leak",
            fast: "It's faster",
            const: "It adds const",
          },
          "cycle",
          "shared_ptr back-refs create cycles → leaks. weak_ptr observes without owning → cycle broken, object freed when real owners drop it.",
          { difficulty: 2 },
        ),
        question(
          "q-lock",
          "weak-ptr",
          "What does `weak_ptr::lock()` return if the object was deleted?",
          {
            empty: "An empty shared_ptr — safe to check with if(sp)",
            crash: "It crashes",
            stale: "A dangling pointer",
          },
          "empty",
          "lock() atomically upgrades — if the refcount hit 0, you get an empty shared_ptr, not a dangling pointer.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "deleters",
      title: "Custom deleters and ownership transfer",
      simpler:
        "unique_ptr isn't just for new/delete — a custom deleter lets it manage files, handles, sockets, anything needing cleanup. And moving a smart pointer hands over ownership completely — the source becomes empty.",
      blocks: [
        text(
          "del-1",
          `**Custom deleters**: \`std::unique_ptr<T, Deleter>\` calls your function instead of \`delete\`. Use it for non-heap resources — file handles, sockets, database connections, COM objects.

\`\`\`cpp
using FilePtr = std::unique_ptr<FILE, decltype(&fclose)>;
FilePtr f(fopen("x.txt", "r"), &fclose);
\`\`\`

**Ownership transfer**: moving a smart pointer (\`std::move\`) transfers ownership — source becomes empty. Return smart pointers by value freely; the move is cheap and ownership follows the value. Never return raw pointers to objects owned by smart pointers — the ownership stays behind and dangles.`,
        ),
        {
          id: "del-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Custom deleter for a file handle
using FilePtr = std::unique_ptr<FILE, decltype(&fclose)>;
FilePtr open(const char *path) {
  return FilePtr(fopen(path, "r"), &fclose);
}

// Move-only resource — can't copy, only transfer
auto conn = make_unique<Connection>();
auto conn2 = std::move(conn);  // conn is now empty
// conn2 owns; deleted when conn2 dies`,
        },
        question(
          "q-deleter",
          "custom-deleter",
          "When do you need a custom deleter on unique_ptr?",
          {
            resource: "When managing non-new resources — files, handles, sockets that need custom cleanup",
            array: "For arrays only",
            shared: "For shared_ptr only",
          },
          "resource",
          "unique_ptr's default deleter calls delete — custom deleters handle fclose, CloseHandle, custom cleanup.",
          { difficulty: 2 },
        ),
        realCase(
          "return-raw-case",
          "The factory that returned a raw pointer",
          "A factory returned Widget* created with new, stored in a unique_ptr member. Callers used the raw pointer after the owner was destroyed.",
          "Dangling pointers — the unique_ptr owned the object, the raw pointer didn't extend lifetime. When the owner died, callers had garbage.",
          "Returning raw pointers from smart-pointer-owned objects breaks ownership — the smart pointer still owns and deletes it.",
          "Returned unique_ptr<Widget> by value — ownership transferred to the caller, lifetime clear.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::unique_ptr as the default for heap ownership — move-only, zero overhead",
      "std::shared_ptr only for genuinely shared ownership",
      "std::weak_ptr for back-references, caches, observers",
      "make_unique/make_shared always — never raw new into smart pointers",
      "Custom deleters for non-heap resources (files, handles)",
      "Return smart pointers by value — move transfers ownership",
    ],
    avoid: [
      "shared_ptr for everything — refcount cost and hidden coupling",
      "shared_ptr cycles — use weak_ptr for back-references",
      "Returning raw pointers to smart-pointer-owned objects",
      "Copying unique_ptr — it's move-only by design",
      "Dereferencing weak_ptr directly — lock() first",
      "Assuming shared_ptr makes the object thread-safe",
    ],
  },

  explain: {
    prompt:
      "Explain unique_ptr, shared_ptr, weak_ptr, make_unique/make_shared, custom deleters, and ownership transfer in C++.",
    modelAnswer:
      "unique_ptr is exclusive ownership — move-only, destructor deletes automatically, zero overhead; the default choice for heap objects. shared_ptr shares ownership via atomic refcount — use only for genuinely shared resources; the count is thread-safe but the object isn't. weak_ptr observes without owning — breaks reference cycles, caches, observers; lock() upgrades to shared_ptr atomically. Always create with make_unique/make_shared (exception-safe, single allocation for shared). Custom deleters (unique_ptr<T, Deleter>) manage non-new resources like files. Moving a smart pointer transfers ownership — source becomes empty. Return smart pointers by value; never return raw pointers to owned objects.",
  },

  reviewQuestions: [
    reviewQuestion("r-unique", "unique-ptr", "unique_ptr is...", {
      move: "Move-only exclusive ownership — can't copy, transfers on move",
      shared: "Shared ownership",
      raw: "A raw pointer wrapper",
    }, "move", "unique_ptr = one owner, move transfers, destructor deletes.", { difficulty: 1 }),
    reviewQuestion("r-shared", "shared-ptr", "shared_ptr uses...", {
      count: "Atomic reference counting — last owner deletes",
      gc: "Garbage collection",
      weak: "Weak references",
    }, "count", "shared_ptr counts owners; refcount is atomic but object isn't protected.", { difficulty: 1 }),
    reviewQuestion("r-cycle", "shared-ptr", "Two shared_ptrs owning each other...", {
      leak: "Leak — refcount never reaches 0, cycle defeats shared_ptr",
      free: "Free each other",
      crash: "Crash",
    }, "leak", "Cyclic ownership keeps refcount > 0 — weak_ptr breaks it.", { difficulty: 2 }),
    reviewQuestion("r-weak", "weak-ptr", "weak_ptr is for...", {
      observe: "Non-owning observation — back-refs, caches, breaking cycles",
      own: "Owning objects",
      copy: "Copying objects",
    }, "observe", "weak_ptr doesn't increment refcount — object can die while observed.", { difficulty: 2 }),
    reviewQuestion("r-make", "make-functions", "make_shared beats new + shared_ptr because...", {
      alloc: "One allocation for object + control block — better locality",
      speed: "It's faster always",
      safe: "It's safer",
    }, "alloc", "Combined allocation = fewer allocator calls, better cache behavior.", { difficulty: 2 }),
    reviewQuestion("r-deleter", "custom-deleter", "Custom deleters handle...", {
      resource: "Non-new resources — files, handles, sockets",
      arrays: "Arrays only",
      shared: "shared_ptr only",
    }, "resource", "unique_ptr<T, Deleter> calls your cleanup instead of delete.", { difficulty: 2 }),
  ],

  summary: [
    "unique_ptr = exclusive ownership, move-only, zero overhead — the default",
    "shared_ptr = atomic refcount shared ownership — use sparingly",
    "weak_ptr = non-owning observation — breaks cycles, caches, observers",
    "Always make_unique/make_shared — never raw new into smart pointers",
    "Custom deleters for non-heap resources; move transfers ownership",
    "Return smart pointers by value; never raw pointers to owned objects",
  ],

  sources: [
    { label: "cppreference: unique_ptr", url: "https://en.cppreference.com/w/cpp/memory/unique_ptr" },
    { label: "cppreference: shared_ptr", url: "https://en.cppreference.com/w/cpp/memory/shared_ptr" },
    { label: "cppreference: weak_ptr", url: "https://en.cppreference.com/w/cpp/memory/weak_ptr" },
    { label: "cppreference: make_unique/make_shared", url: "https://en.cppreference.com/w/cpp/memory/make_unique" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
  ],
};
