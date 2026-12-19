// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-ranges",
  title: "C++ ranges and views",
  mystery: "A pipeline transforms a million elements — filter evens, square them, take the first 10 — yet it processes all a million before returning 10. std::views should be lazy... why did it do all the work?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-algorithms", "cpp-containers"],

  shortAnswer:
    "std::ranges (C++20) provide container-aware algorithms and lazy views. Views (filter, transform, take, drop) compose with | and don't execute until iterated — lazy evaluation. std::ranges:: algorithms work directly on containers with projections. Materialize views before algorithms needing random access.",

  ideas: [
    { id: "lazy", text: "Views are lazy — filter/transform/take compose but don't execute until iterated" },
    { id: "pipe", text: "Views compose with | operator — v | filter | transform | take reads left-to-right" },
    { id: "ranges-algos", text: "std::ranges:: algorithms take containers directly — no begin()/end(), support projections" },
    { id: "materialize", text: "Views must be materialized (to vector) before algorithms needing random access or multiple passes" },
    { id: "sentinel", text: "Views can have different sentinel types — take(10) ends early without knowing container size" },
  ],

  misconceptions: [
    {
      id: "views-eager",
      belief: "Views execute eagerly like algorithms",
      correction: "Views are lazy — they describe transformations, executed only when iterated. No work until you consume.",
    },
    {
      id: "views-free",
      belief: "Views are always faster than eager algorithms",
      correction: "Views avoid intermediate containers but add iterator overhead — for one-pass simple cases eager may be faster. Profile.",
    },
    {
      id: "ranges-same",
      belief: "std::ranges algorithms are identical to std algorithms",
      correction: "ranges versions accept containers directly, support projections, and enable views — cleaner and sometimes faster.",
    },
  ],

  sections: [
    {
      id: "views",
      title: "Lazy views",
      simpler: "Views are recipes, not meals — filter/transform describe what to do but don't do it until you iterate. Like a lazy river: water flows when you open the tap, not before.",
      blocks: [
        text("vw-1", `**Views** describe transformations lazily:\n\n\`\`\`cpp\nauto evens = v | std::views::filter([](int x){ return x % 2 == 0; });\nauto squares = evens | std::views::transform([](int x){ return x * x; });\nauto first10 = squares | std::views::take(10);\n// NOTHING computed yet — just a description\n\`\`\`cpp\n\nIterate to execute — work happens during iteration, can short-circuit (take(10) stops after 10).`),
        { id: "vw-code", type: "code", lang: "cpp", runnable: false, source: `std::vector<int> v{1,2,3,4,5,6,7,8,9,10};

for (int x : v | std::views::filter([](int n){return n%2==0;})
                | std::views::transform([](int n){return n*n;})) {
  std::cout << x;  // 4 16 36 64 100 — computed during iteration` },
        question("q-vw", "lazy", "std::views are...", {
          lazy: "Lazy — describe transformations, execute on iteration",
          eager: "Eager — compute immediately",
          copy: "Copies",
        }, "lazy", "Views compose a pipeline — no work until you iterate the result.", { difficulty: 2 }),
        realCase("vw-case", "The filter that processed everything", "A data pipeline used views but then called std::ranges::sort on the view — sort needs random access, forcing full materialization of all a million elements.", "View laziness defeated by algorithm requiring random access — materialized everything.", "Lazy view passed to random-access algorithm — forced eager evaluation.", "Materialized to vector first when random access needed, or used lazy-compatible algorithm."),
      ],
    },
    {
      id: "algos",
      title: "std::ranges algorithms",
      simpler: "std::ranges algorithms take containers directly — no begin()/end(). They support projections (sort by member) and work with views. Cleaner syntax, sometimes faster via sentinels.",
      blocks: [
        text("ra-1", `**std::ranges algorithms** (C++20):\n\n- Take ranges directly: \`std::ranges::sort(v)\` not \`sort(v.begin(), v.end())\`\n- **Projections**: \`sort(v, {}, &Person::age)\` — sort by member\n- Return subranges, work with views\n- \`std::ranges::find_if\`, \`count_if\`, \`transform\`, \`for_each\` — same names, better interface\n\nViews must satisfy algorithm requirements — random access for sort, forward for most others.`),
        { id: "ra-code", type: "code", lang: "cpp", runnable: false, source: `struct Person { std::string name; int age; };
std::vector<Person> people;

std::ranges::sort(people, {}, &Person::age);  // sort by age
// projection: &Person::age extracts key — no lambda needed

auto adults = people | std::views::filter(
  [](const Person& p){ return p.age >= 18; });` },
        question("q-ra", "ranges-algos", "std::ranges::sort advantage...", {
          direct: "Takes container directly + projections + views support",
          faster: "Always faster",
          same: "Identical",
        }, "direct", "No begin()/end(), projections extract keys, works with views — cleaner and sometimes faster.", { difficulty: 2 }),
      ],
    },
    {
      id: "materialize",
      title: "Materializing and combining",
      simpler: "Views are lazy pipelines — materialize to a container when you need random access, multiple passes, or to store results. to_vector() or constructing a container from the view forces evaluation.",
      blocks: [
        text("mat-1", `**Materialization** — force view evaluation:\n\n\`std::vector<int> result(view.begin(), view.end());\`\n\`auto v2 = std::views::all(view) | ...;\`\n\nWhen to materialize:\n- Algorithm needs random access (sort)\n- Multiple passes over data\n- Need to store/reuse result\n- View references temporary that's dying\n\nWhen NOT to: single pass, streaming, memory-constrained — keep lazy.`),
        { id: "mat-code", type: "code", lang: "cpp", runnable: false, source: `auto view = data | std::views::filter(pred)
                    | std::views::transform(fn);

// Single pass — keep lazy:
for (int x : view) process(x);

// Need random access — materialize:
std::vector<int> v(view.begin(), view.end());
std::ranges::sort(v);` },
        question("q-mat", "materialize", "Materialize a view when...", {
          need: "Need random access, multiple passes, or storage",
          always: "Always",
          never: "Never",
        }, "need", "Views are lazy — materialize only when the use case requires it (sort, reuse, storage).", { difficulty: 2 }),
        realCase("mat-case", "The view that was used twice", "A function returned a view into a local vector — caller iterated it twice but the vector was already destroyed.", "View references the underlying container — if container dies, view dangles.", "Returning view of local container — lifetime mismatch.", "Materialized to vector before returning, or ensured container outlives view."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::views for lazy pipelines — filter/transform/take/drop",
      "std::ranges algorithms for container-direct syntax",
      "Projections for member-based operations",
      "Materialize when random access or reuse needed",
      "Compose views with | — read left-to-right",
      "Single-pass streaming — keep lazy, avoid intermediates",
    ],
    avoid: [
      "Views where random access needed — materialize first",
      "Returning views of local containers — dangling",
      "Multiple passes over lazy views — recomputes each time",
      "Assuming views are faster — profile; iterator overhead exists",
      "Complex view pipelines harder to debug than loops",
    ],
  },

  explain: {
    prompt: "Explain C++ ranges and views: lazy evaluation, view composition with |, std::ranges algorithms with projections, and when to materialize.",
    modelAnswer: "std::views (filter, transform, take, drop) are lazy — they describe transformations without executing until iterated. Views compose with | operator: v | filter | transform | take. std::ranges algorithms take containers directly (no begin/end), support projections (&Person::age for member access), and work with views. Materialize views (to vector) when needing random access (sort), multiple passes, or storage — views reference the underlying container so it must outlive them. Single-pass streaming stays lazy for efficiency.",
  },

  reviewQuestions: [
    reviewQuestion("r-lazy", "lazy", "Views are...", { lazy: "Lazy — execute on iteration", eager: "Eager", copy: "Copies" }, "lazy", "Recipes not meals — work on consumption."),
    reviewQuestion("r-pipe", "pipe", "View composition uses...", { pipe: "| operator — left-to-right", plus: "+", comma: "," }, "pipe", "v | filter | transform | take."),
    reviewQuestion("r-ra", "ranges-algos", "ranges::sort advantage...", { direct: "Direct container + projections", faster: "Faster", same: "Same" }, "direct", "No iterators needed, member projections."),
    reviewQuestion("r-mat", "materialize", "Materialize when...", { need: "Random access/multi-pass/storage", always: "Always", never: "Never" }, "need", "Force evaluation only when required."),
    reviewQuestion("r-life", "materialize", "View of local container...", { dangle: "Dangles if container dies", safe: "Safe", copy: "Copies" }, "dangle", "Views reference underlying — must outlive."),
    reviewQuestion("r-proj", "ranges-algos", "Projection does...", { member: "Extracts member for operations", filter: "Filters", sort: "Sorts" }, "member", "&T::member as sort key."),
  ],

  summary: [
    "Views = lazy transformation pipelines",
    "Compose with | — execute only on iteration",
    "ranges algorithms: direct containers + projections",
    "Materialize for random access, reuse, storage",
    "Views reference containers — lifetime matters",
    "Single-pass stays lazy; multi-pass materializes",
  ],

  sources: [
    { label: "cppreference: ranges", url: "https://en.cppreference.com/w/cpp/ranges" },
    { label: "cppreference: views", url: "https://en.cppreference.com/w/cpp/ranges/view" },
    { label: "cppreference: range algorithms", url: "https://en.cppreference.com/w/cpp/algorithm/ranges" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
