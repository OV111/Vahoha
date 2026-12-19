// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-modern-idioms",
  title: "C++ modern idioms: optional, variant, bindings, if constexpr",
  mystery: "A function needs to return 'either a value or an error' — but there's no error type to throw and null is ambiguous. std::optional wraps 'maybe a value', std::variant wraps 'one of several types', and structured bindings unpack tuples cleanly. Modern C++ has tools for every 'maybe' and 'either'.",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-basics", "cpp-templates"],

  shortAnswer:
    "std::optional<T> represents a value that may not exist — has_value()/value(), no sentinel values needed. std::variant<Ts...> holds one of several types — visit to dispatch. Structured bindings (auto [a,b] = ...) unpack tuples/pairs/structs. if constexpr (C++17) discards branches at compile time for template code.",

  ideas: [
    { id: "optional", text: "std::optional<T> = value or nothing — has_value(), value(), no sentinel/nullptr ambiguity" },
    { id: "variant", text: "std::variant<Ts...> = one of several types — std::visit dispatches on active type" },
    { id: "structured-bindings", text: "auto [a,b,c] = tuple/pair/struct — unpack members without naming the aggregate" },
    { id: "if-constexpr", text: "if constexpr discards false branches at compile time — for template type-dependent code" },
    { id: "monostate", text: "std::monostate = empty state for variant — 'none of the above' option" },
  ],

  misconceptions: [
    {
      id: "optional-null",
      belief: "Use nullptr or -1 as 'no value' sentinel instead of optional",
      correction: "Sentinels are ambiguous — optional<T> explicitly models presence/absence, type-safe, no magic values.",
    },
    {
      id: "variant-inheritance",
      belief: "Use inheritance hierarchy instead of variant for type alternatives",
      correction: "variant is value-semantic, no pointers, no slicing, faster — prefer it for closed sets of types.",
    },
    {
      id: "if-constexpr-runtime",
      belief: "if constexpr is a runtime if",
      correction: "if constexpr discards the false branch at COMPILE time — the discarded code isn't instantiated (for templates).",
    },
  ],

  sections: [
    {
      id: "optional",
      title: "std::optional",
      simpler: "optional<T> is a box that might be empty — it either holds a T or nothing. No sentinel values, no nullptr ambiguity — just 'has value' or 'doesn't'.",
      blocks: [
        text("opt-1", `**std::optional<T>** models 'maybe a value':\n\n- \`std::optional<int> x;\` — empty\n- \`x = 42;\` — has value\n- \`x.has_value()\` / \`x.value()\` / \`*x\` — check/access\n- \`x.value_or(default)\` — value or fallback\n\nUse instead of sentinel values (-1, nullptr, empty string) — explicit, type-safe.`),
        { id: "opt-code", type: "code", lang: "cpp", runnable: false, source: `std::optional<int> find_index(const std::string& s, char c) {
  auto pos = s.find(c);
  if (pos == std::string::npos) return std::nullopt;  // no value
  return static_cast<int>(pos);
}

auto idx = find_index("hello", 'l');
if (idx) std::cout << *idx;  // has value
else std::cout << "not found";` },
        question("q-opt", "optional", "std::optional is preferred over sentinels because...", {
          explicit: "Explicit presence/absence — no magic values, type-safe",
          fast: "Faster",
          simple: "Simpler",
        }, "explicit", "optional<T> models 'maybe' explicitly — no ambiguity about what -1 or nullptr means.", { difficulty: 1 }),
        realCase("opt-case", "The index that meant two things", "A function returned -1 for 'not found' — but -1 was also a valid index in some contexts. Callers checked wrong, got wrong results.", "Sentinel value -1 ambiguous — valid index vs error conflated.", "Magic return value couldn't distinguish 'found at -1' from 'not found'.", "Switched to std::optional<int> — explicit has_value, no ambiguity."),
      ],
    },
    {
      id: "variant",
      title: "std::variant and std::visit",
      simpler: "variant<Ts...> holds ONE of several types — like a union but type-safe. std::visit applies a function to whichever type is active. monostate adds an 'empty' option.",
      blocks: [
        text("var-1", `**std::variant<Ts...>** holds one of several types:\n\n- \`std::variant<int, std::string, double> v = 42;\`\n- \`std::get<T>(v)\` — access active type (throws bad_variant_access if wrong)\n- \`v.index()\` — which type is active\n- \`std::visit(visitor, v)\` — apply function to active type\n\n**std::monostate** = empty state for variant — 'none of the above'.`),
        { id: "var-code", type: "code", lang: "cpp", runnable: false, source: `using Value = std::variant<std::monostate, int, std::string>;
Value v = "hello";

std::visit([](auto&& arg) {
  using T = std::decay_t<decltype(arg)>;
  if constexpr (std::is_same_v<T, int>) std::cout << "int: " << arg;
  else if constexpr (std::is_same_v<T, std::string>) std::cout << "str: " << arg;
  else std::cout << "empty";
}, v);` },
        question("q-var", "variant", "std::variant is preferred over inheritance for...", {
          closed: "Closed sets of types — value semantics, no pointers",
          open: "Open extension",
          polymorphic: "Runtime polymorphism",
        }, "closed", "variant is value-semantic — no heap, no slicing, faster than virtual hierarchies for fixed type sets.", { difficulty: 2 }),
        realCase("var-case", "The AST that used pointers", "An expression AST used inheritance + unique_ptr for node types — every node heap-allocated, virtual dispatch everywhere.", "Polymorphic hierarchy for fixed node types — unnecessary heap allocation and virtual calls.", "Inheritance chosen where variant would suffice — closed set of node types.", "Switched to std::variant — value semantics, no heap, faster traversal."),
      ],
    },
    {
      id: "bindings",
      title: "Structured bindings and if constexpr",
      simpler: "auto [a,b,c] = tuple unpacks members directly — no .first/.second or get<0>. if constexpr discards false branches at compile time — essential for template code that must compile for all types but only run for some.",
      blocks: [
        text("bind-1", `**Structured bindings** (C++17) unpack aggregates:\n\n\`auto [x, y] = point;\` — works for tuples, pairs, structs\n\`for (auto [k, v] : map)\` — iterate map entries directly\n\n**if constexpr** discards false branch at compile time:\n\n\`if constexpr (std::is_integral_v<T>) { ... } else { ... }\` — only the taken branch is instantiated.`),
        { id: "bind-code", type: "code", lang: "cpp", runnable: false, source: `std::map<std::string, int> m{{"a",1},{"b",2}};
for (auto [key, val] : m) {  // structured binding
  std::cout << key << ":" << val;
}

// if constexpr for templates:
template<class T>
void f(T v) {
  if constexpr (std::is_pointer_v<T>) {
    std::cout << *v;  // only instantiated for pointers
  } else {
    std::cout << v;
  }
}` },
        question("q-bind", "structured-bindings", "Structured bindings...", {
          unpack: "Unpack tuple/struct members without naming aggregate",
          copy: "Copy values",
          destruct: "Destruct",
        }, "unpack", "auto [a,b] = x — direct member access without .first or get<N>.", { difficulty: 1 }),
        realCase("bind-case", "The map iteration that was unreadable", "Iterating a map required iterator->first/->second everywhere — verbose and error-prone.", "No structured bindings — manual member access.", "Pre-C++17 style or unfamiliarity with bindings.", "auto [k,v] : map — clean, readable, less error-prone."),
      ],
    },
    {
      id: "combining",
      title: "Combining modern idioms",
      simpler: "optional + variant + bindings + if constexpr form the modern C++ toolkit — type-safe alternatives to sentinels, unions, and runtime ifs. Use them together for expressive, safe code.",
      blocks: [
        text("comb-1", `**Modern idiom patterns**:\n\n- \`optional<vector<T>>\` — maybe a list\n- \`variant<monostate, T1, T2>\` — maybe one of types\n- \`if constexpr\` — compile-time branching in templates\n- Structured bindings — clean unpacking\n\nThese replace: sentinel values, tagged unions, runtime type checks — all type-safe, zero-cost.`),
        { id: "comb-code", type: "code", lang: "cpp", runnable: false, source: `using Result = std::variant<std::monostate, int, std::string>;

std::optional<Result> maybe_result() {
  if (fail) return std::nullopt;   // no result
  return Result{42};               // has result
}

if (auto r = maybe_result()) {     // optional check
  std::visit([](auto&& v){ ... }, *r);  // variant dispatch` },
        question("q-comb", "if-constexpr", "if constexpr is essential for...", {
          templates: "Template code — discards false branch at compile time",
          runtime: "Runtime branching",
          speed: "Speed",
        }, "templates", "Without if constexpr, both branches must compile — impossible for type-dependent code.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::optional for maybe-a-value — replaces sentinels",
      "std::variant for closed type alternatives — value semantics",
      "std::visit for type dispatch on variants",
      "Structured bindings for tuples/pairs/map iteration",
      "if constexpr for compile-time branching in templates",
      "std::monostate for variant 'empty' state",
    ],
    avoid: [
      "Sentinel values (-1, nullptr) — use optional",
      "Inheritance for closed type sets — use variant",
      "Runtime if for type checks in templates — use if constexpr",
      "std::get without checking — throws on wrong type",
      "variant for open/extensible hierarchies — use polymorphism",
    ],
  },

  explain: {
    prompt: "Explain modern C++ idioms: optional, variant/visit, structured bindings, if constexpr — what each replaces and when to use them.",
    modelAnswer: "std::optional<T> models maybe-a-value — replaces sentinel values (-1, nullptr) with explicit has_value. std::variant<Ts...> holds one of several types — value-semantic alternative to inheritance for closed type sets; std::visit dispatches on active type; monostate adds empty state. Structured bindings (auto [a,b]) unpack tuples/pairs/structs — cleaner than .first/get<N>. if constexpr discards false branches at compile time — essential for template type-dependent code where both branches must compile but only one runs.",
  },

  reviewQuestions: [
    reviewQuestion("r-opt", "optional", "optional replaces...", { sentinel: "Sentinel values", ptr: "Pointers", all: "Everything" }, "sentinel", "Explicit presence vs magic values."),
    reviewQuestion("r-var", "variant", "variant preferred over inheritance for...", { closed: "Closed type sets — value semantics", open: "Open sets", polymorphic: "Polymorphism" }, "closed", "No heap, no slicing, faster."),
    reviewQuestion("r-visit", "variant", "std::visit...", { dispatch: "Applies function to active type", copy: "Copies", check: "Checks" }, "dispatch", "Type-safe variant dispatch."),
    reviewQuestion("r-bind", "structured-bindings", "auto [a,b] = ...", { unpack: "Unpacks aggregate members", copy: "Copies", destruct: "Destructs" }, "unpack", "Direct member access."),
    reviewQuestion("r-ifc", "if-constexpr", "if constexpr...", { compile: "Discards false branch at compile time", runtime: "Runtime if", speed: "Speed" }, "compile", "Only taken branch instantiated."),
    reviewQuestion("r-mono", "monostate", "monostate provides...", { empty: "Empty state for variant", init: "Init", null: "Null" }, "empty", "'None of the above' option."),
  ],

  summary: [
    "optional<T> = maybe-a-value, replaces sentinels",
    "variant<Ts...> = one-of-several, value-semantic",
    "visit = type-safe dispatch on variant",
    "Structured bindings = clean tuple/struct unpacking",
    "if constexpr = compile-time branch discarding",
    "Modern idioms = type-safe, zero-cost alternatives",
  ],

  sources: [
    { label: "cppreference: optional", url: "https://en.cppreference.com/w/cpp/utility/optional" },
    { label: "cppreference: variant", url: "https://en.cppreference.com/w/cpp/utility/variant" },
    { label: "cppreference: Structured bindings", url: "https://en.cppreference.com/w/cpp/language/structured_binding" },
    { label: "cppreference: if constexpr", url: "https://en.cppreference.com/w/cpp/language/if" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
  ],
};
