// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-templates",
  title: "C++ templates",
  mystery: "A single `std::vector` implementation serves vector<int>, vector<string>, vector<Widget> — millions of programs use it, yet no one wrote three versions. And the compiler generates a completely different machine code for each. How does one source become many optimized binaries?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-basics"],

  shortAnswer:
    "Templates are compile-time code generation: template<class T> class/function generates a distinct instantiation for each type used. Full specialization customizes for one type; partial specialization customizes for a pattern (e.g., T*). Variadic templates accept any number of args via parameter packs. Each instantiation is independent machine code — templates trade compile time/binary size for type-safe genericity with zero runtime cost.",

  ideas: [
    { id: "instantiation", text: "Each template<T> use generates a separate instantiation — distinct machine code per type, zero runtime overhead" },
    { id: "full-spec", text: "Full specialization template<> class X<int> {...} — complete custom version for one type" },
    { id: "partial-spec", text: "Partial specialization matches patterns — template<class T> class X<T*> {...} for all pointer types" },
    { id: "variadic", text: "Variadic templates take parameter packs (Args...) — any arity; fold expressions combine them" },
    { id: "bloat", text: "Each instantiation is separate code — templates can cause code bloat; mitigate with type erasure or shared impl" },
  ],

  misconceptions: [
    {
      id: "runtime-generic",
      belief: "Templates work like runtime generics (Java/C#)",
      correction: "Templates are compile-time — each type gets its own machine code. No runtime type checks, no boxing, zero overhead.",
    },
    {
      id: "header-only-needed",
      belief: "Template definitions can go in .cpp files",
      correction: "Templates must be in headers (or explicitly instantiated) — the compiler needs the definition at each use site.",
    },
    {
      id: "spec-slower",
      belief: "Specializations are slower than the primary template",
      correction: "Specializations are optimizations — they exist to be FASTER or more correct for specific types.",
    },
  ],

  sections: [
    {
      id: "instantiation",
      title: "How instantiation works",
      simpler: "The compiler copies your template source once per type used and compiles each copy separately — like a cookie cutter stamping out identical-but-distinct shapes. vector<int> and vector<string> are completely independent machine code.",
      blocks: [
        text("inst-1", `**Template instantiation**: \`template<class T> class Vector {...}\` — for each \`Vector<int>\`, \`Vector<string>\` used, the compiler generates a complete separate class. No runtime polymorphism, no type erasure — each instantiation is optimized for its exact type.\n\nThis is why templates are 'zero-cost': the generic code compiles to the same machine code as hand-written per-type code.`),
        { id: "inst-code", type: "code", lang: "cpp", runnable: false, source: `template<class T>
T max_val(T a, T b) { return a > b ? a : b; }

int x = max_val(1, 2);        // instantiates max_val<int>
std::string s = max_val(std::string("a"), std::string("b"));  // max_val<string>` },
        question("q-inst", "instantiation", "Each template use generates...", {
          code: "Separate machine code optimized for that type",
          shared: "One shared function",
          runtime: "Runtime dispatch",
        }, "code", "Compile-time generation — vector<int> and vector<string> are entirely separate code.", { difficulty: 1 }),
        realCase("inst-case", "The header that broke linking", "A developer put a template class definition in a .cpp file — users got 'undefined reference' at link time.", "Template definitions must be visible at instantiation — .cpp hides them from other TUs.", "Template defined in .cpp instead of header.", "Moved template to header (or added explicit instantiation) — compiler needs definition at use site."),
      ],
    },
    {
      id: "specialization",
      title: "Full and partial specialization",
      simpler: "Specialization lets you override the template for specific cases — full spec for ONE exact type, partial spec for a PATTERN (like 'all pointers' or 'all pairs of same type').",
      blocks: [
        text("spec-1", `**Full specialization** — exact type match:\n\`template<> class X<int> { ... };\` — replaces primary for int only.\n\n**Partial specialization** — pattern match:\n\`template<class T> class X<T*> { ... };\` — used for ALL pointer types. More specialized patterns win over less specialized.`),
        { id: "spec-code", type: "code", lang: "cpp", runnable: false, source: `template<class T> struct Printer {
  static void print(T v) { std::cout << v; }
};
// Full spec for const char*:
template<> struct Printer<const char*> {
  static void print(const char* s) { std::cout << "STR:" << s; }
};
// Partial spec for pointers:
template<class T> struct Printer<T*> {
  static void print(T* p) { std::cout << "PTR:" << *p; }
};` },
        question("q-spec", "partial-spec", "Partial specialization matches...", {
          pattern: "A pattern of types (e.g., all T*)",
          exact: "One exact type",
          none: "Nothing",
        }, "pattern", "Partial specs match families — T*, pair<T,T>, etc. Full specs match one type exactly.", { difficulty: 3 }),
      ],
    },
    {
      id: "variadic",
      title: "Variadic templates and parameter packs",
      simpler: "Variadic templates accept any number of arguments — `template<class... Args>` — like a function that takes 'whatever types you give it'. Parameter packs expand with ... and fold expressions combine them.",
      blocks: [
        text("var-1", `**Variadic templates** accept parameter packs:\n\n\`template<class... Args> void log(Args&&... args)\` — any arity, perfect forwarding.\n\n**Fold expressions** combine packs:\n- \`(args + ...)\` — sum all\n- \`(f(args), ...)\` — call f on each\n- \`(args || ...)\` — any true\n\nUsed for printf-style logging, tuple construction, emplace arguments.`),
        { id: "var-code", type: "code", lang: "cpp", runnable: false, source: `template<class... Args>
void log_all(Args&&... args) {
  (std::cout << ... << args) << "\\n";  // fold: print each
}

log_all(1, "x", 3.14);  // any types, any count
// expands to: cout << 1 << "x" << 3.14` },
        question("q-var", "variadic", "Parameter pack expansion uses...", {
          dots: "... operator — (args + ...) folds, f(args)... expands",
          loop: "A for loop",
          recursion: "Recursion only",
        }, "dots", "... expands packs element-wise; fold expressions reduce them to one value.", { difficulty: 2 }),
        realCase("var-case", "The logger that handled any args", "A logging system needed to accept printf-style mixed arguments — strings, ints, doubles — without overloads for every combination.", "Overloads can't cover arbitrary type combinations.", "Fixed signatures can't express 'any types, any count'.", "Variadic template + fold expression — one function handles all arities."),
      ],
    },
    {
      id: "bloat",
      title: "Template bloat and mitigation",
      simpler: "Every instantiation is separate machine code — 50 types = 50 copies. For large templates used with many types, binary size explodes. Mitigate with type erasure (virtual base) or shared non-template implementation.",
      blocks: [
        text("bloat-1", `**Template bloat**: each instantiation generates full code — \`vector<int>\` and \`vector<string>\` are completely separate. Heavy templates × many types = binary bloat.\n\nMitigations:\n- **Type erasure**: non-template base class + virtual interface — one implementation, runtime dispatch\n- **Shared impl**: template wrapper calls non-template core\n- Reduce instantiations: fewer distinct types, explicit instantiation for common ones`),
        { id: "bloat-code", type: "code", lang: "cpp", runnable: false, source: `// Bloat: Widget instantiated with 50 types
template<class T> class BigWidget { /* 10KB code */ };
// 50 types → 500KB of BigWidget code

// Fix: type erasure — one impl, virtual dispatch
class WidgetBase { public: virtual void run() = 0; };
template<class T> class Widget : WidgetBase { ... };` },
        question("q-bloat", "bloat", "Template bloat happens because...", {
          copies: "Each instantiation is separate machine code",
          slow: "Templates are slow",
          mem: "They use more memory",
        }, "copies", "N types × template size = N copies of code — mitigate with type erasure or fewer instantiations.", { difficulty: 3 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Templates for type-safe generic code — zero runtime cost",
      "Full specialization for type-specific optimizations",
      "Partial specialization for pattern-based customization",
      "Variadic templates for any-arity functions (logging, tuples)",
      "Fold expressions to combine parameter packs",
      "Type erasure when binary size matters more than speed",
    ],
    avoid: [
      "Template definitions in .cpp — must be in headers",
      "Uncontrolled instantiations — monitor binary size",
      "Templates for runtime polymorphism — use virtual instead",
      "Complex specializations without profiling need",
      "Assuming templates are 'slow' — they're zero-cost",
    ],
  },

  explain: {
    prompt: "Explain C++ templates: instantiation, full vs partial specialization, variadic templates and parameter packs, and template bloat.",
    modelAnswer: "Templates generate separate machine code per type at compile time — zero runtime overhead. Full specialization (template<>) customizes one exact type; partial specialization matches patterns (T*, pair<T,T>). Variadic templates accept parameter packs (Args...) with ... expansion and fold expressions ((args + ...)). Each instantiation is independent code — many types × heavy templates = binary bloat, mitigated by type erasure or shared implementations. Templates must live in headers since the compiler needs definitions at each use site.",
  },

  reviewQuestions: [
    reviewQuestion("r-inst", "instantiation", "Each template use generates...", { code: "Separate optimized machine code", shared: "Shared function", runtime: "Runtime dispatch" }, "code", "Compile-time per-type generation."),
    reviewQuestion("r-spec", "partial-spec", "Partial specialization matches...", { pattern: "Type patterns like T*", exact: "One type", none: "Nothing" }, "pattern", "Families of types, not single types."),
    reviewQuestion("r-var", "variadic", "Parameter packs use...", { dots: "... expansion and folds", loop: "For loop", recursion: "Recursion" }, "dots", "... expands element-wise."),
    reviewQuestion("r-bloat", "bloat", "Template bloat = ...", { copies: "Separate code per instantiation", slow: "Slow runtime", mem: "Memory" }, "copies", "N types = N code copies."),
    reviewQuestion("r-hdr", "instantiation", "Templates must be in...", { header: "Headers — visible at use site", cpp: "Can be .cpp", anywhere: "Anywhere" }, "header", "Compiler needs definition at instantiation."),
  ],

  summary: [
    "Templates = compile-time code generation, zero runtime cost",
    "Each type gets separate optimized machine code",
    "Full spec = one type; partial spec = pattern",
    "Variadic templates + packs + folds = any arity",
    "Bloat: N types = N code copies — use type erasure",
    "Must be in headers — compiler needs definition",
  ],

  sources: [
    { label: "cppreference: Templates", url: "https://en.cppreference.com/w/cpp/language/templates" },
    { label: "cppreference: Template specialization", url: "https://en.cppreference.com/w/cpp/language/class_template_specialization" },
    { label: "cppreference: Parameter packs", url: "https://en.cppreference.com/w/cpp/language/parameter_pack" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
