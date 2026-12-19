// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-lambdas-ranges",
  title: "C++ lambdas, ranges and modern idioms",
  mystery: "A lambda captured a local by reference and was stored in a vector for later use. By the time it ran, the local was gone — the lambda read freed stack memory and produced garbage. It compiled fine. What did the capture actually do?",
  minutes: 50,
  lang: "cpp",
  requires: ["cpp-stl", "cpp-move-semantics"],

  shortAnswer:
    "Lambdas are anonymous function objects — captures decide what they see: [&] by reference (dangerous if outliving), [=] by copy, [x] specific. std::optional represents a value that may not exist; std::variant is a type-safe union. C++20 ranges (views::filter, transform, take) compose lazy pipelines over containers. Structured bindings unpack tuples/pairs; if constexpr discards branches at compile time; std::span is a non-owning array view.",

  ideas: [
    { id: "lambda-capture", text: "Lambdas capture by reference [&] or copy [=]/[x] — [&] dangles if the lambda outlives the variable" },
    { id: "optional-variant", text: "std::optional<T> = value-or-nothing (nullable without pointers); std::variant<A,B> = type-safe union holding one of several types" },
    { id: "ranges", text: "C++20 ranges/views compose lazy pipelines — filter, transform, take — no intermediate containers" },
    { id: "structured-bindings", text: "auto [a, b] = pair/tuple/struct unpacks members in one declaration" },
    { id: "if-constexpr", text: "if constexpr discards the false branch at compile time — the code must still parse but isn't instantiated" },
    { id: "span", text: "std::span is a non-owning view over contiguous memory — pass arrays/vectors without copying" },
  ],

  misconceptions: [
    {
      id: "capture-by-value",
      belief: "Lambdas capture everything by value automatically",
      correction: "Default capture is empty — you must specify [&] for references or [=] for copies. [&] captures by reference and dangles if the variable dies before the lambda runs.",
    },
    {
      id: "optional-null",
      belief: "std::optional is just a nullable pointer",
      correction: "optional<T> stores T inline with an engaged flag — no pointer, no allocation, works for any type including non-pointer-friendly ones. value_or() gives defaults.",
    },
    {
      id: "variant-unsafe",
      belief: "std::variant is like a C union — unsafe type punning",
      correction: "variant is type-safe — it tracks which alternative is active, std::get<T> checks at compile time (or throws bad_variant_access), visit() dispatches safely.",
    },
    {
      id: "ranges-eager",
      belief: "Range pipelines compute eagerly like normal loops",
      correction: "Views are lazy — filter/transform don't compute until iterated. Piping views composes algorithms without intermediate containers.",
    },
    {
      id: "binding-copy",
      belief: "Structured bindings copy the values",
      correction: "auto [a,b] binds references to the original's members — modifying a modifies the original (unless you use auto&& or copy explicitly).",
    },
  ],

  sections: [
    {
      id: "lambdas",
      title: "Lambdas and captures",
      simpler:
        "A lambda is an anonymous function that can pack a lunchbox of captured variables. [&] packs references (fast but dangerous if the originals die), [=] packs copies (safe but snapshot), [x] packs one specific variable.",
      blocks: [
        text(
          "lam-1",
          `A lambda \`[captures](params){ body }\` creates an anonymous function object — a closure. Captures decide what it sees:

- \`[&]\` — capture all by reference: fast, but **dangling** if the lambda outlives the variable
- \`[=]\` — capture all by copy: safe snapshot, but copies cost and changes don't propagate
- \`[x, &y]\` — specific captures: x by copy, y by reference
- \`[this]\` — capture the enclosing this pointer

**mutable** allows modifying captures; **constexpr** lambdas (C++17) can run at compile time. Store lambdas in std::function for type erasure, or auto for zero overhead.`,
        ),
        {
          id: "lam-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `int x = 10;
auto byRef = [&x]() { return ++x; };   // modifies x
auto byCopy = [x]() mutable { return ++x; }; // modifies copy

std::vector<int> v{1,2,3};
auto doubled = std::views::transform(v,
  [](int n) { return n * 2; });

// DANGER: [&] dangling
auto makeCallback() {
  int local = 42;
  return [&local]() { return local; }; // local dies!
}`,
        },
        question(
          "q-capture",
          "lambda-capture",
          "What's wrong with returning `[&local](){ return local; }` from a function?",
          {
            dangle: "local dies at return — the lambda's reference dangles, reading freed stack",
            copy: "It copies correctly",
            const: "It adds const",
          },
          "dangle",
          "& captures by reference — the variable's lifetime ends but the lambda's doesn't. Use [local] to copy.",
          { difficulty: 2 },
        ),
        realCase(
          "lambda-case",
          "The callback that read garbage",
          "A UI framework stored event handlers as lambdas capturing widget state by reference. After a widget was destroyed, its handler still fired on the next event.",
          "The lambda held a reference to destroyed state — reading freed memory produced random values or crashes.",
          "[&] capture extended nothing's lifetime — the reference outlived the variable.",
          "Switched to [=] for value captures or weak_ptr for shared ownership — handlers now either snapshot or safely check expiry.",
        ),
      ],
    },
    {
      id: "optional-variant",
      title: "optional and variant",
      simpler:
        "optional is a box that might be empty — 'there's a value or there isn't'. variant is a box that holds one of several types — like a union but the box tells you which type is inside.",
      blocks: [
        text(
          "ov-1",
          `**std::optional<T>** represents a value that may not exist — like a nullable without pointers. \`std::optional<int> x;\` starts empty; \`x = 5\` engages it. Check with \`has_value()\` or \`if (x)\`; get with \`value()\` (throws if empty) or \`value_or(default)\`.

**std::variant<Ts...>** is a type-safe union — holds exactly one of several types. \`std::variant<int, std::string> v = "hi"\` stores a string. Access via \`std::get<T>(v)\` (compile-time checked), \`std::visit\` for type dispatch, or \`index()\` for which alternative is active.

Use optional for 'maybe a value', variant for 'one of several types'.`,
        ),
        {
          id: "ov-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::optional<int> find(int key, const Map &m) {
  auto it = m.find(key);
  if (it == m.end()) return std::nullopt;  // no value
  return it->second;
}

int result = find(7, data).value_or(-1);  // default if empty

std::variant<int, std::string, double> v = 3.14;
std::visit([](auto &x) { std::cout << x; }, v);`,
        },
        question(
          "q-optional",
          "optional-variant",
          "When should you use std::optional vs a raw pointer?",
          {
            value: "When the 'empty' state is a value-level concept, not memory management — optional stores inline, no allocation",
            pointer: "Always use pointers",
            null: "When you need null",
          },
          "value",
          "optional<T> stores T inline with an engaged flag — no pointer, no allocation, works for any T. Pointers are for ownership, not optionality.",
          { difficulty: 2 },
        ),
        question(
          "q-variant",
          "optional-variant",
          "How do you safely access a std::variant's value?",
          {
            visit: "std::visit with a visitor, or std::get<T> which is type-checked",
            cast: "C-style cast",
            union: "Treat as union",
          },
          "visit",
          "variant tracks the active type — get<T> is compile-time checked, visit dispatches safely. No unsafe punning.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "ranges",
      title: "Ranges and views",
      simpler:
        "Ranges are lazy pipelines — instead of 'filter into a new vector, then transform into another', you compose views that compute only when you iterate. Like a recipe that says 'take from this, keep evens, double them' without cooking until served.",
      blocks: [
        text(
          "range-1",
          `C++20 **ranges** and **views** compose lazy pipelines over containers:

\`\`\`cpp
#include <ranges>
auto result = data
  | std::views::filter([](int n){ return n % 2 == 0; })
  | std::views::transform([](int n){ return n * 10; })
  | std::views::take(5);
for (int x : result) std::cout << x;
\`\`\`cpp

Views are **lazy** — no intermediate containers, computation happens during iteration. \`std::ranges\` algorithms (\`std::ranges::sort\`, \`std::ranges::find\`) work directly on ranges. Compose filter+transform+take without allocating temporary vectors.`,
        ),
        {
          id: "range-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::vector<int> data{1,2,3,4,5,6,7,8};

auto evens = data | std::views::filter(
  [](int n){ return n % 2 == 0; });
auto doubled = evens | std::views::transform(
  [](int n){ return n * 2; });
auto first3 = doubled | std::views::take(3);

// Lazy: nothing computed until iterated
// Materialize if needed:
auto vec = first3 | std::ranges::to<std::vector>();`,
        },
        question(
          "q-lazy",
          "ranges",
          "When does a range pipeline actually compute?",
          {
            iterate: "During iteration — views are lazy, no intermediate containers",
            define: "When the pipeline is defined",
            eager: "Eagerly like normal loops",
          },
          "iterate",
          "Views compose lazily — each element is computed as the iterator pulls it, not upfront.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "idioms",
      title: "Structured bindings, if constexpr, span",
      simpler:
        "Structured bindings unpack a pair/tuple/struct into named variables in one line. if constexpr throws away the wrong branch at compile time. std::span is a non-owning window over an array — pass it instead of copying.",
      blocks: [
        text(
          "idiom-1",
          `**Structured bindings** (C++17): \`auto [a, b] = pair\` or \`auto [x, y, z] = tuple\` — unpacks members in one declaration. Works on pairs, tuples, structs (binds to members in order).

**if constexpr** (C++17): discards the false branch at compile time — the code must still parse but isn't instantiated. Perfect for type-dependent code: \`if constexpr (std::is_integral_v<T>)\` picks the right overload without runtime cost.

**std::span** (C++20): non-owning view over contiguous memory — pass arrays/vectors/containers without copying. Like string_view but for any contiguous range.`,
        ),
        {
          id: "idiom-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `auto [key, value] = map_entry;   // structured binding
for (auto &[k, v] : myMap) { ... }  // iterate pairs

if constexpr (std::is_integral_v<T>) {
  // only compiled for integral T
  return x * 2;
} else {
  return x.str();
}

void process(std::span<int> data);  // view, no copy
process(myVector);                   // works — no copy`,
        },
        question(
          "q-ifconstexpr",
          "if-constexpr",
          "What does `if constexpr` do differently from regular `if`?",
          {
            discard: "Discards the false branch at compile time — not instantiated, zero runtime cost",
            const: "Adds const",
            fast: "Makes it faster",
          },
          "discard",
          "if constexpr eliminates the dead branch during compilation — the code must parse but isn't instantiated.",
          { difficulty: 2 },
        ),
        question(
          "q-span",
          "span",
          "std::span is like...",
          {
            view: "string_view for contiguous memory — non-owning, no copy",
            vector: "A vector",
            array: "A fixed array",
          },
          "view",
          "span<T> is a pointer+size view over contiguous data — pass arrays/vectors without copying.",
          { difficulty: 1 }),
        realCase(
          "binding-case",
          "The structured binding that modified the original",
          "Code used auto [a, b] = point expecting copies. Later code modified a — and point.x changed too, breaking an invariant.",
          "Structured bindings bind references, not copies — auto [a,b] = point makes a an alias for point.x, not a copy.",
          "The binding syntax looks like destructuring but actually binds to the original's members.",
          "Used auto [a, b] = std::pair{point.x, point.y} to copy explicitly, or std::as_const for read-only bindings.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "[=] or specific captures for lambdas that outlive their scope",
      "std::optional for 'maybe a value' without pointers",
      "std::variant for type-safe unions — one of several types",
      "C++20 ranges/views for lazy composable pipelines",
      "Structured bindings for unpacking pairs/tuples/structs; if constexpr for type-dependent code paths",
      "std::span for non-owning contiguous views",
    ],
    avoid: [
      "[&] captures in lambdas that outlive their variables",
      "optional for memory management — it's for value optionality",
      "variant when a simple if/else or std::visit is clearer",
      "Eager intermediate containers when views compose lazily",
      "Structured bindings expecting copies — they bind references",
    ],
  },

  explain: {
    prompt:
      "Explain C++ lambdas and captures, optional/variant, ranges/views, structured bindings, if constexpr, and std::span.",
    modelAnswer:
      "Lambdas are anonymous function objects; captures decide visibility — [&] references (dangling risk), [=] copies, specific [x] captures. mutable allows modifying captures. std::optional<T> is a value-or-nothing with no pointer; std::variant is a type-safe union tracked by index/visit. C++20 ranges compose lazy views — filter, transform, take — computing only during iteration without intermediate containers. Structured bindings (auto [a,b]) unpack pairs/tuples/structs by reference. if constexpr discards the false branch at compile time for type-dependent code. std::span is a non-owning contiguous view like string_view for arrays/vectors.",
  },

  reviewQuestions: [
    reviewQuestion("r-capture", "lambda-capture", "[&] capture is dangerous when...", {
      outlive: "The lambda outlives the captured variable — dangling reference",
      copy: "It's always safe",
      const: "It adds const",
    }, "outlive", "& captures by reference — variable death = dangling.", { difficulty: 1 }),
    reviewQuestion("r-optional", "optional-variant", "std::optional is for...", {
      value: "A value that may not exist — nullable without pointers",
      pointer: "Memory management",
      null: "Null pointers",
    }, "value", "optional stores T inline with engaged flag — no allocation.", { difficulty: 1 }),
    reviewQuestion("r-variant", "optional-variant", "std::variant access is safe via...", {
      visit: "std::visit or std::get<T> — type-checked",
      cast: "C-style cast",
      union: "Union punning",
    }, "visit", "variant tracks active type — get/visit are compile-time checked.", { difficulty: 2 }),
    reviewQuestion("r-lazy", "ranges", "Range views are...", {
      lazy: "Lazy — compute during iteration, no intermediate containers",
      eager: "Eager — compute immediately",
      copy: "Copying containers",
    }, "lazy", "Views compose pipelines that evaluate only when iterated.", { difficulty: 2 }),
    reviewQuestion("r-ifconstexpr", "if-constexpr", "if constexpr...", {
      discard: "Discards the false branch at compile time — zero runtime cost",
      const: "Adds const",
      fast: "Makes it faster",
    }, "discard", "The dead branch isn't instantiated — type-dependent code selection.", { difficulty: 2 }),
    reviewQuestion("r-binding", "structured-bindings", "auto [a, b] = point binds...", {
      refs: "References to point's members — modifying a modifies point",
      copies: "Copies",
      values: "Values",
    }, "refs", "Structured bindings alias the original — not copies.", { difficulty: 2 }),
  ],

  summary: [
    "Lambdas capture by reference [&] or copy [=] — [&] dangles if outliving",
    "optional = value-or-nothing; variant = type-safe union",
    "C++20 ranges/views = lazy composable pipelines, no intermediate containers",
    "Structured bindings unpack by reference; if constexpr discards at compile time",
    "std::span = non-owning contiguous view, no copy",
  ],

  sources: [
    { label: "cppreference: Lambda expressions", url: "https://en.cppreference.com/w/cpp/language/lambda" },
    { label: "cppreference: Ranges library", url: "https://en.cppreference.com/w/cpp/ranges" },
    { label: "cppreference: optional", url: "https://en.cppreference.com/w/cpp/utility/optional" },
    { label: "cppreference: variant", url: "https://en.cppreference.com/w/cpp/utility/variant" },
    { label: "cppreference: Structured bindings", url: "https://en.cppreference.com/w/cpp/language/structured_binding" },
    { label: "cppreference: if constexpr", url: "https://en.cppreference.com/w/cpp/language/if" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
