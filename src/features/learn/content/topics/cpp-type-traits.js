// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-type-traits",
  title: "C++ type traits and fold expressions",
  mystery: "A template needs to behave differently for pointers vs values, integers vs floats — at compile time, with zero runtime cost. std::is_pointer<T>::value answers 'is T a pointer?' during compilation. How does the compiler 'know' the type's properties?",
  minutes: 30,
  lang: "cpp",
  requires: ["cpp-templates", "cpp-concepts"],

  shortAnswer:
    "Type traits (std::is_*, std::enable_if, std::conditional) inspect and transform types at compile time — is_integral_v<T>, is_pointer_v<T>, decay_t<T>. Fold expressions ((args + ...), (f(args), ...)) combine parameter packs into single expressions. Together they enable compile-time type dispatch, SFINAE replacement, and generic algorithms.",

  ideas: [
    { id: "type-traits", text: "std::is_* traits inspect types: is_integral_v, is_pointer_v, is_same_v, is_convertible_v — compile-time booleans" },
    { id: "enable-if", text: "std::enable_if_t<cond, T> — SFINAE helper: yields T if cond true, substitution failure otherwise" },
    { id: "decay", text: "std::decay_t removes cv/ref and array/function-to-pointer decay — normalize types" },
    { id: "fold-expr", text: "Fold expressions combine packs: (args + ...) sums, (f(args), ...) applies, (args || ...) any-true" },
    { id: "conditional", text: "std::conditional_t<B, T, F> — compile-time type selection: T if B true else F" },
  ],

  misconceptions: [
    {
      id: "traits-runtime",
      belief: "Type traits check types at runtime",
      correction: "Type traits are compile-time — ::value is a constexpr bool resolved during compilation, zero runtime cost.",
    },
    {
      id: "enable-if-concepts",
      belief: "enable_if is still the best way to constrain templates",
      correction: "Concepts (C++20) are the modern replacement — enable_if is legacy SFINAE, harder to read and worse errors.",
    },
    {
      id: "fold-syntax",
      belief: "Fold expressions are just shorthand for loops",
      correction: "Folds expand at compile time into a single expression — no loop, no iteration, just operator application.",
    },
  ],

  sections: [
    {
      id: "traits",
      title: "Type traits: inspecting types at compile time",
      simpler: "Type traits are compile-time questions about types: 'is T an integer?' 'is T a pointer?' 'is T convertible to U?' The answers are constexpr bools — the compiler knows them before your program runs.",
      blocks: [
        text("tt-1", `**Type traits** inspect types at compile time:\n\n- \`std::is_integral_v<T>\` — is T an integer type?\n- \`std::is_pointer_v<T>\` — is T a pointer?\n- \`std::is_same_v<T, U>\` — are T and U identical?\n- \`std::is_convertible_v<From, To>\` — can From convert to To?\n- \`std::decay_t<T>\` — remove cv/ref, normalize\n\nAll produce constexpr values — usable in if constexpr, static_assert, template args.`),
        { id: "tt-code", type: "code", lang: "cpp", runnable: false, source: `template<class T>
void describe() {
  if constexpr (std::is_pointer_v<T>) {
    std::cout << "pointer";
  } else if constexpr (std::is_integral_v<T>) {
    std::cout << "integer";
  }
}

static_assert(std::is_same_v<int, int>);
static_assert(!std::is_pointer_v<int>);` },
        question("q-tt", "type-traits", "std::is_integral_v<int> evaluates to...", {
          true: "true — constexpr bool at compile time",
          runtime: "Runtime check",
          error: "Error",
        }, "true", "Type traits produce compile-time constants — zero runtime cost.", { difficulty: 1 }),
        realCase("tt-case", "The serializer that handled everything wrong", "A JSON serializer had one code path for all types — pointers serialized as integers, strings as arrays, custom types crashed.", "No type inspection — single path couldn't handle type differences.", "Runtime type handling instead of compile-time trait dispatch.", "if constexpr with type traits — each type gets correct serialization at compile time."),
      ],
    },
    {
      id: "enable-decay",
      title: "enable_if, conditional, and decay",
      simpler: "enable_if is the old SFINAE trick — 'only enable this overload if condition holds'. conditional picks a type at compile time. decay normalizes types (removes references, const, converts arrays to pointers).",
      blocks: [
        text("ed-1", `**std::enable_if_t<cond, T>** — yields T if cond true, else substitution failure (removes overload). Legacy SFINAE — prefer concepts.\n\n**std::conditional_t<B, T, F>** — compile-time type selection: T if B else F.\n\n**std::decay_t<T>** — removes cv-qualifiers and references, converts arrays/functions to pointers — 'what's the 'plain' version of this type'.`),
        { id: "ed-code", type: "code", lang: "cpp", runnable: false, source: `// enable_if (legacy — prefer concepts):
template<class T, std::enable_if_t<std::is_integral_v<T>, int> = 0>
void f(T);  // only for integral

// conditional:
using NumOrPtr = std::conditional_t<std::is_pointer_v<T>, T, T*>;

// decay:
std::decay_t<const int&> → int` },
        question("q-ed", "enable-if", "std::decay_t removes...", {
          cvref: "cv-qualifiers and references — normalizes type",
          const: "Only const",
          ref: "Only references",
        }, "cvref", "Decay gives the 'plain' type — strips const/volatile/ref, array→pointer decay.", { difficulty: 2 }),
        realCase("ed-case", "The function that took everything except what it needed", "A template function accepted any type but only worked for arithmetic — strings compiled but produced garbage at runtime.", "No constraint — invalid types passed compilation, failed at runtime.", "Unconstrained template parameter — no type checking.", "enable_if or concepts constrained to arithmetic types — invalid types rejected at compile time."),
      ],
    },
    {
      id: "folds",
      title: "Fold expressions and parameter packs",
      simpler: "Fold expressions combine parameter packs into single expressions — (args + ...) sums all args, (f(args), ...) calls f on each, (args || ...) checks if any is true. Compile-time expansion, no loops.",
      blocks: [
        text("fold-1", `**Fold expressions** reduce parameter packs:\n\n- \`(args + ...)\` — sum all (binary right fold)\n- \`(init + ... + args)\` — sum with init (binary left fold)\n- \`(f(args), ...)\` — comma fold: apply f to each\n- \`(args || ...)\` — any true? (unary right fold)\n- \`(pred(args) && ...)\` — all satisfy pred?\n\nUnary folds need identity elements; binary folds take init value.`),
        { id: "fold-code", type: "code", lang: "cpp", runnable: false, source: `template<class... Args>
auto sum(Args... args) { return (args + ...); }  // (0 + args + ...)

sum(1, 2, 3);   // = 6
sum(1.5, 2.5);  // = 4.0

template<class... Args>
void print_all(Args... args) { (std::cout << ... << args); }` },
        question("q-fold", "fold-expr", "(args + ...) expands to...", {
          sum: "args[0] + args[1] + ... + args[n] — single expression",
          loop: "A for loop",
          vector: "Vector sum",
        }, "sum", "Fold expands pack into binary operator chain — compile-time, no loop.", { difficulty: 2 }),
        realCase("fold-case", "The logger that took any arguments", "A logging function needed to accept any number of mixed-type arguments — printf-style but type-safe.", "No way to express 'any types, any count' without variadic templates + folds.", "Fixed signatures can't handle arbitrary arity/types.", "Variadic template + fold expression — one function handles all cases."),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Type traits for compile-time type inspection",
      "if constexpr for type-dependent code paths",
      "std::decay_t to normalize template parameters",
      "Fold expressions for parameter pack operations",
      "enable_if only in legacy code — prefer concepts",
      "static_assert with traits for compile-time validation",
    ],
    avoid: [
      "enable_if in new code — use concepts instead",
      "Runtime type checks when traits can do it at compile time",
      "Manual type lists — use trait composition",
      "Assuming traits work at runtime — they're constexpr",
      "Over-complicated trait hierarchies — keep it simple",
    ],
  },

  explain: {
    prompt: "Explain type traits, enable_if/conditional/decay, and fold expressions: compile-time type inspection and parameter pack operations.",
    modelAnswer: "Type traits (std::is_*) inspect types at compile time producing constexpr bools — is_integral_v, is_pointer_v, is_same_v, is_convertible_v. enable_if_t is legacy SFINAE (prefer concepts); conditional_t selects types at compile time; decay_t normalizes (strips cv/ref). Fold expressions ((args + ...), (f(args), ...), (args || ...)) combine parameter packs into single expressions at compile time — no loops. Used with if constexpr for type-dependent paths and static_assert for validation.",
  },

  reviewQuestions: [
    reviewQuestion("r-tt", "type-traits", "is_integral_v<int> = ...", { true: "true — compile-time", runtime: "Runtime", error: "Error" }, "true", "constexpr bool."),
    reviewQuestion("r-decay", "enable-if", "decay_t removes...", { cvref: "cv + references", const: "Const only", ref: "Ref only" }, "cvref", "Normalizes to plain type."),
    reviewQuestion("r-fold", "fold-expr", "(args + ...) = ...", { sum: "Folded sum expression", loop: "Loop", vector: "Vector" }, "sum", "Compile-time operator chain."),
    reviewQuestion("r-const", "conditional", "conditional_t<B,T,F> picks...", { t: "T if B true else F", always: "Always T", runtime: "Runtime" }, "t", "Compile-time type selection."),
    reviewQuestion("r-eif", "enable-if", "enable_if is...", { legacy: "Legacy SFINAE — prefer concepts", modern: "Modern way", required: "Required" }, "legacy", "Pre-C++20 constraint mechanism."),
  ],

  summary: [
    "Type traits = compile-time type questions (is_*, constexpr)",
    "enable_if = legacy SFINAE; prefer concepts",
    "conditional_t = compile-time type selection",
    "decay_t = normalize types (strip cv/ref)",
    "Fold expressions = compile-time pack operations",
    "Use with if constexpr and static_assert",
  ],

  sources: [
    { label: "cppreference: Type traits", url: "https://en.cppreference.com/w/cpp/types" },
    { label: "cppreference: Fold expressions", url: "https://en.cppreference.com/w/cpp/language/fold" },
    { label: "cppreference: std::decay", url: "https://en.cppreference.com/w/cpp/types/decay" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
