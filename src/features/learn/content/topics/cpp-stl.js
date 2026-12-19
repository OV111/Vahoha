// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-stl",
  title: "C++ STL containers, algorithms and iterators",
  mystery: "A program removed elements from a vector inside a range-for loop — and skipped every other element. No crash, no error, just silently wrong output. The loop looked textbook. What did the iterator actually do?",
  minutes: 50,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-move-semantics"],

  shortAnswer:
    "The STL gives containers with documented complexity, algorithms over iterators, and views. vector is contiguous and cache-friendly (middle insert/erase O(n)); deque is chunked; list is node-based O(1) splice; map is ordered O(log n); unordered_map is hashed O(1) average. Iterators invalidate on mutation — never hold one across a change. Prefer algorithms over raw loops; string_view avoids copies for read-only strings.",

  ideas: [
    { id: "container-choice", text: "vector = contiguous cache-friendly O(1) random access; deque = chunked middle insert; list = O(1) splice, no random access; map = ordered O(log n); unordered_map = hashed O(1) average" },
    { id: "iterator-invalidation", text: "Iterators invalidate on mutation — vector reallocation invalidates all, erase invalidates from the erase point; never hold iterators across changes" },
    { id: "algorithms", text: "STL algorithms operate on iterator ranges: sort, find, transform, remove_if/erase_if — prefer them over hand loops" },
    { id: "erase-idiom", text: "erase doesn't shrink capacity and invalidates iterators — use the erase-remove idiom or erase_if (C++20)" },
    { id: "string-view", text: "std::string_view is a non-owning string reference — pass it for read-only parameters to avoid copies; it dangles if the source dies" },
    { id: "chrono", text: "std::chrono gives type-safe time: durations, time_points, clocks — prefer it over raw integers for time math" },
  ],

  misconceptions: [
    {
      id: "vector-slow",
      belief: "std::vector is slow because it reallocates",
      correction: "Reallocation is amortized O(1) — doubling means copies are rare. vector is the fastest general container due to cache locality; reserve() eliminates even the amortized cost when size is known.",
    },
    {
      id: "list-faster",
      belief: "std::list is faster than vector for most things",
      correction: "list's node-based storage kills cache locality — every access is a pointer chase. list wins only for O(1) splice in the middle and stable iterators/references.",
    },
    {
      id: "map-fast",
      belief: "std::map is a fast hash table",
      correction: "map is a red-black tree — O(log n) ordered lookup. unordered_map is the hash table with O(1) average but no ordering. Pick by whether you need sorted iteration.",
    },
    {
      id: "erase-shrinks",
      belief: "erase() on a vector frees the memory",
      correction: "erase destroys elements and shifts the tail but keeps capacity — size drops, capacity stays. shrink_to_fit() or swap-with-empty actually releases it.",
    },
    {
      id: "string-copy",
      belief: "Passing std::string by value is fine — it copies anyway",
      correction: "Pass const std::string& or std::string_view for read-only — by-value copies every call unless the callee moves from it. string_view avoids the copy entirely.",
    },
  ],

  sections: [
    {
      id: "containers",
      title: "Choosing a container",
      simpler:
        "Containers are different filing systems: vector is one long shelf (fast to grab anything, slow to insert middle), list is a chain of index cards (fast to splice, slow to find), map is a sorted filing cabinet (ordered, log-time), unordered_map is a hash-organized one (fast lookup, unordered).",
      blocks: [
        text(
          "cont-1",
          `Pick by access pattern, not habit:

- **vector** — contiguous memory, O(1) random access, best cache behavior. Middle insert/erase is O(n). The default choice.
- **deque** — chunked like a deque of blocks; O(1) push/pop at both ends, O(n) middle. Rarely needed.
- **list** — doubly-linked nodes; O(1) splice anywhere, no random access, terrible cache locality.
- **map / set** — red-black trees, ordered, O(log n). Iterate in sorted order.
- **unordered_map / unordered_set** — hash tables, O(1) average, no ordering. Need a hash for your key type.

All standard containers give you iterators, \`size()\`, \`empty()\`, range-for — the interface is uniform.`,
        ),
        {
          id: "cont-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::vector<int> v;          // default choice
v.reserve(1000);            // no reallocs if size known
v.push_back(42);            // amortized O(1)

std::map<std::string, int> scores;   // sorted by key
scores["ada"] = 10;

std::unordered_map<int, User> byId;  // O(1) lookup, unordered
byId[7] = user;`,
        },
        question(
          "q-choice",
          "container-choice",
          "You need sorted iteration AND O(1)-ish lookup on string keys. Best pick?",
          {
            map: "std::map — ordered, O(log n) lookup and sorted iteration",
            unordered: "unordered_map — faster lookup but loses ordering",
            vector: "vector + sort each time",
          },
          "map",
          "map's tree gives both ordering and logarithmic lookup. unordered_map is faster but can't iterate sorted.",
          { difficulty: 2 },
        ),
        realCase(
          "vector-realcase",
          "The 'slow' vector that wasn't",
          "A review flagged std::vector as 'inefficient — it copies on growth'. The team was about to rewrite with a custom chunked container.",
          "Nothing was actually slow. vector's doubling strategy makes push_back amortized O(1); the 'copies' happen log(n) times total, not per element.",
          "The reviewer assumed reallocation copies every element every push — in reality geometric growth makes total copies O(n), same as any container.",
          "Added reserve() where size was known and moved on — vector was already the right choice.",
        ),
      ],
    },
    {
      id: "iterators",
      title: "Iterators and invalidation",
      simpler:
        "An iterator is a cursor into a container — like a finger on a page. Insert or erase and the pages shift: your finger now points at the wrong line, or off the page entirely.",
      blocks: [
        text(
          "iter-1",
          `Iterators are the glue between containers and algorithms — everything from \`begin()\` to range-for uses them. But they're **fragile**: mutating a container can invalidate them.

- \`vector::push_back\` may reallocate → **all** iterators die.
- \`vector::erase\` invalidates iterators from the erase point onward.
- \`list::erase\` invalidates only the erased element's iterator.
- \`map::erase\` invalidates only the erased iterator (C++11).

Never hold an iterator across a mutation. If you must, re-acquire it after.`,
        ),
        {
          id: "iter-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::vector<int> v{1,2,3,4,5};
auto it = v.begin() + 2;   // points at 3
v.push_back(6);            // may reallocate -> it is now DANGLING
// *it is undefined behavior

// Safe pattern: re-acquire after mutation
auto pos = std::find(v.begin(), v.end(), 3);
if (pos != v.end()) {
  v.erase(pos);            // erase returns next valid iterator
}`,
        },
        question(
          "q-invalidate",
          "iterator-invalidation",
          "What happens to vector iterators after push_back causes reallocation?",
          {
            all: "All iterators invalidate — they point into freed memory",
            end: "Only end() invalidates",
            none: "Nothing — iterators are stable",
          },
          "all",
          "Reallocation frees the old buffer — every iterator into it dangles. This is the #1 STL bug.",
          { difficulty: 2 },
        ),
        realCase(
          "iter-case",
          "The filter that ate elements",
          "A loop removed expired entries from a vector of sessions while iterating with an index. Entries were skipped — the index advanced past the shifted elements.",
          "erase() shifts all later elements left; the loop's ++index then skipped the element that slid into the current position.",
          "Classic erase-during-iteration bug — combined with invalidation assumptions.",
          "Switched to the erase-remove idiom or std::erase_if (C++20) which handles iterator validity correctly.",
        ),
      ],
    },
    {
      id: "algorithms",
      title: "STL algorithms and the erase idiom",
      simpler:
        "Algorithms are recipes that work on any container through iterators — sort, find, transform. And removing elements has a trap: erase doesn't shrink the vector, it just moves things — you need the erase-remove idiom or erase_if.",
      blocks: [
        text(
          "algo-1",
          `The <algorithm> header gives container-agnostic operations: \`std::sort\`, \`std::find\`, \`std::transform\`, \`std::count_if\`, \`std::for_each\`, \`std::minmax_element\`. They take iterator ranges — \`v.begin(), v.end()\` — and work on any container.

**Removing elements**: \`v.erase(x)\` destroys x and shifts the tail — O(n) per call, and invalidates iterators. The **erase-remove idiom** (pre-C++20): \`v.erase(std::remove_if(v.begin(), v.end(), pred), v.end())\` — remove_if moves survivors forward, returns the new logical end, erase truncates. Since C++20, \`std::erase(v, value)\` and \`std::erase_if(v, pred)\` do it in one call.`,
        ),
        {
          id: "algo-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::vector<int> v{3,1,4,1,5,9,2,6};
std::sort(v.begin(), v.end());

auto it = std::find(v.begin(), v.end(), 5);

// erase-remove idiom (C++11/14/17)
v.erase(std::remove_if(v.begin(), v.end(),
                       [](int n){ return n % 2 == 0; }), v.end());

// C++20: one call
std::erase_if(v, [](int n){ return n > 4; });`,
        },
        question(
          "q-erase",
          "erase-idiom",
          "Why does `remove_if` alone not shrink the vector?",
          {
            moves: "It only moves surviving elements forward and returns the new end — the tail still exists until erase()",
            copies: "It copies instead",
            const: "It doesn't modify",
          },
          "moves",
          "remove_if is a moving algorithm, not an erasing one — erase() truncates at the returned iterator.",
          { difficulty: 3 },
        ),
        question(
          "q-sort",
          "algorithms",
          "std::sort vs std::stable_sort?",
          {
            stable: "stable_sort preserves order of equivalent elements; sort doesn't guarantee it (usually faster)",
            same: "They're identical",
            slow: "stable_sort is always slower",
          },
          "stable",
          "sort is introsort — fast but unstable. stable_sort preserves relative order, needed when equal keys have meaning.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "string-chrono",
      title: "string_view and std::chrono",
      simpler:
        "std::string copies its characters — expensive for read-only parameters. string_view is a 'window' onto existing characters: cheap to pass, but it dangles if the owner dies. And std::chrono gives time units real types so you can't mix seconds with milliseconds by accident.",
      blocks: [
        text(
          "misc-1",
          `**std::string_view** (C++17): a non-owning view — pointer + length, no copy. Pass it for read-only string parameters instead of \`const std::string&\` when you don't need null-termination or ownership. Trap: it dangles if the source string dies — never store one pointing at a temporary.

**std::chrono**: type-safe time. \`std::chrono::seconds\`, \`milliseconds\`, \`system_clock::now()\` give \`time_point\`s and \`duration\`s that won't silently mix units — \`seconds + milliseconds\` is a compile error without explicit conversion. Prefer it over \`time_t\` and raw integers for all time math.`,
        ),
        {
          id: "misc-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `void log(std::string_view msg);  // no copy
log(std::string("hi"));   // DANGER: temporary dies, view dangles

using namespace std::chrono;
auto start = steady_clock::now();
doWork();
auto elapsed = duration_cast<milliseconds>(
  steady_clock::now() - start);
std::cout << elapsed.count() << "ms";`,
        },
        question(
          "q-sv",
          "string-view",
          "When is `std::string_view` dangerous?",
          {
            dangling: "When it views a temporary or an object that dies before the view is used",
            const: "When the string is const",
            long: "When the string is long",
          },
          "dangling",
          "string_view doesn't own — if the source dies, the view points at freed memory.",
          { difficulty: 2 },
        ),
        realCase(
          "chrono-case",
          "The timeout that was 1000x too long",
          "A request timeout was stored as an integer 'timeout_ms'. A refactor changed the API to return seconds — but the variable name still said ms.",
          "Timeouts became 1000x too long. Requests hung for hours instead of seconds; nothing crashed, so it looked like a network problem.",
          "Raw integers don't carry units — the same '1000' meant milliseconds in one place and seconds in another, and nothing checked.",
          "Switched to std::chrono::milliseconds — units are part of the type, mixing them is a compile error.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::vector by default — contiguous, cache-friendly, amortized O(1) push_back",
      "std::map when you need ordered iteration; unordered_map for pure lookup speed",
      "STL algorithms over hand loops — sort, find, transform, erase_if",
      "reserve() on vectors when final size is known",
      "std::string_view for read-only string parameters",
      "std::chrono for all time math — units in the type",
    ],
    avoid: [
      "Holding iterators across mutations — they invalidate",
      "std::list unless you need O(1) middle splice",
      "erase() in a loop — use erase-remove or erase_if",
      "Storing string_view of temporaries or dying objects",
      "Raw integer time values — they mix units silently",
      "Assuming erase frees capacity — it doesn't",
    ],
  },

  explain: {
    prompt:
      "Explain STL container choice (vector/deque/list/map/unordered_map), iterator invalidation, the erase-remove idiom, string_view, and std::chrono.",
    modelAnswer:
      "vector is the default: contiguous memory, O(1) random access, amortized O(1) push_back, best cache locality. deque is chunked for O(1) ends; list is node-based for O(1) splice but poor locality. map is an ordered red-black tree (O(log n), sorted iteration); unordered_map is a hash table (O(1) average, unordered). Iterators invalidate on mutation — vector reallocation kills all of them, erase invalidates from the erase point; never hold iterators across changes. Removing elements uses erase-remove idiom or C++20's erase_if. string_view is a non-owning string window — cheap for read-only parameters but dangles if the source dies. std::chrono puts units in the type so seconds and milliseconds can't mix silently.",
  },

  reviewQuestions: [
    reviewQuestion("r-vector", "container-choice", "Default container choice is...", {
      vector: "std::vector — contiguous, cache-friendly, amortized O(1) push_back",
      list: "std::list — always faster",
      deque: "std::deque — no reallocation",
    }, "vector", "vector wins on locality and random access; reserve() removes realloc cost.", { difficulty: 1 }),
    reviewQuestion("r-map", "container-choice", "Need sorted iteration + lookup?", {
      map: "std::map — ordered tree, O(log n)",
      unordered: "unordered_map — loses ordering",
      set: "std::set — keys only",
    }, "map", "map gives both ordering and logarithmic lookup.", { difficulty: 1 }),
    reviewQuestion("r-invalidate", "iterator-invalidation", "push_back on a full vector invalidates...", {
      all: "All iterators — reallocation frees the old buffer",
      end: "Only end()",
      none: "Nothing",
    }, "all", "Reallocation = new memory = every iterator dangles.", { difficulty: 2 }),
    reviewQuestion("r-erase", "erase-idiom", "remove_if returns...", {
      end: "An iterator to the new logical end — erase() still needed to truncate",
      void: "Nothing",
      count: "The count removed",
    }, "end", "remove_if moves survivors forward; erase truncates at the returned iterator.", { difficulty: 3 }),
    reviewQuestion("r-sv", "string-view", "string_view is dangerous when...", {
      dangling: "Viewing a temporary or dying object",
      const: "The string is const",
      empty: "The string is empty",
    }, "dangling", "Non-owning view — source death = dangling pointer.", { difficulty: 2 }),
    reviewQuestion("r-chrono", "chrono", "std::chrono beats raw integers because...", {
      units: "Units are in the type — mixing seconds/ms is a compile error",
      fast: "It's faster",
      pretty: "It prints nicer",
    }, "units", "Type-safe time prevents silent unit bugs.", { difficulty: 1 }),
  ],

  summary: [
    "vector is the default; map for ordered, unordered_map for speed; list only for splice",
    "Iterators invalidate on mutation — never hold across changes",
    "erase-remove idiom or C++20 erase_if for element removal",
    "reserve() when size is known; algorithms over hand loops",
    "string_view = non-owning string window; dangles if source dies",
    "std::chrono puts time units in the type — no silent mixing",
  ],

  sources: [
    { label: "cppreference: Containers", url: "https://en.cppreference.com/w/cpp/container" },
    { label: "cppreference: Algorithms", url: "https://en.cppreference.com/w/cpp/algorithm" },
    { label: "cppreference: string_view", url: "https://en.cppreference.com/w/cpp/string/basic_string_view" },
    { label: "cppreference: chrono", url: "https://en.cppreference.com/w/cpp/chrono" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "The C++ Standard Library (Josuttis)", url: "https://www.cppstdlib.com/" },
  ],
};
