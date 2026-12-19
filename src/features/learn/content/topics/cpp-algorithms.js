// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-algorithms",
  title: "C++ STL algorithms",
  mystery: "Two programs sort a million integers. One takes 2 seconds, the other 200 milliseconds — same data, same result. The fast one isn't a better sort; it's feeding the algorithm iterators that let it skip work it doesn't need to do.",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-containers"],

  shortAnswer:
    "STL algorithms operate on iterator ranges, not containers — sort, find, transform work on [first,last). Iterator categories (input→forward→bidirectional→random→contiguous) determine which algorithms they support and how fast. Predicate-based algorithms (find_if, count_if) take lambdas. std::sort is introsort (fast, unstable); std::stable_sort preserves order; std::ranges versions (C++20) are cleaner and sometimes faster.",

  ideas: [
    { id: "iterator-ranges", text: "Algorithms take [first,last) iterator pairs — work on any container exposing iterators" },
    { id: "iterator-cats", text: "Iterator categories: input < forward < bidirectional < random < contiguous — higher categories unlock more algorithms" },
    { id: "predicates", text: "find_if/count_if/remove_if take predicate lambdas — customize what 'matches' means" },
    { id: "sort-variants", text: "std::sort = introsort O(n log n) unstable; stable_sort preserves order O(n log n) with more memory; partial_sort for top-k" },
    { id: "ranges", text: "std::ranges algorithms (C++20) deduce container+proj — cleaner syntax, sometimes faster via sentinels" },
  ],

  misconceptions: [
    {
      id: "algos-slow",
      belief: "STL algorithms are slower than hand-written loops",
      correction: "They're heavily optimized — often faster than naive loops due to inlining, unrolling, and iterator-category dispatch.",
    },
    {
      id: "sort-stable",
      belief: "std::sort preserves element order for equal keys",
      correction: "std::sort is unstable — equal elements may reorder. Use std::stable_sort when order matters.",
    },
    {
      id: "remove-works",
      belief: "std::remove actually removes elements",
      correction: "std::remove MOVES matching elements to the end and returns a new logical end — you must erase() the tail separately.",
    },
  ],

  sections: [
    {
      id: "ranges-iterators",
      title: "Algorithms on iterator ranges",
      simpler: "Algorithms don't know about vectors or lists — they just see 'start here, end there'. That's why the same std::sort works on arrays, vectors, and deques.",
      blocks: [
        text("ir-1", `STL algorithms operate on **iterator ranges** \`[first, last)\` — they never see the container type. This is why \`std::sort\` works on \`vector\`, \`deque\`, \`array\`, raw arrays — anything with random-access iterators.\n\nBasic ops: \`std::find\`, \`std::count\`, \`std::copy\`, \`std::fill\`, \`std::transform\`, \`std::for_each\`. All take iterators + optional predicate/projection.`),
        { id: "ir-code", type: "code", lang: "cpp", runnable: false, source: `std::vector<int> v{5,3,8,1,9};
auto it = std::find(v.begin(), v.end(), 8);   // iterator to 8
std::sort(v.begin(), v.end());                // sorts in place
std::reverse(v.begin(), v.end());` },
        question("q-ir", "iterator-ranges", "std::sort works on...", {
          any: "Any container/range with suitable iterators",
          vector: "Only vectors",
          array: "Only arrays",
        }, "any", "Algorithms see iterators, not container types — generic by design.", { difficulty: 1 }),
        realCase("ir-case", "The sort that worked everywhere", "A codebase sorted data stored in vector, deque, and raw C arrays — three different sort implementations to maintain.", "Hand-rolled sorts per container — bugs in edge cases, inconsistent behavior.", "Each container needed its own sorting code.", "Switched to std::sort on iterator ranges — one algorithm for all containers."),
      ],
    },
    {
      id: "categories",
      title: "Iterator categories",
      simpler: "Iterators come in tiers like hotel rooms — input (read once), forward (read many), bidirectional (+backward), random (+jump), contiguous (+pointer arithmetic). Higher tiers unlock more algorithms and run faster.",
      blocks: [
        text("ic-1", `**Iterator categories** form a hierarchy:\n\n- **input**: read-only, single pass (istream_iterator)\n- **forward**: multi-pass read (forward_list, unordered_*)\n- **bidirectional**: + backward (list, map, set)\n- **random access**: + jump (vector, deque, array)\n- **contiguous**: + pointer arithmetic (vector, array, string)\n\nAlgorithms require minimum categories: sort needs random access; find works on input. Using a weaker iterator = compile error.`),
        { id: "ic-code", type: "code", lang: "cpp", runnable: false, source: `std::sort(v.begin(), v.end());        // OK — random access
// std::sort(l.begin(), l.end());         // ERROR — list is bidirectional only
std::list<int> l;
// use l.sort() member instead — works on bidirectional` },
        question("q-ic", "iterator-cats", "std::sort requires...", {
          random: "Random access iterators",
          forward: "Forward iterators",
          input: "Input iterators",
        }, "random", "Sort needs random access for O(1) jumps — list's bidirectional iterators can't sort via std::sort.", { difficulty: 2 }),
        realCase("ic-case", "The list that wouldn't sort", "A developer tried std::sort on std::list iterators — compile error: 'iterators are not random access'.", "std::sort requires random-access iterators; list only provides bidirectional.", "Assumed all iterators are interchangeable.", "Used list::sort() member (works on bidirectional) or converted to vector for std::sort."),
      ],
    },
    {
      id: "algos",
      title: "Predicates, transforms, and sort variants",
      simpler: "Algorithms take lambdas to customize behavior — find_if finds 'first element matching predicate', transform applies a function to each, count_if counts matches. For sorting: std::sort is fast but unstable; stable_sort keeps equal elements in order.",
      blocks: [
        text("alg-1", `**Predicate algorithms** take lambdas:\n\n- \`find_if\`, \`count_if\`, \`remove_if\` — predicate decides match\n- \`transform\` — apply function to each element\n- \`for_each\` — apply side-effect function\n\n**Sort variants**: \`std::sort\` = introsort (quicksort+heapsort+insertion) O(n log n) average, UNSTABLE. \`std::stable_sort\` = merge sort, preserves relative order of equal elements, O(n log n) with O(n) memory. \`std::partial_sort\` = top-k O(n log k).`),
        { id: "alg-code", type: "code", lang: "cpp", runnable: false, source: `std::vector<int> v{5,3,8,1,9};
auto it = std::find_if(v.begin(), v.end(),
  [](int x){ return x > 4; });   // first > 4 → 5

std::transform(v.begin(), v.end(), v.begin(),
  [](int x){ return x * 2; });   // double each

std::sort(v.begin(), v.end());        // unstable, fast
std::stable_sort(v.begin(), v.end()); // stable, preserves order` },
        question("q-alg", "sort-variants", "std::sort vs std::stable_sort...", {
          stable: "stable_sort preserves order of equal elements; sort doesn't",
          same: "Identical",
          faster: "sort is always faster",
        }, "stable", "std::sort is unstable (may reorder equals); stable_sort preserves order at memory cost.", { difficulty: 2 }),
        realCase("alg-case", "The leaderboard that tied wrong", "A leaderboard sorted scores with std::sort — players with equal scores appeared in different orders each refresh.", "std::sort is unstable — equal-score elements reorder arbitrarily.", "Equal elements have no guaranteed order with unstable sort.", "Switched to std::stable_sort with secondary key (timestamp) — deterministic ordering."),
      ],
    },
    {
      id: "ranges",
      title: "C++20 ranges algorithms",
      simpler: "std::ranges versions take the container directly (no begin/end), support projections (sort by member), and can be composed — cleaner, sometimes faster, and enable lazy views.",
      blocks: [
        text("rng-1", `**std::ranges** (C++20) modernize algorithms:\n\n- Take ranges directly: \`std::ranges::sort(v)\` not \`sort(v.begin(), v.end())\`\n- **Projections**: \`sort(v, {}, &Person::age)\` — sort by member\n- Return subranges, work with views\n- Sometimes faster via sentinel-based loops\n\nViews (\`std::views\`) compose lazily — \`v | filter | transform\` — but materialize before algorithms that need random access.`),
        { id: "rng-code", type: "code", lang: "cpp", runnable: false, source: `struct Person { std::string name; int age; };
std::vector<Person> people;

std::ranges::sort(people, {}, &Person::age);  // sort by age
// projection: &Person::age extracts key

auto names = people | std::views::transform(
  [](const Person& p){ return p.name; });` },
        question("q-rng", "ranges", "std::ranges::sort with projection...", {
          member: "Sorts by projected member without writing comparator",
          slow: "Is slower",
          same: "Same as sort",
        }, "member", "Projections extract sort keys — `sort(v, {}, &T::member)` — cleaner than lambdas.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::sort for general sorting — fastest average case",
      "std::stable_sort when equal-element order matters",
      "Predicate algorithms (find_if, count_if) with lambdas",
      "std::ranges algorithms (C++20) for cleaner syntax + projections",
      "std::partial_sort for top-k without full sort",
      "transform/for_each for element-wise operations",
    ],
    avoid: [
      "Hand-written loops for standard operations — algorithms are optimized",
      "std::sort when stability matters — use stable_sort",
      "std::remove without erase — it only moves elements to end",
      "Assuming all iterators support all algorithms — check categories",
      "Ranges views where random access is needed — materialize first",
    ],
  },

  explain: {
    prompt: "Explain STL algorithms: iterator ranges, iterator categories, predicate-based algorithms, sort variants, and C++20 ranges.",
    modelAnswer: "Algorithms operate on [first,last) iterator ranges — container-agnostic. Iterator categories (input→contiguous) determine which algorithms work: sort needs random access, find works on input. Predicate algorithms (find_if, count_if, remove_if) take lambdas; transform applies functions element-wise. std::sort is introsort O(n log n) unstable; stable_sort preserves equal-element order; partial_sort for top-k. C++20 std::ranges take containers directly, support projections (sort by member), and compose with views. std::remove only moves matches to end — must erase() the tail.",
  },

  reviewQuestions: [
    reviewQuestion("r-ir", "iterator-ranges", "Algorithms operate on...", { ranges: "Iterator ranges [first,last)", containers: "Containers directly", indices: "Indices" }, "ranges", "Container-agnostic by design."),
    reviewQuestion("r-ic", "iterator-cats", "std::sort needs...", { random: "Random access iterators", forward: "Forward", input: "Input" }, "random", "O(1) jumps required — list can't std::sort."),
    reviewQuestion("r-sort", "sort-variants", "std::sort is...", { unstable: "Unstable introsort O(n log n)", stable: "Stable", slow: "Slow" }, "unstable", "Equal elements may reorder — stable_sort preserves."),
    reviewQuestion("r-pred", "predicates", "find_if uses...", { lambda: "Predicate lambda to match", index: "Index", value: "Exact value" }, "lambda", "Custom match logic via lambda."),
    reviewQuestion("r-ranges", "ranges", "std::ranges::sort(v, {}, &T::m)...", { proj: "Sorts by projected member", slow: "Slower", same: "Same as sort" }, "proj", "Projections extract keys cleanly."),
    reviewQuestion("r-remove", "predicates", "std::remove...", { moves: "Moves matches to end — need erase() after", deletes: "Deletes elements", sorts: "Sorts" }, "moves", "Returns new logical end; erase tail separately."),
  ],

  summary: [
    "Algorithms work on iterator ranges — container-agnostic",
    "Iterator categories gate which algorithms compile",
    "Predicates (lambdas) customize find/count/remove/transform",
    "std::sort unstable/fast; stable_sort preserves order",
    "C++20 ranges: direct containers + projections + views",
    "std::remove needs erase() — it only relocates",
  ],

  sources: [
    { label: "cppreference: Algorithms", url: "https://en.cppreference.com/w/cpp/algorithm" },
    { label: "cppreference: Iterator categories", url: "https://en.cppreference.com/w/cpp/iterator/iterator_concepts" },
    { label: "cppreference: std::ranges", url: "https://en.cppreference.com/w/cpp/ranges" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
