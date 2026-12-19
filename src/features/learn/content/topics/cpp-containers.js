// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-containers",
  title: "C++ STL containers",
  mystery: "Two containers hold the same 10,000 integers. One answers 'is 5,000 here?' in microseconds; the other takes milliseconds. Same data, same algorithm — the difference is entirely in how the container is laid out in memory.",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-move-constructor"],

  shortAnswer:
    "STL containers trade memory layout for operation speed: vector = contiguous array (fast iteration, slow middle insert), deque = chunked array (fast both ends), list = linked nodes (fast middle insert, slow access), map/unordered_map = tree vs hash for sorted vs fast lookup. Choose by access pattern and Big-O needs, not habit.",

  ideas: [
    { id: "vector-layout", text: "vector = contiguous dynamic array — O(1) index/iteration, O(n) middle insert; reallocates geometrically" },
    { id: "deque-list", text: "deque = chunked array (fast ends, decent middle); list = doubly-linked nodes (O(1) insert anywhere, O(n) access)" },
    { id: "map-unordered", text: "map = red-black tree (sorted, O(log n)); unordered_map = hash table (O(1) avg, no order)" },
    { id: "big-o-choice", text: "Pick by dominant operation: iteration-heavy → vector; middle edits → list/deque; lookups → map/unordered_map" },
    { id: "iterator-invalid", text: "Insert/erase invalidates iterators differently per container — vector invalidates on realloc, list only for erased element" },
  ],

  misconceptions: [
    {
      id: "vector-always",
      belief: "vector is always the best container",
      correction: "vector is best for iteration and back operations — middle inserts are O(n) and iterators invalidate on growth.",
    },
    {
      id: "list-fast",
      belief: "list is faster than vector for everything",
      correction: "list has O(1) middle insert but O(n) access and terrible cache locality — usually slower in practice.",
    },
    {
      id: "unordered-sorted",
      belief: "unordered_map keeps keys sorted",
      correction: "unordered_map is a hash table — no ordering. Use map/std::map for sorted iteration.",
    },
  ],

  sections: [
    {
      id: "sequence",
      title: "Sequence containers: vector, deque, list",
      simpler: "vector is an array that grows — everything's adjacent in memory so iteration is lightning fast. deque is chunks of arrays — fast at both ends. list is a chain of nodes — insert anywhere instantly but finding things is slow.",
      blocks: [
        text("seq-1", `**Sequence containers** hold elements in order:\n\n- **vector**: contiguous array, geometric growth — O(1) \`[]\`/back, O(n) middle insert, iterators invalidate on realloc\n- **deque**: chunked array — O(1) both ends, O(n) middle, stable-ish iterators\n- **list**: doubly-linked nodes — O(1) insert/erase anywhere IF you have iterator, O(n) access, only erased-element iterators invalidate\n\nRule: default to vector; use list/deque only when middle edits dominate.`),
        { id: "seq-code", type: "code", lang: "cpp", runnable: false, source: `std::vector<int> v{1,2,3};
v.push_back(4);        // amortized O(1)
v.insert(v.begin()+1, 9);  // O(n) — shifts everything

std::list<int> l{1,2,3};
auto it = std::next(l.begin());
l.insert(it, 9);       // O(1) — just relink nodes` },
        question("q-seq", "vector-layout", "Middle insert into vector is...", {
          on: "O(n) — shifts all subsequent elements",
          one: "O(1)",
          log: "O(log n)",
        }, "on", "Contiguous array — inserting shifts everything after. list does this in O(1).", { difficulty: 1 }),
        realCase("seq-case", "The playlist that froze", "A playlist used vector and inserted tracks at arbitrary positions — every insert shifted thousands of elements.", "O(n) per insert × frequent edits = UI freezes on large playlists.", "vector chosen for iteration but used for random insertion — wrong container for the access pattern.", "Switched to std::list (or deque) — O(1) inserts, acceptable iteration."),
      ],
    },
    {
      id: "associative",
      title: "Associative containers: map vs unordered_map",
      simpler: "map is a sorted tree — keys come out in order, lookup is O(log n). unordered_map is a hash table — faster O(1) average lookup but keys come out in random order.",
      blocks: [
        text("assoc-1", `**Associative containers** map keys to values:\n\n- **map/set**: red-black tree — sorted iteration, O(log n) lookup/insert\n- **unordered_map/set**: hash table — O(1) average lookup/insert, unsorted, needs hash function\n\nChoose unordered_map for pure lookup speed; map when you need ordering or deterministic iteration. unordered_map worst case is O(n) if hashes collide badly.`),
        { id: "assoc-code", type: "code", lang: "cpp", runnable: false, source: `std::map<std::string,int> m;   // sorted
m["b"]=2; m["a"]=1;
for (auto& [k,v] : m) ... // iterates a,b — sorted

std::unordered_map<std::string,int> um;  // hash
um["b"]=2; um["a"]=1;
// iteration order unspecified` },
        question("q-assoc", "map-unordered", "Need sorted iteration over keys — use...", {
          map: "std::map — tree keeps keys sorted",
          umap: "unordered_map",
          vector: "vector + sort",
        }, "map", "map's tree structure gives ordered iteration for free; unordered_map has none.", { difficulty: 1 }),
        realCase("assoc-case", "The config that iterated randomly", "A config store used unordered_map and dumped settings to a file — order changed every run, breaking diff-based config reviews.", "Hash table iteration order is unspecified — output non-deterministic.", "unordered_map chosen for lookup speed but ordering was actually needed.", "Switched to std::map — sorted output, O(log n) still fine for config sizes."),
      ],
    },
    {
      id: "choose",
      title: "Choosing by access pattern",
      simpler: "Ask: how do you access it? Mostly iterate → vector. Random access → vector/deque. Insert/erase in middle → list. Lookup by key → map/unordered_map. 'Mostly push_back + iterate' = vector 90% of the time.",
      blocks: [
        text("choose-1", `Decision guide:\n\n| Need | Container |\n|---|---|\n| Iterate all, occasional push_back | vector |\n| Push/pop both ends | deque |\n| Insert/erase anywhere frequently | list |\n| Sorted key lookup | map |\n| Fast key lookup, no order | unordered_map |\n| Unique sorted values | set |\n\nPremature optimization with exotic containers usually loses to vector + good algorithms.`),
        { id: "choose-code", type: "code", lang: "cpp", runnable: false, source: `// Cache-friendly default:
std::vector<Connection> conns;
conns.reserve(1000);   // avoid reallocations
// iterate, push_back, occasional erase — vector wins` },
        question("q-choose", "big-o-choice", "Iteration-heavy workload with rare edits — best container?", {
          vector: "vector — contiguous, cache-friendly, fast iteration",
          list: "list",
          deque: "deque",
        }, "vector", "Cache locality + contiguous memory makes vector fastest for iteration regardless of theoretical complexity.", { difficulty: 2 }),
      ],
    },
    {
      id: "invalid",
      title: "Iterator invalidation",
      simpler: "Iterators are like bookmarks — some operations tear out the page they're on. vector reallocation invalidates ALL iterators; list only invalidates the erased element's. Using an invalidated iterator is UB.",
      blocks: [
        text("inv-1", `**Iterator invalidation** rules differ per container:\n\n- **vector**: push_back may reallocate → ALL iterators invalidated; insert/erase invalidates from position onward\n- **deque**: insertion at ends invalidates iterators but not references; middle invalidates all\n- **list/map/set**: only the erased element's iterators invalidate — stable otherwise\n\nUsing invalidated iterators is UB — the classic 'vector grew, iterator dangled' bug.`),
        { id: "inv-code", type: "code", lang: "cpp", runnable: false, source: `std::vector<int> v{1,2,3};
auto it = v.begin();
v.push_back(4);       // may realloc → it DANGLES
*v;                   // UB!

// Safe: re-acquire or use index` },
        question("q-inv", "iterator-invalid", "push_back on vector invalidates...", {
          all: "All iterators if it reallocates",
          none: "None",
          one: "Only back",
        }, "all", "Reallocation moves the whole buffer — every iterator points to freed memory.", { difficulty: 2 }),
        realCase("inv-case", "The callback that crashed", "An event system stored vector iterators for fast unsubscribe. A subscribe during iteration triggered realloc — stored iterators dangled.", "Iterator invalidation on vector growth — stored iterators pointed to freed buffer.", "Holding iterators across mutations that could reallocate.", "Switched to indices + size checks, or std::list for iterator stability."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "vector as default — contiguous, cache-friendly, fast iteration",
      "reserve() when size is known — avoids reallocations",
      "list/deque only when middle edits dominate",
      "unordered_map for lookup speed; map for ordering",
      "set for unique sorted values",
      "Re-acquire iterators after mutations that may invalidate",
    ],
    avoid: [
      "list for 'performance' — usually slower than vector in practice",
      "Holding vector iterators across push_back/insert",
      "unordered_map when iteration order matters",
      "Exotic containers without profiling evidence",
      "Ignoring reserve() on large vectors",
    ],
  },

  explain: {
    prompt: "Explain STL container choices: vector vs deque vs list, map vs unordered_map, Big-O tradeoffs, and iterator invalidation rules.",
    modelAnswer: "vector = contiguous array — O(1) index/iteration, O(n) middle insert, all iterators invalidate on realloc; default choice. deque = chunked — O(1) both ends. list = nodes — O(1) insert anywhere with iterator, O(n) access, stable except erased. map = red-black tree (sorted, O(log n)); unordered_map = hash table (O(1) avg, unordered). Choose by dominant operation and cache locality — vector wins most iteration workloads. Iterator invalidation differs: vector invalidates broadly on realloc, list only invalidated elements.",
  },

  reviewQuestions: [
    reviewQuestion("r-seq", "vector-layout", "vector middle insert is...", { on: "O(n)", one: "O(1)", log: "O(log n)" }, "on", "Shifts all subsequent elements."),
    reviewQuestion("r-list", "deque-list", "list excels at...", { insert: "O(1) insert/erase with iterator", index: "Random access", iterate: "Iteration" }, "insert", "Node relinking — but O(n) access."),
    reviewQuestion("r-map", "map-unordered", "Need sorted keys...", { map: "std::map", umap: "unordered_map", vec: "vector" }, "map", "Tree structure gives ordering."),
    reviewQuestion("r-choose", "big-o-choice", "Iteration-heavy → ...", { vector: "vector", list: "list", deque: "deque" }, "vector", "Cache-friendly contiguous memory."),
    reviewQuestion("r-inv", "iterator-invalid", "vector push_back may...", { all: "Invalidate all iterators on realloc", none: "Invalidate none", one: "Invalidate back only" }, "all", "Realloc moves buffer — iterators dangle."),
    reviewQuestion("r-umap", "map-unordered", "unordered_map is...", { hash: "Hash table — O(1) avg, unordered", tree: "Sorted tree", vec: "Vector" }, "hash", "Fast lookup, no ordering guarantee."),
  ],

  summary: [
    "vector = contiguous — fast iteration, O(n) middle insert",
    "deque = chunked ends; list = O(1) insert, O(n) access",
    "map = sorted O(log n); unordered_map = hash O(1) unordered",
    "Choose by dominant operation + cache locality",
    "vector push_back can invalidate ALL iterators",
    "reserve() avoids reallocations",
  ],

  sources: [
    { label: "cppreference: Containers", url: "https://en.cppreference.com/w/cpp/container" },
    { label: "cppreference: std::vector", url: "https://en.cppreference.com/w/cpp/container/vector" },
    { label: "cppreference: std::map", url: "https://en.cppreference.com/w/cpp/container/map" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
