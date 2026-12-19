// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-compile-time",
  title: "Compile-time C++: constexpr, concepts and metaprogramming",
  mystery: "A constexpr function computed a table of 1000 values — and the compiled binary contained zero loops for it. The 'computation' never ran. The values were baked in as constants. What did the compiler actually do?",
  minutes: 55,
  lang: "cpp",
  requires: ["cpp-templates"],

  shortAnswer:
    "constexpr functions/variables evaluate at compile time when inputs are constant — results bake into the binary. consteval forces compile-time eval; constinit forces static init. Concepts and requires clauses constrain templates with readable errors, replacing SFINAE. Type traits inspect types at compile time; static_assert fails the build on false conditions; fold expressions iterate parameter packs. Together they move work from runtime to compile time.",

  ideas: [
    { id: "constexpr-eval", text: "constexpr functions can run at compile time when args are constant — result becomes a compile-time constant; same function works at runtime too" },
    { id: "consteval-constinit", text: "consteval forces compile-time evaluation; constinit forces static (non-dynamic) initialization — both prevent runtime surprises" },
    { id: "concepts-requires", text: "Concepts name requirements on types; requires clauses add complex constraints — readable errors replace SFINAE dumps" },
    { id: "type-traits", text: "<type_traits> lets templates ask questions about types: is_same, is_integral, enable_if — compile-time type inspection" },
    { id: "static-assert", text: "static_assert checks a condition at compile time — fails the build if false, documents intent" },
    { id: "fold-exprs", text: "Fold expressions expand parameter packs into single expressions — compile-time iteration over types/values" },
  ],

  misconceptions: [
    {
      id: "constexpr-runtime",
      belief: "constexpr functions always run at compile time",
      correction: "constexpr means 'can be evaluated at compile time' — if args aren't constant, it runs at runtime like a normal function. consteval is the one that forces compile-time.",
    },
    {
      id: "metaprogramming-slow",
      belief: "Compile-time computation is slower than runtime",
      correction: "Compile-time computation moves work from runtime to compile time — the binary gets faster (constants baked in), compilation gets slower. For real programs it's almost always a win.",
    },
    {
      id: "sfinae-concepts",
      belief: "Concepts and SFINAE are interchangeable",
      correction: "Concepts are the modern replacement — named, readable constraints checked at the call site. SFINAE works through substitution failure, producing cryptic errors deep in template code.",
    },
    {
      id: "traits-runtime",
      belief: "Type traits do runtime type checking",
      correction: "Type traits are compile-time constants — std::is_same_v<T,U> is a bool known at compile time, usable in static_assert and template logic.",
    },
    {
      id: "constexpr-everything",
      belief: "Mark everything constexpr for max performance",
      correction: "constexpr constrains what the function can do — no I/O, no allocation (pre-C++20), limited control flow. Use it where compile-time evaluation is possible and useful, not everywhere.",
    },
  ],

  sections: [
    {
      id: "constexpr",
      title: "constexpr evaluation",
      simpler:
        "constexpr is a promise: 'this can be computed at compile time.' When the compiler can prove all inputs are constant, it runs the function during compilation and bakes the result into the binary — zero runtime cost.",
      blocks: [
        text(
          "ce-1",
          `A \`constexpr\` function or variable **can** be evaluated at compile time — when all arguments are constant expressions, the compiler runs it during compilation and substitutes the result. The same function works at runtime for non-constant args.

\`consteval\` (C++20) **forces** compile-time evaluation — calling it with runtime values is a compile error. \`constinit\` forces static initialization (no dynamic init order issues) for variables.

The payoff: table lookups, factorial, compile-time strings — all computed once, baked into the binary as constants.`,
        ),
        {
          id: "ce-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `constexpr int factorial(int n) {
  return n <= 1 ? 1 : n * factorial(n - 1);
}

constexpr int fact5 = factorial(5);  // 120 — compile time
int runtime_fact = factorial(getN()); // runtime — same function

consteval int must_be_compile_time(int n) {
  return n * 2;  // error if called with runtime value
}
constexpr int x = must_be_compile_time(21); // ok`,
        },
        question(
          "q-constexpr",
          "constexpr-eval",
          "When does a constexpr function actually run at compile time?",
          {
            const: "When all arguments are constant expressions — the compiler can evaluate it then",
            always: "Always — constexpr forces it",
            never: "Never — it's runtime only",
          },
          "const",
          "constexpr is permission, not mandate — compile-time eval happens only when inputs are constant. consteval forces it.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "concepts-requires",
      title: "Concepts and requires clauses",
      simpler:
        "Concepts are job requirements for template parameters — 'must be sortable', 'must be numeric'. requires clauses add complex conditions. Both produce clear compile errors instead of template dumps.",
      blocks: [
        text(
          "cr-1",
          `A **concept** names a requirement on a type:

\`\`\`cpp
#include <concepts>
template <typename T>
concept Numeric = std::is_arithmetic_v<T>;
\`\`\`cpp

Use it as a constraint: \`template <Numeric T> T square(T x)\`. Violations produce readable errors: "constraints not satisfied: 'std::string' does not satisfy Numeric".

**requires clauses** add arbitrary conditions:

\`\`\`cpp
template <typename T>
  requires requires(T t) { t.size(); t.empty(); }
void process(T container) { ... }
\`\`\`

This says 'T must have .size() and .empty()' — checked at compile time. Concepts replaced SFINAE: same power, readable errors, no substitution-failure tricks.`,
        ),
        {
          id: "cr-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `template <typename T>
concept Addable = requires(T a, T b) { a + b; };

template <Addable T>
T add(T a, T b) { return a + b; }

add(1, 2);           // ok
add(std::string("a"), std::string("b")); // ok — strings add
// add(MyType{}, MyType{});  // error: doesn't satisfy Addable`,
        },
        question(
          "q-requires",
          "concepts-requires",
          "What does `requires requires(T t) { t.size(); }` check?",
          {
            expr: "That T has a .size() method — a requires-expression validates the syntax compiles",
            runtime: "That size() returns nonzero",
            type: "That T is a container",
          },
          "expr",
          "requires-expressions check that code is valid for T — it's a compile-time syntax/semantic check, not a runtime test.",
          { difficulty: 3 },
        ),
        realCase(
          "sfinae-case",
          "The template error nobody could read",
          "A library used SFINAE to constrain a serialize() template. When a user passed an unsupported type, the compiler emitted 300 lines of template substitution failures.",
          "Users couldn't tell what went wrong — the error pointed inside std::enable_if machinery, not at 'your type doesn't satisfy the constraint'.",
          "SFINAE works by making substitution fail silently — the compiler then reports the resulting mess, not the actual constraint violation.",
          "Rewrote constraints as concepts — errors now say 'constraint not satisfied' at the call site with the requirement named.",
        ),
      ],
    },
    {
      id: "traits",
      title: "Type traits and static_assert",
      simpler:
        "Type traits are compile-time questionnaires about types — 'is this an integer?', 'is this the same as that?'. static_assert is a compile-time test that fails the build if the answer is wrong.",
      blocks: [
        text(
          "traits-1",
          `The <type_traits> header provides compile-time type inspection:

- \`std::is_same_v<T, U>\` — are T and U the same type?
- \`std::is_integral_v<T>\` — is T an integer type?
- \`std::is_copy_constructible_v<T>\` — can T be copied?
- \`std::enable_if_t<cond, T>\` — T if cond, else substitution failure (SFINAE helper)
- \`std::conditional_t<cond, A, B>\` — A if cond, else B

**static_assert** checks conditions at compile time: \`static_assert(sizeof(int) == 4)\` fails the build if false. It's documentation that can't lie — the compiler enforces it.`,
        ),
        {
          id: "traits-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `#include <type_traits>

template <typename T>
void log(T value) {
  static_assert(std::is_arithmetic_v<T>,
    "log() only accepts arithmetic types");
  std::cout << value;
}

log(42);        // ok
log("hi");      // compile error: static_assert failed

// Conditional type selection:
using IntOrDouble =
  std::conditional_t<std::is_integral_v<int>, int, double>;`,
        },
        question(
          "q-traits",
          "type-traits",
          "What does `static_assert(std::is_integral_v<T>)` do inside a template?",
          {
            compile: "Fails compilation for each instantiation where T isn't integral — checked per type",
            runtime: "Throws at runtime",
            skip: "Skips the function",
          },
          "compile",
          "static_assert in a template evaluates per instantiation — each type gets its own compile-time check.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "folds",
      title: "Fold expressions and compile-time tests",
      simpler:
        "Fold expressions are compile-time loops over parameter packs — 'add up all these types' or 'check all these conditions'. static_assert turns them into build-time tests.",
      blocks: [
        text(
          "fold-1",
          `Fold expressions expand a parameter pack into one expression at compile time:

- Unary right fold: \`(args + ...)\` → \`args1 + args2 + ... + argsN\`
- Binary fold: \`(init + ... + args)\` → \`init + args1 + ...\`
- Other operators: \`(... && preds)\` folds booleans — 'all of these true?'

Combined with \`static_assert\`, they power compile-time tests:

\`\`\`cpp
template <typename... Ts>
concept AllIntegral = (std::is_integral_v<Ts> && ...);
\`\`\`

This checks every type in the pack is integral — a concept built from a fold.`,
        ),
        {
          id: "fold-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `template <typename... Ts>
constexpr bool all_integral =
  (std::is_integral_v<Ts> && ...);

static_assert(all_integral<int, long, char>);
// static_assert(all_integral<int, double>);  // fails

template <typename... Ts>
auto sum(Ts... args) {
  return (args + ...);  // fold: args1 + args2 + ...
}
int total = sum(1, 2, 3, 4);  // 10`,
        },
        question(
          "q-fold",
          "fold-exprs",
          "What does `(std::is_integral_v<Ts> && ...)` compute?",
          {
            all: "True only if EVERY type in the pack is integral — a compile-time AND-fold",
            any: "True if ANY is integral",
            first: "Checks only the first",
          },
          "all",
          "Unary right fold with && expands to is_integral<T1> && is_integral<T2> && ... — all must hold.",
          { difficulty: 3 },
        ),
        realCase(
          "static-assert-case",
          "The ABI bug caught at compile time",
          "A library assumed int was 4 bytes. On a new platform it was 2 — the code compiled, ran, and corrupted data silently.",
          "The assumption was never checked — sizeof(int) == 2 on the new platform, but nothing verified it, so offsets and serialization broke.",
          "Implicit platform assumptions aren't checked by the compiler — they're just wrong until something notices.",
          "Added static_assert(sizeof(int) == 4) — the build now fails immediately on incompatible platforms with a clear message.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "constexpr for computations possible at compile time — tables, factorials, constants",
      "consteval when compile-time evaluation is mandatory",
      "Concepts/requires to constrain templates with readable errors",
      "Type traits for compile-time type inspection and transformation",
      "static_assert for invariants and platform assumptions",
      "Fold expressions for compile-time iteration over parameter packs",
    ],
    avoid: [
      "constexpr on functions needing I/O, allocation, or runtime state",
      "SFINAE in new code — concepts are clearer and produce better errors",
      "Metaprogramming for its own sake — use it when it simplifies, not impresses",
      "static_assert for runtime conditions — it's compile-time only",
      "Excessive template recursion — compile times explode",
    ],
  },

  explain: {
    prompt:
      "Explain constexpr/consteval/constinit, concepts and requires clauses, type traits, static_assert, and fold expressions in C++.",
    modelAnswer:
      "constexpr functions/variables can be evaluated at compile time when inputs are constant — results bake into the binary as constants; consteval forces compile-time evaluation, constinit forces static initialization. Concepts name requirements on template parameters and requires clauses add arbitrary conditions — both produce readable errors replacing SFINAE. Type traits (<type_traits>) inspect types at compile time: is_same_v, is_integral_v, enable_if_t, conditional_t. static_assert fails the build if a compile-time condition is false. Fold expressions expand parameter packs into single expressions — (args + ...) sums a pack, (... && preds) ANDs conditions. Together they move computation from runtime to compile time: faster binaries, earlier errors, self-documenting constraints.",
  },

  reviewQuestions: [
    reviewQuestion("r-constexpr", "constexpr-eval", "constexpr means...", {
      can: "Can be evaluated at compile time when inputs are constant",
      must: "Must always run at compile time",
      never: "Never runs at compile time",
    }, "can", "Permission not mandate — consteval is the forcing version.", { difficulty: 1 }),
    reviewQuestion("r-consteval", "constexpr-eval", "consteval differs from constexpr by...", {
      force: "Forcing compile-time evaluation — runtime calls are compile errors",
      speed: "Being faster",
      const: "Adding const",
    }, "force", "consteval guarantees compile-time eval; constexpr allows it.", { difficulty: 2 }),
    reviewQuestion("r-concept", "concepts-requires", "A concept is...", {
      req: "A named requirement on a type, usable as a template constraint",
      class: "A base class",
      func: "A function",
    }, "req", "Concepts name 'what a type must support' — readable constraints.", { difficulty: 1 }),
    reviewQuestion("r-requires", "concepts-requires", "requires-expression checks...", {
      syntax: "That code compiles for T — a compile-time validity check",
      runtime: "Runtime behavior",
      value: "Return values",
    }, "syntax", "requires(T t){ t.size(); } verifies the expression is valid for T.", { difficulty: 3 }),
    reviewQuestion("r-traits", "type-traits", "std::is_same_v<int, int> is...", {
      const: "A compile-time true constant",
      runtime: "A runtime check",
      func: "A function call",
    }, "const", "Type traits are compile-time constants usable in static_assert and templates.", { difficulty: 1 }),
    reviewQuestion("r-fold", "fold-exprs", "(args + ...) expands to...", {
      sum: "args1 + args2 + ... + argsN — compile-time fold",
      loop: "A runtime loop",
      print: "Printing each",
    }, "sum", "Fold expressions expand packs into single expressions at compile time.", { difficulty: 3 }),
  ],

  summary: [
    "constexpr = can evaluate at compile time; consteval = must; constinit = static init",
    "Concepts name type requirements; requires clauses add complex conditions",
    "Type traits inspect types at compile time; static_assert enforces invariants",
    "Fold expressions iterate parameter packs at compile time",
    "Compile-time computation moves work from runtime to compile time",
    "Concepts replaced SFINAE — readable errors, no substitution failures",
  ],

  sources: [
    { label: "cppreference: constexpr", url: "https://en.cppreference.com/w/cpp/language/constexpr" },
    { label: "cppreference: Constraints and concepts", url: "https://en.cppreference.com/w/cpp/language/constraints" },
    { label: "cppreference: type_traits", url: "https://en.cppreference.com/w/cpp/header/type_traits" },
    { label: "cppreference: Fold expressions", url: "https://en.cppreference.com/w/cpp/language/fold" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
  ],
};
