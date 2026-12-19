// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-templates",
  title: "C++ templates and generic programming",
  mystery: "A template function compiled fine for int and string — then failed for a custom type with a cryptic error 400 lines deep inside the STL. The function was 'generic', but the error pointed nowhere near the call site. What does a template actually become at compile time?",
  minutes: 55,
  lang: "cpp",
  requires: ["cpp-stl", "cpp-move-semantics"],

  shortAnswer:
    "Templates generate code at compile time — each type argument produces a fresh instantiation, which is why they're header-only. Function args deduce; class args are explicit or deduced via CTAD. Specialization customizes for specific types; variadic packs + fold expressions iterate at compile time. CRTP gives static polymorphism without vtables; concepts (C++20) constrain templates with readable errors.",

  ideas: [
    { id: "instantiation", text: "Templates aren't compiled until used — each distinct type argument generates a new instantiation, like a cookie cutter per dough" },
    { id: "deduction", text: "Function template args deduce from call sites; class template args often need explicit <T> or CTAD (C++17)" },
    { id: "specialization", text: "Full specialization replaces the template for one exact type; partial specialization matches a pattern" },
    { id: "variadic", text: "Parameter packs (typename... Ts) accept any number of args — combined with fold expressions for compile-time iteration" },
    { id: "crtp", text: "CRTP passes the derived class as a template arg to the base — static polymorphism without vtables" },
    { id: "concepts", text: "Concepts (C++20) name requirements on template params — replacing SFINAE with readable compile errors" },
  ],

  misconceptions: [
    {
      id: "template-runtime",
      belief: "Template code runs at runtime like normal functions",
      correction: "Templates are expanded at compile time — each instantiation is a separate compiled function. There's no runtime template dispatch; it's all resolved before the program runs.",
    },
    {
      id: "header-only",
      belief: "Templates can be split across .h and .cpp like normal functions",
      correction: "Template definitions must be visible at every instantiation point — that's why they're almost always header-only or explicitly instantiated.",
    },
    {
      id: "generic-slow",
      belief: "Templates are slower than virtual functions",
      correction: "Usually faster — they resolve statically, often inlined, no vtable lookup. The cost is compile time and code bloat from many instantiations, not runtime speed.",
    },
    {
      id: "any-type",
      belief: "A template accepts literally any type",
      correction: "The template body must compile for each instantiation — if the type lacks required operations, you get errors deep in the instantiation context, not at the call site.",
    },
    {
      id: "specialization-common",
      belief: "Template specialization is a common everyday technique",
      correction: "Most code never needs it. Specialization is for optimizing specific types or handling edge cases — the primary template should handle the general case.",
    },
  ],

  sections: [
    {
      id: "instantiation",
      title: "Templates generate code",
      simpler:
        "A template is a cookie cutter, not a cookie. For every type you use it with, the compiler cuts out a brand-new function — fully typed, fully optimized, existing only in that compilation.",
      blocks: [
        text(
          "inst-1",
          `A function template looks like a function with a type parameter:

\`\`\`cpp
template <typename T>
T max_value(T a, T b) {
  return a < b ? b : a;
}
\`\`\`

Calling \`max_value(1, 2)\` instantiates \`max_value<int>\`; calling with strings instantiates \`max_value<std::string>\`. Each is a separate compiled function — the compiler generates code per type, like a cookie cutter stamping out cookies. That's why templates are **header-only**: the definition must be visible wherever instantiation happens.`,
        ),
        {
          id: "inst-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `template <typename T>
T max_value(T a, T b) {
  return a < b ? b : a;
}

int m1 = max_value(3, 7);                    // max_value<int>
auto m2 = max_value(std::string("a"),
                    std::string("b"));       // max_value<std::string>
// Two separate functions generated — no runtime dispatch`,
        },
        question(
          "q-inst",
          "instantiation",
          "When does a template function actually get compiled?",
          {
            use: "At each call site that deduces a new type — the compiler instantiates it there",
            load: "When the header is loaded",
            runtime: "At runtime like a normal function",
          },
          "use",
          "Templates are lazy — no instantiation, no code. Each unique type combo generates fresh compiled code.",
          { difficulty: 1 },
        ),
      ],
    },
    {
      id: "deduction",
      title: "Deduction and class templates",
      simpler:
        "Function templates guess the type from arguments — 'you passed an int, so T is int'. Class templates often need you to say the type explicitly, like specifying the filing cabinet size before you use it.",
      blocks: [
        text(
          "ded-1",
          `**Function templates** deduce \`T\` from arguments automatically — \`max_value(1, 2.0)\` fails because T can't be both int and double; you need \`max_value<double>(1, 2.0)\` or matching types.

**Class templates** parameterize the whole class: \`template<typename T> class Box { T value_; };\`. You instantiate with \`Box<int>\`, \`Box<std::string>\`. Since C++17, **CTAD** (class template argument deduction) lets \`Box b(42)\` deduce \`Box<int>\` from the constructor.`,
        ),
        {
          id: "ded-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `template <typename T>
class Box {
public:
  explicit Box(T v) : value_(v) {}
  T get() const { return value_; }
private:
  T value_;
};

Box<int> a(42);          // explicit
Box<std::string> b("hi");
Box c(3.14);             // CTAD -> Box<double> (C++17)`,
        },
        question(
          "q-deduce",
          "deduction",
          "Why does `max_value(1, 2.0)` fail to compile?",
          {
            conflict: "T can't deduce to both int and double from one parameter",
            type: "double isn't supported",
            order: "Arguments are in wrong order",
          },
          "conflict",
          "Deduction requires a consistent T — mixed types need explicit <double> or a common type.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "specialization",
      title: "Specialization and parameter packs",
      simpler:
        "Specialization is a custom version of the template for specific types — like a special recipe for one ingredient. Parameter packs are 'accept any number of ingredients' — the template version of varargs.",
      blocks: [
        text(
          "spec-1",
          `**Full specialization** replaces the template entirely for one type: \`template<> int max_value<int>(...)\`. **Partial specialization** matches a pattern: \`template<typename T> class Vec<T*>\` specializes for all pointers.

**Variadic templates** take parameter packs: \`template<typename... Ts>\` — any number of types. Combined with **fold expressions** (\`(... + args)\` folds a pack into one expression) and \`sizeof...(Ts)\`, they power compile-time iteration. This is how \`std::tuple\`, \`std::variant\`, and printf-style formatting are built.`,
        ),
        {
          id: "spec-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Full specialization for const char*
template <>
const char* max_value<const char*>(const char* a,
                                   const char* b) {
  return std::strcmp(a, b) > 0 ? a : b;
}

// Variadic: sum any number of args
template <typename... Ts>
auto sum(Ts... args) {
  return (args + ...);   // fold expression
}
int total = sum(1, 2, 3, 4);  // 10`,
        },
        question(
          "q-pack",
          "variadic",
          "What does `(args + ...)` do in a fold expression?",
          {
            fold: "Folds the parameter pack — expands to args1 + args2 + ... + argsN",
            loop: "Loops at runtime",
            print: "Prints each arg",
          },
          "fold",
          "Fold expressions expand a pack into a single expression at compile time — the basis of parameter-pack algorithms.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "patterns",
      title: "CRTP and policy-based design",
      simpler:
        "CRTP is 'pass yourself as a template argument' — the base class knows its derived type at compile time, so calls resolve statically without virtual overhead. Policy-based design injects behavior as template parameters — like choosing car features at purchase instead of inheriting them.",
      blocks: [
        text(
          "pat-1",
          `**CRTP** (Curiously Recurring Template Pattern): the derived class passes itself as a template arg to the base — \`class Derived : Base<Derived>\`. The base can call derived methods with **static dispatch**: no vtable, fully inlinable, zero runtime cost. It's how you get polymorphism's flexibility with templates' speed.

**Policy-based design**: make behavior a template parameter — \`template<typename T, typename Allocator> class Vector\`. Swap the policy, get different behavior, same interface. This is the foundation of STL's design.`,
        ),
        {
          id: "pat-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `template <typename Derived>
struct Comparable {
  bool operator<(const Derived &o) const {
    return static_cast<const Derived*>(this)->compare(o) < 0;
  }
};

struct Point : Comparable<Point> {
  int x, y;
  int compare(const Point &o) const {
    return x - o.x;
  }
};
// p1 < p2 works — statically dispatched, no virtual`,
        },
        question(
          "q-crtp",
          "crtp",
          "CRTP gives polymorphism without...",
          {
            vtable: "Runtime vtable dispatch — it's static, resolved at compile time",
            classes: "Classes",
            templates: "Templates",
          },
          "vtable",
          "CRTP dispatches statically through the template — no virtual, no vtable, fully inlinable.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "concepts",
      title: "Concepts constrain templates",
      simpler:
        "Concepts are bouncers for template parameters — they check at compile time that a type has the required operations, and give readable errors instead of 400-line template dumps.",
      blocks: [
        text(
          "con-1",
          `Before C++20, constraining templates meant SFINAE or \`static_assert\` — cryptic errors when deduction failed. **Concepts** (C++20) name requirements directly:

\`\`\`cpp
template <typename T>
concept Numeric = std::is_arithmetic_v<T>;

template <Numeric T>
T square(T x) { return x * x; }
\`\`\`

\`square("hi")\` now fails with "constraints not satisfied: 'hi' is not Numeric" — readable, at the call site. The standard library uses concepts extensively (\`std::ranges\`, \`std::invocable\`). Full coverage in the compile-time topic.`,
        ),
        {
          id: "con-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `#include <concepts>

template <std::integral T>
T twice(T x) { return x * 2; }

twice(5);        // ok — int is integral
twice(2.5);      // error: double doesn't satisfy std::integral
                  // clear message, not template dump`,
        },
        question(
          "q-concept",
          "concepts",
          "What problem do concepts solve that SFINAE couldn't?",
          {
            readable: "Readable error messages at the call site instead of cryptic substitution failures",
            speed: "Faster compilation",
            runtime: "Runtime checking",
          },
          "readable",
          "Concepts name requirements directly — errors say 'constraint not satisfied' instead of dumping template internals.",
          { difficulty: 2 },
        ),
        realCase(
          "template-error-case",
          "The 400-line error message",
          "A generic serialize() template worked for int, string, vector — then failed for a custom type. The compiler error was 400 lines of template instantiation context.",
          "The template body required operator<< but the custom type lacked it — the error surfaced deep inside std::ostream code, not at the serialize call.",
          "Unconstrained templates fail wherever the missing operation is first needed — often inside library code, miles from the actual mistake.",
          "Added a concept requiring std::ostreamable — the error now points at the call site with a clear message.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Function templates for type-generic algorithms — max, swap, find",
      "Class templates for generic containers — Box<T>, Vec<T>",
      "Variadic templates + fold expressions for compile-time iteration",
      "CRTP for static polymorphism in performance-critical code",
      "Concepts to constrain templates with readable errors",
      "Policy-based design for swappable behavior",
    ],
    avoid: [
      "Templates in .cpp files — definitions must be visible at instantiation",
      "Specialization unless optimizing a specific type or edge case",
      "Unconstrained templates that accept 'any' type — they'll fail weirdly",
      "Deep template recursion — compile times explode",
      "Templates when runtime polymorphism is clearer and fast enough",
    ],
  },

  explain: {
    prompt:
      "Explain C++ templates: instantiation, deduction, class templates/CTAD, specialization, variadic templates, CRTP, and concepts.",
    modelAnswer:
      "Templates generate code at compile time — each unique type argument produces a fresh instantiation, which is why they must be header-only. Function template args deduce from call sites; class template args are explicit or deduced via CTAD (C++17). Specialization customizes for specific types — full for one exact type, partial for patterns. Variadic templates accept parameter packs combined with fold expressions for compile-time iteration. CRTP passes the derived class to the base for static polymorphism without vtables. Concepts (C++20) constrain template parameters with readable compile errors, replacing SFINAE. Templates trade compile time and code size for zero-cost genericity — powerful but errors are verbose without constraints.",
  },

  reviewQuestions: [
    reviewQuestion("r-inst", "instantiation", "A template is compiled...", {
      use: "Per type instantiation at the call site — lazy, on demand",
      load: "When the header loads",
      once: "Once for all types",
    }, "use", "Each unique type combo generates separate compiled code — that's the cookie-cutter model.", { difficulty: 1 }),
    reviewQuestion("r-header", "instantiation", "Templates must be in headers because...", {
      visible: "The definition must be visible at every instantiation point",
      speed: "Headers are faster",
      link: "The linker needs them",
    }, "visible", "Instantiation happens where the template is used — the .cpp definition isn't visible there.", { difficulty: 2 }),
    reviewQuestion("r-deduce", "deduction", "max_value(1, 2.0) fails because...", {
      conflict: "T can't be both int and double",
      type: "double unsupported",
      order: "Wrong order",
    }, "conflict", "Deduction needs a consistent T — mixed types need explicit <double>.", { difficulty: 2 }),
    reviewQuestion("r-variadic", "variadic", "Parameter packs + fold expressions enable...", {
      compile: "Compile-time iteration over any number of types",
      runtime: "Runtime varargs",
      loop: "Runtime loops",
    }, "compile", "Packs expand at compile time — the basis of tuple, variant, format.", { difficulty: 3 }),
    reviewQuestion("r-crtp", "crtp", "CRTP provides...", {
      static: "Static polymorphism — derived behavior without vtables",
      virtual: "Runtime dispatch",
      slow: "Slower code",
    }, "static", "Base knows Derived at compile time — calls resolve statically, inlinable.", { difficulty: 3 }),
    reviewQuestion("r-concept", "concepts", "Concepts improve templates by...", {
      readable: "Readable constraint errors at the call site",
      speed: "Faster compilation",
      runtime: "Runtime checks",
    }, "readable", "Named requirements replace SFINAE's cryptic failures.", { difficulty: 2 }),
  ],

  summary: [
    "Templates generate code per type at compile time — header-only by necessity",
    "Function args deduce; class args explicit or CTAD (C++17)",
    "Specialization customizes for specific types; variadic packs + folds iterate at compile time",
    "CRTP = static polymorphism; policy-based design = swappable behavior",
    "Concepts (C++20) constrain templates with readable errors",
    "Cost: compile time and code bloat — benefit: zero-cost genericity",
  ],

  sources: [
    { label: "cppreference: Templates", url: "https://en.cppreference.com/w/cpp/language/templates" },
    { label: "cppreference: Concepts", url: "https://en.cppreference.com/w/cpp/language/constraints" },
    { label: "cppreference: Parameter packs", url: "https://en.cppreference.com/w/cpp/language/parameter_pack" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "C++ Templates: The Complete Guide", url: "https://www.tmplbook.com/" },
  ],
};
