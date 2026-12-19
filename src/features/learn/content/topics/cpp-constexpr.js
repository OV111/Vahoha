// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-constexpr",
  title: "C++ compile-time computation",
  mystery: "A Fibonacci function that computes fib(40) in 0.3 seconds instead of 30 seconds — same algorithm, same result. The only difference: the compiler ran it before your program started, not while it ran. How?",
  minutes: 30,
  lang: "cpp",
  requires: ["cpp-templates", "cpp-concepts"],

  shortAnswer:
    "constexpr functions can be evaluated at compile time when arguments are constant expressions — the compiler runs them during compilation and embeds the result. consteval forces compile-time evaluation; constinit ensures constant initialization. static_assert validates conditions at compile time. This enables compile-time computation, type-level programming, and zero-cost abstractions.",

  ideas: [
    { id: "constexpr-func", text: "constexpr functions evaluate at compile time for constant args — result embedded in binary" },
    { id: "consteval", text: "consteval forces compile-time evaluation — function MUST be constexpr-evaluable" },
    { id: "constinit", text: "constinit ensures constant initialization — catches dynamic init order issues" },
    { id: "static-assert", text: "static_assert validates conditions at compile time — compile error if false" },
    { id: "cte", text: "Constant expressions: literals, constexpr calls, const integral types — usable in array sizes, template args" },
  ],

  misconceptions: [
    {
      id: "constexpr-runtime",
      belief: "constexpr functions always run at compile time",
      correction: "constexpr functions run at compile time ONLY for constant-expression arguments — otherwise they run normally at runtime.",
    },
    {
      id: "consteval-same",
      belief: "consteval is the same as constexpr",
      correction: "consteval FORCES compile-time evaluation — constexpr allows it but doesn't require it.",
    },
    {
      id: "static-assert-runtime",
      belief: "static_assert checks at runtime",
      correction: "static_assert is evaluated at compile time — failure is a compile error, not runtime assert.",
    },
  ],

  sections: [
    {
      id: "constexpr",
      title: "constexpr functions",
      simpler: "constexpr marks a function as 'can run at compile time'. If you call it with compile-time constants, the compiler computes the result before your program runs — zero runtime cost.",
      blocks: [
        text("cf-1", `**constexpr functions** evaluate at compile time when args are constant expressions:\n\n\`constexpr int sqr(int n) { return n * n; }\`\n\`constexpr int x = sqr(5);  // = 25 at compile time\`\n\nIf args aren't constant, it runs at runtime — constexpr is 'can be', not 'must be'. Rules: single return (pre-C++14), no static/thread_local, limited constructs (C++14+ relaxed).`),
        { id: "cf-code", type: "code", lang: "cpp", runnable: false, source: `constexpr int fib(int n) {
  return n <= 1 ? n : fib(n-1) + fib(n-2);
}
constexpr int F40 = fib(40);  // computed at COMPILE time
// Runtime: 0 seconds — already in binary` },
        question("q-cf", "constexpr-func", "constexpr function with constant args...", {
          compile: "Evaluates at compile time — result embedded in binary",
          runtime: "Always runs at runtime",
          both: "Both equally",
        }, "compile", "Constant args → compile-time evaluation. Non-constant → runtime fallback.", { difficulty: 1 }),
        realCase("cf-case", "The lookup table that wasn't needed", "A crypto library computed SHA-256 round constants at runtime on every startup — thousands of constexpr-able computations.", "Constants computed at runtime — wasted startup time, could have been compile-time.", "Runtime computation of values that never change.", "Marked functions constexpr — constants embedded in binary, zero startup cost."),
      ],
    },
    {
      id: "consteval-init",
      title: "consteval, constinit, static_assert",
      simpler: "consteval FORCES compile-time (unlike constexpr which allows it). constinit ensures a variable is constant-initialized (catches static init order bugs). static_assert is compile-time assert — fails the build if condition is false.",
      blocks: [
        text("ci-1", `**consteval** — must be compile-time:\n\`consteval int f() { ... }\` — error if not constexpr-evaluable.\n\n**constinit** — constant initialization:\n\`constinit int x = f();\` — ensures dynamic init doesn't happen (order-safe).\n\n**static_assert** — compile-time check:\n\`static_assert(sizeof(int) == 4);\` — compile error if false.`),
        { id: "ci-code", type: "code", lang: "cpp", runnable: false, source: `consteval int sqr(int n) { return n * n; }
// int x = sqr(5);  // ERROR — not constant expression context
constexpr int y = sqr(5);  // OK

constinit std::string s = "init";  // constant init guaranteed
static_assert(sizeof(void*) >= 4);` },
        question("q-ce", "consteval", "consteval differs from constexpr by...", {
          force: "FORCES compile-time — constexpr only allows it",
          same: "Same thing",
          faster: "Faster",
        }, "force", "consteval = must be constexpr-evaluable; constexpr = can be, runtime fallback OK.", { difficulty: 2 }),
        realCase("ci-case", "The init-order fiasco", "A global object's constructor depended on another global that wasn't initialized yet — static init order fiasco, worked on one compiler, crashed on another.", "Dynamic initialization order across TUs is unspecified — globals initialized in arbitrary order.", "Global objects with dynamic initializers depending on each other's state.", "constinit ensured constant initialization — no dynamic init order dependency."),
      ],
    },
    {
      id: "uses",
      title: "Compile-time computation patterns",
      simpler: "constexpr enables: compile-time math (factorials, fibonacci), type-level programming, static_assert validation, and zero-cost abstractions. The compiler becomes your calculator.",
      blocks: [
        text("use-1", `**Compile-time computation** uses:\n\n- Math: factorials, fibonacci, primality — computed before runtime\n- Type traits: \`std::is_same_v\`, \`std::enable_if\` — type-level logic\n- Validation: \`static_assert\` on sizes, alignments, constraints\n- Lookup tables: constexpr-generated arrays embedded in binary\n\nC++20 constexpr allows loops, locals, try/catch — much more powerful than early constexpr.`),
        { id: "use-code", type: "code", lang: "cpp", runnable: false, source: `constexpr int factorial(int n) {
  int r = 1;
  for (int i = 2; i <= n; ++i) r *= i;  // loops OK in C++14+
  return r;
}
constexpr int F10 = factorial(10);  // 3628800 at compile time

static_assert(factorial(5) == 120);` },
        question("q-use", "cte", "Constant expressions can be used in...", {
          sizes: "Array sizes, template args, case labels, static_assert",
          runtime: "Runtime only",
          vars: "Variable initializers only",
        }, "sizes", "Constant expressions are usable anywhere a compile-time constant is required.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "constexpr for functions that CAN run at compile time",
      "consteval when compile-time is REQUIRED",
      "constinit for globals that must be constant-initialized",
      "static_assert for compile-time validation",
      "Compile-time lookup tables and math",
      "Type-level programming with constexpr + templates",
    ],
    avoid: [
      "constexpr expecting runtime args to be compile-time",
      "consteval when runtime fallback is acceptable",
      "Dynamic init for globals — use constinit",
      "static_assert for runtime conditions — use assert",
      "Assuming constexpr always runs at compile time",
    ],
  },

  explain: {
    prompt: "Explain constexpr, consteval, constinit, and static_assert: how compile-time computation works and when to use each.",
    modelAnswer: "constexpr functions evaluate at compile time for constant-expression arguments — result embedded in binary, zero runtime cost. consteval FORCES compile-time evaluation (no runtime fallback); constexpr allows but doesn't require it. constinit ensures constant initialization of variables — prevents static init order issues. static_assert validates conditions at compile time — compile error if false. Constant expressions usable in array sizes, template args, case labels. C++14+ relaxed constexpr allows loops and locals. Use for compile-time math, lookup tables, type traits, and validation.",
  },

  reviewQuestions: [
    reviewQuestion("r-cf", "constexpr-func", "constexpr with constant args...", { compile: "Compile-time evaluation", runtime: "Runtime", both: "Both" }, "compile", "Embedded in binary."),
    reviewQuestion("r-ce", "consteval", "consteval forces...", { compile: "Compile-time evaluation required", runtime: "Runtime", optional: "Optional" }, "compile", "Must be constexpr-evaluable."),
    reviewQuestion("r-ci", "constinit", "constinit ensures...", { constant: "Constant initialization — no dynamic init", dynamic: "Dynamic init", runtime: "Runtime" }, "constant", "Prevents init-order bugs."),
    reviewQuestion("r-sa", "static-assert", "static_assert...", { compile: "Compile-time check — error if false", runtime: "Runtime", optional: "Optional" }, "compile", "Build fails on false condition."),
    reviewQuestion("r-use", "cte", "Constant expressions usable in...", { sizes: "Array sizes, template args", runtime: "Runtime only", vars: "Vars only" }, "sizes", "Any compile-time constant context."),
  ],

  summary: [
    "constexpr = can evaluate at compile time for constant args",
    "consteval = MUST evaluate at compile time",
    "constinit = constant initialization guaranteed",
    "static_assert = compile-time validation",
    "Constant expressions: array sizes, template args, case labels",
    "C++14+ allows loops/locals in constexpr",
  ],

  sources: [
    { label: "cppreference: constexpr", url: "https://en.cppreference.com/w/cpp/language/constexpr" },
    { label: "cppreference: consteval", url: "https://en.cppreference.com/w/cpp/language/consteval" },
    { label: "cppreference: static_assert", url: "https://en.cppreference.com/w/cpp/language/static_assert" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
