// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-basics",
  title: "Modern C++ basics: auto, casts and safe output",
  mystery: "printf(\"%d\", name) compiled without complaint — the format string is just text to the compiler. At runtime it read a pointer's bytes as an integer and printed garbage, or crashed. Nothing checked anything. What replaced this in modern C++?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-compilation"],

  shortAnswer:
    "C++ adds classes, templates, references, RAII, exceptions and the STL on top of C — the idioms, not just syntax, are what matter. auto deduces the exact type at compile time (never 'any'). The four named casts (static_cast, dynamic_cast, reinterpret_cast, const_cast) replace C-style casts and express intent. std::print/std::format give type-safe output where printf's unchecked varargs cause UB on mismatches.",

  ideas: [
    { id: "cpp-over-c", text: "C++ adds value semantics, RAII, templates, namespaces, exceptions and STL on top of C — the idioms are the difference" },
    { id: "auto-exact", text: "auto deduces the exact type at compile time — auto x = 5 is int, fully checked; it never means 'variant'" },
    { id: "named-casts", text: "static_cast for safe conversions, dynamic_cast for checked polymorphic downcasts, reinterpret_cast for bit-punning, const_cast for const removal" },
    { id: "type-safe-io", text: "std::print/std::format check argument types at compile time — printf mismatches are UB" },
    { id: "namespaces", text: "Namespaces prevent name collisions — std:: is the standard library's namespace" },
  ],

  misconceptions: [
    {
      id: "cpp-is-c",
      belief: "C++ is just C with classes bolted on",
      correction: "C++ adds value semantics, RAII, templates, namespaces, exceptions and STL — writing C-style C++ misses the entire point of the language.",
    },
    {
      id: "auto-anything",
      belief: "auto means 'no type checking' or 'any type'",
      correction: "auto deduces the exact type at compile time — auto x = 5 is int, checked fully. It's a deduction shortcut, not a variant type.",
    },
    {
      id: "c-style-cast",
      belief: "(int)x C-style casts are fine and concise",
      correction: "C-style casts hide intent and bypass safety — they can do anything static_cast, const_cast and reinterpret_cast do, silently. Named casts make intent explicit.",
    },
    {
      id: "printf-safe",
      belief: "printf format strings are checked by the compiler",
      correction: "printf's varargs can't verify types — %d with a pointer reads garbage, mismatches are undefined behavior. std::print checks at compile time.",
    },
    {
      id: "using-namespace",
      belief: "using namespace std in every file is convenient and harmless",
      correction: "It dumps hundreds of names into scope — collisions and ambiguity follow. Prefer std:: prefixes or selective using declarations.",
    },
  ],

  sections: [
    {
      id: "over-c",
      title: "What C++ adds over C",
      simpler:
        "C gives you raw memory and functions. C++ wraps that in classes with constructors/destructors, templates that generate code per type, and a standard library that manages memory for you. Same machine, very different programming model.",
      blocks: [
        text(
          "overc-1",
          `C++ is a superset of C — it adds:

- **Classes** with constructors, destructors, operator overloading
- **Templates** — compile-time generics
- **References** — non-null aliases
- **RAII** — resource cleanup bound to object lifetime
- **Exceptions** — unwinding error handling
- **STL** — containers, algorithms, smart pointers
- **Namespaces** — std:: for the standard library

The difference isn't syntax — it's **idiom**. C-style C++ (malloc, raw pointers, manual cleanup) works but throws away what makes C++ valuable. Modern C++ (C++17/20/23) is about value semantics and RAII.`,
        ),
        {
          id: "overc-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// C style — manual memory
int *arr = (int*)malloc(10 * sizeof(int));
for (int i = 0; i < 10; ++i) arr[i] = i;
free(arr);  // must not forget

// C++ style — RAII
std::vector<int> v(10);
for (int i = 0; i < 10; ++i) v[i] = i;
// memory freed automatically — no free() to forget`,
        },
        question(
          "q-idiom",
          "cpp-over-c",
          "What makes C++ 'modern' rather than 'C with classes'?",
          {
            raii: "RAII and value semantics — resources managed by object lifetime, not manual cleanup",
            syntax: "New syntax",
            speed: "It's faster",
          },
          "raii",
          "The idiom is the difference — RAII, value semantics, smart pointers. C-style C++ misses the point.",
          { difficulty: 2 }),
      ],
    },
    {
      id: "auto-casts",
      title: "auto and the named casts",
      simpler:
        "auto is 'let the compiler fill in the type' — the result is still exact and checked. The named casts are traffic signs: static_cast for safe conversions, dynamic_cast for checked downcasts, reinterpret_cast for bit-punning, const_cast for const removal.",
      blocks: [
        text(
          "auto-1",
          `**auto** deduces the type from the initializer — the result is the exact deduced type, fully checked:

\`\`\`cpp
auto x = 42;              // int
auto* p = new int(5);     // int*
auto& r = x;              // int&
const auto name = "cpp";  // const char*
\`\`\`cpp

Use it for verbose types (iterators, lambdas); state the type explicitly when it carries meaning.

**The four named casts** replace C-style \`(T)x\`:
- \`static_cast<T>(x)\` — safe conversions: number↔number, void*↔T*, base↔derived
- \`dynamic_cast<T*>(p)\` — runtime-checked downcast, nullptr on failure
- \`reinterpret_cast<T*>(p)\` — bit-level punning, almost never safe
- \`const_cast<T*>(p)\` — remove const, only when original wasn't const`,
        ),
        {
          id: "auto-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `double d = 3.14;
int i = static_cast<int>(d);     // 3 — explicit, checked

// dynamic_cast for polymorphic downcast:
Base *b = getShape();
if (auto *c = dynamic_cast<Circle*>(b)) {
  c->radius();  // safe — c is nullptr if not Circle
}

// reinterpret_cast — bit punning, avoid:
auto addr = reinterpret_cast<uintptr_t>(&obj);`,
        },
        question(
          "q-auto",
          "auto-exact",
          "What does `auto x = 5;` actually declare?",
          {
            int: "An int — auto deduces the exact type at compile time",
            variant: "A variant/any type",
            runtime: "A runtime-typed variable",
          },
          "int",
          "auto deduces int — fully checked, no runtime type. It's a deduction shortcut, not dynamic typing.",
          { difficulty: 1 }),
        question(
          "q-cast",
          "named-casts",
          "Which cast checks at runtime whether a Base* is really a Derived*?",
          {
            dyn: "dynamic_cast — returns nullptr on failure",
            static: "static_cast — unchecked",
            reinterp: "reinterpret_cast — bit punning",
          },
          "dyn",
          "dynamic_cast verifies via RTTI at runtime — nullptr if the object isn't actually Derived.",
          { difficulty: 2 }),
      ],
    },
    {
      id: "safe-io",
      title: "std::print and std::format",
      simpler:
        "printf guesses types from format specifiers — %d expects int, gets whatever you pass. std::print uses {} placeholders and checks each argument's type at compile time — mismatches are compile errors, not garbage output.",
      blocks: [
        text(
          "io-1",
          `\`std::print\` (C++23) and \`std::format\` provide type-safe output:

\`\`\`cpp
#include <print>
std::print("Hello {}!\\n", name);        // type-checked
std::print("{:>10.2f}", value);         // format spec
std::string s = std::format("{} + {} = {}", a, b, a+b);
\`\`\`cpp

vs printf:

\`\`\`cpp
printf("%d", name);  // name is std::string — UB, garbage
\`\`\`cpp

std::print can't mismatch — the compiler knows each {} gets the right type. For pre-C++23, fmt library or iostreams work.`,
        ),
        {
          id: "io-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::print("int: {}, string: {}, double: {:.2f}\\n",
           42, "hello", 3.14159);
// Output: int: 42, string: hello, double: 3.14

// Type-safe — this won't compile:
std::print("{} {}", 42);  // missing arg = compile error

// printf equivalent — unchecked:
printf("%d %s", 42);  // missing %s arg = UB`,
        },
        question(
          "q-print",
          "type-safe-io",
          "Why is std::print safer than printf?",
          {
            checked: "{} placeholders are type-checked — mismatches are compile errors",
            fast: "It's faster",
            pretty: "It looks nicer",
          },
          "checked",
          "printf varargs can't verify types — %d with a pointer is UB. std::print checks each arg at compile time.",
          { difficulty: 1 }),
        realCase(
          "printf-case",
          "The format string that printed garbage",
          "A logging function used printf-style formatting. A refactor changed a parameter from int to std::string — the %d specifier stayed, printing pointer bytes as integers.",
          "printf can't check types — the format string said %d but got a string object. Output was garbage; on some builds it crashed reading invalid memory.",
          "Format strings are unchecked varargs — type mismatches are undefined behavior, not errors.",
          "Switched to std::print/std::format (or fmt) — the compiler now catches mismatches at build time.",
        ),
      ],
    },
    {
      id: "namespaces",
      title: "Namespaces",
      simpler:
        "Namespaces are labeled drawers — std::vector lives in the 'std' drawer, your code in yours. Without them, two libraries both defining 'Vector' would collide. using namespace std dumps everything on the table — convenient until names clash.",
      blocks: [
        text(
          "ns-1",
          `Namespaces prevent name collisions — \`std::vector\` is the standard library's vector, \`mylib::vector\` could be yours. The \`std\` namespace holds all standard library names.

\`using namespace std;\` imports everything — convenient but dangerous: hundreds of names flood your scope, collisions and ambiguity follow. Prefer \`std::\` prefixes or selective \`using std::cout;\`.

\`\`\`cpp
namespace geometry {
  struct Point { double x, y; };
}
geometry::Point p{0, 0};
\`\`\``,
        ),
        {
          id: "ns-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Good: explicit namespace
std::vector<int> v;
std::cout << v.size();

// Selective using — only what you need
using std::cout;
using std::vector;

// Avoid: namespace pollution
using namespace std;  // everything floods scope`,
        },
        question(
          "q-ns",
          "namespaces",
          "Why avoid `using namespace std` in headers?",
          {
            collide: "It pollutes every includer's scope — name collisions and ambiguity",
            slow: "It's slower",
            legal: "It's illegal",
          },
          "collide",
          "Headers with using namespace std infect all includers — keep namespaces explicit or selective.",
          { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "RAII and value semantics over C-style manual memory",
      "auto for verbose/unspellable types; explicit types when meaning matters",
      "static_cast for safe conversions, dynamic_cast for checked downcasts",
      "std::print/std::format (or fmt) over printf — type-safe output",
      "std:: prefixes or selective using — never blanket using namespace std",
      "Namespaces to organize your own code",
    ],
    avoid: [
      "C-style (T)x casts — they hide intent and bypass safety",
      "printf-style format strings — type mismatches are UB",
      "using namespace std in headers — pollutes includers",
      "malloc/free in C++ — skips constructors, returns void*",
      "auto everywhere — state types that carry meaning",
      "reinterpret_cast unless you truly mean bit-punning",
    ],
  },

  explain: {
    prompt:
      "Explain what C++ adds over C, auto type deduction, the four named casts, std::print/std::format, and namespaces.",
    modelAnswer:
      "C++ adds classes with ctor/dtor, templates, references, RAII, exceptions, STL, and namespaces on top of C — the idioms (value semantics, RAII) are the real difference, not syntax. auto deduces the exact type at compile time — never 'any' or 'variant'. The four named casts express intent: static_cast for safe conversions, dynamic_cast for runtime-checked polymorphic downcasts, reinterpret_cast for bit-punning, const_cast for const removal — replacing unsafe C-style casts. std::print/std::format check argument types at compile time where printf's varargs can't — mismatches are UB. Namespaces prevent collisions; std:: holds the standard library — avoid blanket using namespace std in headers.",
  },

  reviewQuestions: [
    reviewQuestion("r-idiom", "cpp-over-c", "Modern C++ differs from C-style C++ by...", {
      raii: "RAII and value semantics — resources managed by lifetime",
      syntax: "New syntax",
      speed: "Speed",
    }, "raii", "The idiom is the difference — RAII, smart pointers, value semantics.", { difficulty: 2 }),
    reviewQuestion("r-auto", "auto-exact", "auto x = 5 deduces...", {
      int: "int — exact type, fully checked",
      variant: "A variant type",
      runtime: "Runtime type",
    }, "int", "auto deduces the exact type at compile time — not dynamic typing.", { difficulty: 1 }),
    reviewQuestion("r-cast", "named-casts", "Checked downcast Base*->Derived* uses...", {
      dyn: "dynamic_cast — nullptr on failure",
      static: "static_cast",
      reinterp: "reinterpret_cast",
    }, "dyn", "dynamic_cast verifies via RTTI at runtime.", { difficulty: 2 }),
    reviewQuestion("r-print", "type-safe-io", "std::print beats printf because...", {
      checked: "{} placeholders are type-checked — mismatches are compile errors",
      fast: "Faster",
      pretty: "Prettier",
    }, "checked", "printf varargs can't verify types — UB on mismatch.", { difficulty: 1 }),
    reviewQuestion("r-ns", "namespaces", "Avoid using namespace std because...", {
      collide: "Pollutes scope — collisions and ambiguity",
      slow: "Slower",
      legal: "Illegal",
    }, "collide", "It floods scope with hundreds of names — headers infect includers.", { difficulty: 2 }),
  ],

  summary: [
    "C++ adds RAII, templates, exceptions, STL over C — idioms matter",
    "auto deduces exact types at compile time — never 'any'",
    "Named casts express intent — static/dynamic/reinterpret/const",
    "std::print/std::format are type-safe; printf mismatches are UB",
    "Namespaces prevent collisions — avoid blanket using namespace std",
  ],

  sources: [
    { label: "cppreference: auto", url: "https://en.cppreference.com/w/cpp/language/auto" },
    { label: "cppreference: static_cast", url: "https://en.cppreference.com/w/cpp/language/static_cast" },
    { label: "cppreference: dynamic_cast", url: "https://en.cppreference.com/w/cpp/language/dynamic_cast" },
    { label: "cppreference: std::print", url: "https://en.cppreference.com/w/cpp/io/print" },
    { label: "cppreference: Namespaces", url: "https://en.cppreference.com/w/cpp/language/namespace" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
  ],
};
