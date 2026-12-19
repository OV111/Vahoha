// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-concepts",
  title: "C++ concepts and constraints",
  mystery: "A template exploded with 500 lines of errors for the wrong type — pointing inside std::vector, not the caller. Concepts constrain templates upfront for one clean error.",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-templates", "cpp-type-traits"],

  shortAnswer:
    "Concepts (C++20) name constraints on template parameters — `template<std::integral T>` only accepts integer types. requires clauses add finer conditions; requires expressions test validity of expressions. Concepts replace SFINAE with readable, composable constraints and produce clean errors at the call site instead of template instantiation explosions.",

  ideas: [
    { id: "requires-clause", text: "requires clause constrains template params — template<std::integral T> or requires std::integral<T>" },
    { id: "standard-concepts", text: "Standard concepts: integral, floating_point, same_as, convertible_to, totally_ordered, invocable, etc." },
    { id: "requires-expr", text: "requires expression tests if code is valid — requires(T t) { t + t; } checks expression validity" },
    { id: "concept-def", text: "concept Name = constraint-expression — named reusable constraint, composable with && || !" },
    { id: "vs-sfinae", text: "Concepts replace SFINAE — clearer errors, better diagnostics, composable constraints" },
  ],

  misconceptions: [
    {
      id: "concepts-runtime",
      belief: "Concepts check types at runtime",
      correction: "Concepts are compile-time constraints — they restrict which types a template accepts during overload resolution.",
    },
    {
      id: "sfinae-better",
      belief: "SFINAE gives better error messages than concepts",
      correction: "Concepts produce MUCH better errors — SFINAE failures are notoriously cryptic ('no matching function' with 500 lines of candidates).",
    },
    {
      id: "concepts-optional",
      belief: "Concepts are optional sugar — templates work fine without them",
      correction: "Concepts aren't required but dramatically improve error messages and constraint checking — modern C++ code should use them.",
    },
  ],

  sections: [
    {
      id: "requires",
      title: "requires clauses and expressions",
      simpler: "requires is like a 'bouncer' for templates — it checks if a type meets conditions before allowing instantiation. `requires std::integral<T>` means 'T must be an integer type'. Failing gives one clean error, not a template explosion.",
      blocks: [
        text("req-1", `**requires clause** constrains template parameters:\n\n\`template<std::integral T> void f(T)\` — T must satisfy std::integral.\n\n**requires expression** tests validity:\n\`requires(T t) { t + t; }\` — checks if \`t + t\` compiles.\n\n**Named concept**: \`concept Addable = requires(T a, T b) { a + b; };\` — reusable constraint.`),
        { id: "req-code", type: "code", lang: "cpp", runnable: false, source: `template<std::integral T>
void print_int(T v) { std::cout << v; }

print_int(42);          // OK — int is integral
// print_int(3.14);     // ERROR: double doesn't satisfy std::integral
// Clean error: 'constraints not satisfied'

// requires expression:
template<class T>
concept Addable = requires(T a, T b) { a + b; };` },
        question("q-req", "requires-clause", "requires clause does...", {
          constrain: "Constrains template params at compile time — clean errors",
          runtime: "Runtime check",
          optional: "Nothing",
        }, "constrain", "Compile-time constraint — failing gives one clear error instead of template instantiation explosion.", { difficulty: 2 }),
        realCase("req-case", "The template error that took hours", "A generic function accepted any type but only worked for arithmetic — passing a string produced 500 lines of template instantiation errors pointing inside std::vector internals.", "Unconstrained template — invalid types discovered deep in instantiation, not at call site.", "No constraints on template parameter — compiler tried to instantiate with wrong type.", "Added requires std::integral<T> — one clean error: 'constraints not satisfied'."),
      ],
    },
    {
      id: "standard",
      title: "Standard concepts",
      simpler: "C++20 ships with standard concepts covering common constraints — integral, floating_point, same_as, convertible_to, invocable, totally_ordered. Use them instead of reinventing SFINAE checks.",
      blocks: [
        text("std-1", `**Standard concepts** (C++20):\n\n- Type categories: \`integral\`, \`floating_point\`, \`signed_integral\`, \`unsigned_integral\`\n- Relations: \`same_as\`, \`convertible_to\`, \`common_reference_with\`\n- Ordering: \`totally_ordered\`, \`equality_comparable\`\n- Invocable: \`invocable\`, \`regular_invocable\`, \`predicate\`\n- Ranges: \`input_range\`, \`forward_range\`, \`random_access_range\`\n\nUse \`std::\` prefix — they're in \`<concepts>\` header.`),
        { id: "std-code", type: "code", lang: "cpp", runnable: false, source: `template<std::totally_ordered T>
T max_val(T a, T b) { return a < b ? b : a; }

max_val(1, 2);            // OK — int is totally_ordered
max_val(1.5, 2.5);        // OK
// max_val(vec1, vec2);   // ERROR — vector isn't totally_ordered` },
        question("q-std", "standard-concepts", "std::totally_ordered requires...", {
          order: "Type supports <, <=, >, >= consistently",
          eq: "Type supports ==",
          any: "Any type",
        }, "order", "totally_ordered = full ordering operators — needed for sort, max, etc.", { difficulty: 2 }),
      ],
    },
    {
      id: "custom",
      title: "Custom concepts and composition",
      simpler: "Define your own concepts for domain-specific constraints — 'sortable', 'has_name', 'json_serializable'. Compose them with && || ! like boolean logic.",
      blocks: [
        text("cust-1", `**Custom concepts** name domain constraints:\n\n\`concept Sortable = requires(T a, T b) { a < b; };\`\n\`concept HasName = requires(T t) { t.name; };\`\n\n**Composition**: \`concept Numeric = std::integral<T> || std::floating_point<T>;\` — combine with && || !`),
        { id: "cust-code", type: "code", lang: "cpp", runnable: false, source: `template<class T>
concept Sortable = requires(T a, T b) { a < b; } && requires(T a, T b) { a = b; };

template<Sortable T>
void my_sort(std::vector<T>& v) { std::sort(v.begin(), v.end()); }

// Only accepts types that are sortable` },
        question("q-cust", "concept-def", "Custom concepts enable...", {
          domain: "Named domain constraints — reusable, composable, self-documenting",
          speed: "Faster code",
          runtime: "Runtime checks",
        }, "domain", "concept Name = constraint — gives meaningful names to complex requirements, composable with boolean ops.", { difficulty: 2 }),
        realCase("cust-case", "The 'numeric' that wasn't", "A template accepted 'arithmetic types' via SFINAE — but the check was wrong, allowing types that compiled but behaved incorrectly.", "Hand-rolled SFINAE checks are error-prone and unreadable.", "Complex enable_if expressions that didn't capture the real constraint.", "concept Numeric = integral || floating_point — clear, correct, reusable."),
      ],
    },
    {
      id: "vs-sfinae",
      title: "Concepts vs SFINAE",
      simpler: "SFINAE (Substitution Failure Is Not An Error) was the pre-C++20 way — enable_if on template params. It works but produces cryptic errors and doesn't compose well. Concepts are the modern replacement — clearer, better errors, composable.",
      blocks: [
        text("sf-1", `**SFINAE** (pre-C++20): \`template<class T, std::enable_if_t<cond, int> = 0>\` — if cond fails, template is removed from overload set. Works but:\n\n- Cryptic errors ('no matching function' + 500 lines)\n- Hard to read/compose\n- Doesn't constrain — just removes\n\n**Concepts** (C++20): \`template<std::integral T>\` — explicit constraint, clean error at call site, composable.`),
        { id: "sf-code", type: "code", lang: "cpp", runnable: false, source: `// SFINAE (old way):
template<class T, typename std::enable_if<std::is_integral_v<T>,int>::type = 0>
void f(T);

// Concepts (C++20):
template<std::integral T>
void f(T);  // same constraint, readable, better errors` },
        question("q-vs", "vs-sfinae", "Concepts improve on SFINAE by...", {
          errors: "Clean call-site errors instead of template explosions",
          speed: "Faster compilation",
          features: "New features",
        }, "errors", "Concepts name constraints explicitly — compiler reports 'constraints not satisfied' not 500 lines of candidates.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Concepts for ALL template constraints — replace SFINAE",
      "Standard concepts first — integral, floating_point, same_as, invocable",
      "Custom concepts for domain constraints — Sortable, HasName",
      "requires expressions to test expression validity",
      "Compose concepts with && || ! for complex constraints",
      "Constrained auto in abbreviated templates (C++20)",
    ],
    avoid: [
      "SFINAE/enable_if in new code — concepts are strictly better",
      "Unconstrained templates — accept anything, fail deep",
      "Concepts for runtime checks — they're compile-time only",
      "Over-constraining — be precise, not restrictive",
      "Ignoring standard concepts — don't reinvent",
    ],
  },

  explain: {
    prompt: "Explain C++ concepts: requires clauses, standard and custom concepts, requires expressions, and how they replace SFINAE.",
    modelAnswer: "Concepts (C++20) name compile-time constraints on template parameters. requires clauses (template<std::integral T>) restrict accepted types; requires expressions test expression validity (requires(T t) { t + t; }); custom concepts (concept Sortable = ...) give domain-specific names, composable with && || !. Standard concepts cover integral, floating_point, same_as, convertible_to, totally_ordered, invocable, ranges. Concepts replace SFINAE/enable_if — produce clean call-site errors instead of template instantiation explosions, and are more readable and composable.",
  },

  reviewQuestions: [
    reviewQuestion("r-req", "requires-clause", "requires clause...", { constrain: "Compile-time template constraint", runtime: "Runtime", optional: "Nothing" }, "constrain", "Clean constraint errors."),
    reviewQuestion("r-std", "standard-concepts", "std::integral accepts...", { ints: "Integer types only", floats: "Floats", all: "All types" }, "ints", "Built-in integer types."),
    reviewQuestion("r-cust", "concept-def", "Custom concepts provide...", { domain: "Named domain constraints", speed: "Speed", runtime: "Runtime" }, "domain", "Reusable, composable, self-documenting."),
    reviewQuestion("r-sfinae", "vs-sfinae", "Concepts beat SFINAE because...", { errors: "Clean errors vs cryptic template failures", speed: "Faster", features: "Features" }, "errors", "Explicit constraints, not enable_if hacks."),
    reviewQuestion("r-expr", "requires-expr", "requires(T t) { t + t; } tests...", { valid: "Whether expression compiles", runtime: "Runtime", type: "Type" }, "valid", "Expression validity check."),
    reviewQuestion("r-compose", "concept-def", "Concepts compose with...", { bool: "&& || ! like booleans", plus: "+", pipe: "|" }, "bool", "Logical operators on constraints."),
  ],

  summary: [
    "Concepts = named compile-time constraints on templates",
    "requires clause restricts template params — clean errors",
    "Standard concepts: integral, floating_point, invocable...",
    "Custom concepts for domain constraints — composable",
    "Requires expressions test expression validity",
    "Replace SFINAE — better errors, more readable",
  ],

  sources: [
    { label: "cppreference: Concepts", url: "https://en.cppreference.com/w/cpp/language/constraints" },
    { label: "cppreference: std::integral", url: "https://en.cppreference.com/w/cpp/concepts/integral" },
    { label: "cppreference: requires", url: "https://en.cppreference.com/w/cpp/language/requires" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
