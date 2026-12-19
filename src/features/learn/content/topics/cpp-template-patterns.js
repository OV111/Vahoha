// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-template-patterns",
  title: "C++ template patterns: CRTP and policy-based design",
  mystery: "A base class calls a method that only exists in the derived class — and it works, with zero virtual calls and zero runtime overhead. The 'base' doesn't even know the derived exists at compile time. How?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-templates", "cpp-inheritance"],

  shortAnswer:
    "CRTP (Curiously Recurring Template Pattern) makes a class inherit from a template instantiated with itself — enabling static polymorphism: the base calls derived methods resolved at compile time, no vtable. Policy-based design composes behavior from small template parameters — each class does one thing, configured by policies. Both trade runtime flexibility for compile-time performance and smaller binaries.",

  ideas: [
    { id: "crtp", text: "CRTP: class Derived : Base<Derived> — base calls derived's methods via static_cast, resolved at compile time" },
    { id: "static-polymorphism", text: "CRTP gives polymorphism without virtual — no vtable, inlinable, zero overhead" },
    { id: "policy-design", text: "Policy-based design: template<class Policy> class X — behavior composed from interchangeable policy types" },
    { id: "crtp-limits", text: "CRTP can't be used through base pointers polymorphically — it's static, not dynamic; no runtime type selection" },
    { id: "mixin", text: "Mixins = CRTP variant injecting behavior — e.g., enable_shared_from_this, iterator categories" },
  ],

  misconceptions: [
    {
      id: "crtp-is-virtual",
      belief: "CRTP is just a fancy way to do virtual functions",
      correction: "CRTP is static polymorphism — resolved at compile time, no vtable, inlinable. Virtual is dynamic — runtime dispatch.",
    },
    {
      id: "policy-runtime",
      belief: "Policy-based design lets you swap policies at runtime",
      correction: "Policies are template parameters — fixed at compile time. For runtime swapping you need type erasure or virtual.",
    },
    {
      id: "crtp-safe",
      belief: "CRTP is always safe to use",
      correction: "CRTP requires the derived class to actually implement what the base calls — no interface enforcement at compile time beyond usage.",
    },
  ],

  sections: [
    {
      id: "crtp",
      title: "CRTP: static polymorphism",
      simpler: "The base class is a template that takes the derived class as a parameter. It 'calls' derived methods by casting itself to the derived type — the compiler knows the exact type, so it inlines everything. No vtable, no virtual, just templates.",
      blocks: [
        text("crtp-1", `**CRTP**: \`class Derived : public Base<Derived>\` — Base is a template parameterized on the derived type. Base methods call \`static_cast<Derived*>(this)->method()\` — resolved at compile time.\n\nBenefits: no vtable, methods inlinable, zero overhead, works with value semantics. Cost: static binding only — can't select implementation at runtime.`),
        { id: "crtp-code", type: "code", lang: "cpp", runnable: false, source: `template<class Derived>
struct Base {
  void run() { static_cast<Derived*>(this)->impl(); }
};
struct A : Base<A> { void impl() { /* A's version */ } };
struct B : Base<B> { void impl() { /* B's version */ } };

A a; a.run();  // calls A::impl — compile-time` },
        question("q-crtp", "crtp", "CRTP achieves polymorphism via...", {
          static: "Compile-time static_cast — no vtable",
          virtual: "Virtual functions",
          runtime: "Runtime dispatch",
        }, "static", "Base<Derived> knows the exact type — calls resolve at compile time, fully inlinable.", { difficulty: 3 }),
        realCase("crtp-case", "The interface that was too slow", "A plugin system used virtual interfaces for per-frame callbacks — millions of virtual calls per second, cache misses on vtables.", "Virtual dispatch overhead in hot path — indirect calls prevent inlining and prediction.", "Dynamic polymorphism where static would suffice — all implementations known at compile time.", "CRTP replaced virtuals — calls became direct/inlined, measurable speedup."),
      ],
    },
    {
      id: "crtp-uses",
      title: "CRTP in practice",
      simpler: "CRTP powers real STL machinery: enable_shared_from_this, iterator categories, and expression templates. It's how 'add this behavior to your class' mixins work.",
      blocks: [
        text("cu-1", `CRTP appears throughout the STL:\n\n- \`std::enable_shared_from_this<T>\` — CRTP mixin giving shared_ptr self-reference\n- Iterator categories — \`iterator_facade\`-style CRTP bases\n- Expression templates — lazy evaluation in numeric libraries\n\nPattern: base provides behavior, derived provides the 'missing piece' — base calls it via static_cast.`),
        { id: "cu-code", type: "code", lang: "cpp", runnable: false, source: `// enable_shared_from_this is CRTP:
class Node : public std::enable_shared_from_this<Node> {
  // can call shared_from_this() safely
};` },
        question("q-cu", "mixin", "enable_shared_from_this uses CRTP to...", {
          self: "Let an object get a shared_ptr to itself safely",
          copy: "Enable copying",
          move: "Enable moving",
        }, "self", "CRTP base tracks the owning shared_ptr — derived calls shared_from_this() without storing it.", { difficulty: 3 }),
      ],
    },
    {
      id: "policy",
      title: "Policy-based design",
      simpler: "Instead of one class doing everything, compose it from small 'policy' types — each handling one concern. template<class AllocPolicy, class LogPolicy> class Service — swap policies by changing template args.",
      blocks: [
        text("pol-1", `**Policy-based design**: a class template takes small policy types as parameters — each policy provides one aspect of behavior.\n\n\`template<class T, class Allocator, class Logger> class Cache\` — allocator handles memory, logger handles output. Policies are compile-time — zero overhead, fully inlinable.\n\nUsed in STL: \`std::vector<T, Allocator>\` — allocator is a policy.`),
        { id: "pol-code", type: "code", lang: "cpp", runnable: false, source: `struct HeapAlloc { void* alloc(size_t n){ return ::operator new(n); } };
struct PoolAlloc { void* alloc(size_t n){ return pool_.get(n); } };

template<class T, class Alloc>
class Container { Alloc alloc_; /* uses alloc_ */ };

Container<int, HeapAlloc> a;   // heap version
Container<int, PoolAlloc> b;   // pool version — same code` },
        question("q-pol", "policy-design", "Policy-based design provides...", {
          compile: "Compile-time behavior composition — swap policies via template args",
          runtime: "Runtime swapping",
          inherit: "Inheritance",
        }, "compile", "Policies are template params — different types = different behavior, zero cost.", { difficulty: 2 }),
        realCase("pol-case", "The allocator that wasn't STL", "A game engine needed custom allocators per subsystem — some pooled, some arena, some heap. Writing separate container classes for each was unmaintainable.", "Behavior baked into container classes — couldn't reuse across allocation strategies.", "Each allocation strategy required its own container implementation.", "Policy-based design: template<class T, class Allocator> — one container, pluggable allocators."),
      ],
    },
    {
      id: "tradeoffs",
      title: "When CRTP/policy vs virtual",
      simpler: "CRTP and policies are compile-time — faster, smaller, but fixed. Virtual is runtime — flexible, but slower. Choose: hot paths and known types → CRTP; plugins and runtime selection → virtual.",
      blocks: [
        text("tr-1", `**Decision guide**:\n\n- **CRTP/policy**: hot paths, all types known at compile time, need inlining, value semantics\n- **Virtual**: plugins, runtime type selection, heterogeneous collections, ABI boundaries\n\nCRTP can't do runtime polymorphism — \`Base*\` can't point to different Derived types meaningfully. Virtual can't match CRTP's zero-cost inlining.`),
        { id: "tr-code", type: "code", lang: "cpp", runnable: false, source: `// CRTP — compile-time, fast:
template<class D> struct Shape { double area() { return static_cast<D*>(this)->compute(); } };
// Can't store Shape<A> and Shape<B> in same vector<Shape*>

// Virtual — runtime, flexible:
struct ShapeV { virtual double area() = 0; };
// vector<ShapeV*> holds any derived — runtime dispatch` },
        question("q-tr", "crtp-limits", "CRTP can't...", {
          runtime: "Select implementation at runtime — static binding only",
          fast: "Be fast",
          inline: "Be inlined",
        }, "runtime", "CRTP resolves at compile time — no runtime type selection. Use virtual for that.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "CRTP for static polymorphism in hot paths — zero overhead",
      "Policy-based design for compile-time behavior composition",
      "Mixins (enable_shared_from_this, iterator facades)",
      "When all types are known at compile time",
      "When inlining matters more than runtime flexibility",
      "STL-style allocator/container customization",
    ],
    avoid: [
      "CRTP when runtime type selection is needed — use virtual",
      "CRTP through base pointers expecting polymorphism",
      "Policy explosion — too many template params hurt readability",
      "CRTP when interface enforcement matters — base can't verify derived implements methods",
      "Templates for ABI boundaries — use virtual or type erasure",
    ],
  },

  explain: {
    prompt: "Explain CRTP and policy-based design: how static polymorphism works, where CRTP appears in the STL, and when to choose it over virtual functions.",
    modelAnswer: "CRTP: class Derived : Base<Derived> — base calls derived methods via static_cast<Derived*>, resolved at compile time. No vtable, fully inlinable, zero overhead — but static binding only. Powers enable_shared_from_this, iterator categories, expression templates. Policy-based design: template<class T, class Policy...> composes behavior from small interchangeable types — like vector's Allocator parameter. Choose CRTP/policy for hot paths with known types; virtual for plugins, runtime selection, heterogeneous collections. CRTP can't do runtime polymorphism; virtual can't match its zero-cost inlining.",
  },

  reviewQuestions: [
    reviewQuestion("r-crtp", "crtp", "CRTP = ...", { static: "Static polymorphism via Base<Derived>", virtual: "Virtual functions", runtime: "Runtime dispatch" }, "static", "Compile-time resolution, no vtable."),
    reviewQuestion("r-cost", "static-polymorphism", "CRTP advantage over virtual...", { zero: "Zero overhead, inlinable", flexible: "More flexible", simple: "Simpler" }, "zero", "Direct calls — no indirect dispatch."),
    reviewQuestion("r-mixin", "mixin", "enable_shared_from_this uses...", { crtp: "CRTP mixin", virtual: "Virtual", policy: "Policy" }, "crtp", "Base tracks owning shared_ptr."),
    reviewQuestion("r-pol", "policy-design", "Policy-based design = ...", { compile: "Compile-time behavior via template params", runtime: "Runtime", inherit: "Inheritance" }, "compile", "Swap policies by changing template args."),
    reviewQuestion("r-limit", "crtp-limits", "CRTP limitation...", { static: "No runtime type selection", slow: "Slow", mem: "Memory" }, "static", "Static binding only."),
    reviewQuestion("r-choose", "crtp-limits", "Choose virtual over CRTP when...", { runtime: "Runtime type selection needed", fast: "Speed needed", simple: "Simplicity" }, "runtime", "Plugins, heterogeneous collections."),
  ],

  summary: [
    "CRTP = Base<Derived> — static polymorphism, no vtable",
    "Compile-time dispatch — zero overhead, fully inlinable",
    "Powers STL mixins: enable_shared_from_this, iterators",
    "Policy design = compile-time behavior composition",
    "CRTP can't do runtime polymorphism — use virtual",
    "Choose by: known types + hot path → CRTP; plugins → virtual",
  ],

  sources: [
    { label: "cppreference: CRTP", url: "https://en.cppreference.com/w/cpp/language/crtp" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "cppreference: enable_shared_from_this", url: "https://en.cppreference.com/w/cpp/memory/enable_shared_from_this" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
