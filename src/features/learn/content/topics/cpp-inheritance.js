// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-inheritance",
  title: "C++ inheritance",
  mystery: "Two classes both inherit from Animal. The diamond passes through two paths to the same base — yet the program prints 'Animal' twice and stores the name twice. How does the compiler lay out one object with two copies of its grandparent?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-memory"],

  shortAnswer:
    "Inheritance models 'is-a' — virtual functions dispatch through a vtable (per-object pointer to function pointers) so the right override runs. Multiple inheritance can create diamond problems (duplicate base subobjects) solved by virtual inheritance. Destructor must be virtual when deleting through a base pointer. Interfaces via pure virtual = abstract classes; prefer composition when you don't need polymorphism.",

  ideas: [
    { id: "vtable", text: "Each polymorphic object has a vptr → vtable of function pointers; virtual calls dispatch through it — one indirect call" },
    { id: "virtual-dtor", text: "Deleting through a base pointer requires a virtual destructor — otherwise only the base part is destroyed (leak/UB)" },
    { id: "pure-virtual", text: "Pure virtual functions (= 0) make a class abstract — it defines an interface, can't be instantiated" },
    { id: "multiple-inheritance", text: "Multiple inheritance is legal but creates ambiguity — the diamond problem needs virtual inheritance" },
    { id: "composition", text: "Composition (has-a) is more flexible than inheritance — prefer it unless polymorphic substitution is needed" },
  ],

  misconceptions: [
    {
      id: "inherit-fast",
      belief: "Inheritance is faster than composition",
      correction: "Virtual calls add indirection — inheritance isn't faster. Composition often optimizes better and is more flexible.",
    },
    {
      id: "delete-safe",
      belief: "delete on a base pointer works if the destructor is public",
      correction: "Without virtual destructor, only the base subobject is destroyed — derived members leak. Always virtual dtor for polymorphic bases.",
    },
    {
      id: "diamond-ok",
      belief: "Multiple inheritance is always fine",
      correction: "Diamond inheritance duplicates the shared base — two 'name' fields, ambiguous access. Virtual inheritance fixes it at a cost.",
    },
    {
      id: "interface-class",
      belief: "Interfaces need special syntax in C++",
      correction: "A class with only pure virtual functions IS an interface — no special keyword needed.",
    },
  ],

  sections: [
    {
      id: "vtable",
      title: "How virtual dispatch works",
      simpler: "Each polymorphic object carries a pointer to a table of function pointers (the vtable). A virtual call looks up the right function in the table at runtime — that's how `animal.speak()` calls Dog::speak vs Cat::speak.",
      blocks: [
        text("vt-1", `When a class has virtual functions, each object gets a hidden **vptr** pointing to its class's **vtable** — an array of function pointers. Virtual calls go through the vtable: one indirect call, chosen at runtime by the object's dynamic type.\n\n\`\`\`cpp\nclass Animal { public: virtual void speak() {} virtual ~Animal() = default; };\nclass Dog : public Animal { public: void speak() override {} };\nAnimal *a = new Dog;\na->speak();  // vtable lookup → Dog::speak\n\`\`\`cpp\n\nCost: vptr per object (+8 bytes), indirect call (can't inline, can't predict branch as well).`),
        { id: "vt-code", type: "code", lang: "cpp", runnable: false, source: `// vtable layout (conceptual):
// Dog object: [vptr] [members...]
// vptr → Dog vtable: [~Dog][speak=Dog::speak]
// Animal vtable: [~Animal][speak=Animal::speak]

Animal *a = new Dog();
a->speak();     // loads vptr, calls slot — Dog::speak
a->Animal::speak();  // qualified — bypasses vtable` },
        question("q-vt", "vtable", "How does a virtual call find the right function?", {
          table: "vptr → vtable of function pointers — indirect call at runtime",
          if: "if-else chain",
          name: "By function name",
        }, "table", "The vtable maps virtual calls to the dynamic type's overrides.", { difficulty: 2 }),
      ],
    },
    {
      id: "dtor-interface",
      title: "Virtual destructors and interfaces",
      simpler: "If you delete a Dog through an Animal pointer, C++ only knows it's an Animal — without a virtual destructor it destroys just the Animal part, leaking the Dog. A 'pure virtual' function (= 0) makes a class an interface you can't instantiate.",
      blocks: [
        text("di-1", `**Virtual destructor**: deleting via a base pointer only calls the base destructor unless it's virtual — derived members leak (or worse, UB). Rule: any class with virtual functions gets a virtual destructor.\n\n**Pure virtual** \`virtual void f() = 0;\` makes the class abstract — it defines an interface, cannot be instantiated. Derived classes must override (or stay abstract).`),
        { id: "di-code", type: "code", lang: "cpp", runnable: false, source: `class Animal {
public:
  virtual ~Animal() = default;   // REQUIRED for polymorphic base
  virtual void speak() = 0;      // pure — interface
};

Animal *a = new Dog();
delete a;   // virtual dtor → ~Dog runs → members freed

class Shape {  // interface
public:
  virtual double area() const = 0;
  virtual ~Shape() = default;
};` },
        question("q-dtor", "virtual-dtor", "Why must a polymorphic base have a virtual destructor?", {
          delete: "delete via base pointer must destroy the derived object fully",
          speed: "It's faster",
          style: "Style rule only",
        }, "delete", "Without virtual dtor, delete through base pointer only destroys the base — derived members leak.", { difficulty: 1 }),
        realCase("dtor-case", "The leaked Dog", "A factory returned `Animal*` for various animals. Shutdown deleted them via `Animal*` — Dogs and Cats freed only their base subobject.", "Non-virtual destructor: ~Animal ran, ~Dog never did — Dog's members leaked per deletion.", "Polymorphic base without virtual destructor — delete dispatched statically to ~Animal.", "Added virtual ~Animal() = default — delete now dispatches to the real destructor."),
      ],
    },
    {
      id: "multiple",
      title: "Multiple and diamond inheritance",
      simpler: "Inheriting from two parents that share a grandparent creates two copies of the grandparent — like inheriting two copies of grandma's house. 'virtual inheritance' makes them share one copy.",
      blocks: [
        text("mi-1", `**Multiple inheritance**: \`class C : public A, public B\` inherits both. Problem: if A and B both inherit Base, C gets TWO Base subobjects — ambiguous access, duplicated state.\n\n**Diamond**: A and B both derive from Base; C derives from A and B. \`virtual public Base\` makes A and B share ONE Base subobject in C.\n\nMultiple inheritance is rare in practice — interfaces (pure virtual) are the common case.`),
        { id: "mi-code", type: "code", lang: "cpp", runnable: false, source: `class Base { public: int id; };
class A : public Base {};
class B : public Base {};
class C : public A, public B {};

C c;
c.id = 5;   // ERROR — ambiguous: A::Base or B::Base?

// Fix: virtual inheritance
class A : virtual public Base {};
class B : virtual public Base {};
class C : public A, public B {};  // ONE Base now` },
        question("q-diamond", "multiple-inheritance", "The diamond problem is...", {
          dup: "Two Base subobjects in C — ambiguous access; virtual inheritance fixes it",
          none: "No problem",
          slow: "Just slow",
        }, "dup", "A and B each carry a Base — C has two unless inheritance is virtual.", { difficulty: 3 }),
        realCase("diamond-case", "The plugin with two identities", "A plugin class inherited from two interfaces that shared a common base — state was stored twice and lookups hit the wrong copy.", "Duplicate base subobject — writes went to one Base, reads checked the other.", "Diamond inheritance without virtual base — two independent Base instances.", "Made the shared base virtual — single subobject, unambiguous access."),
      ],
    },
    {
      id: "composition",
      title: "Composition over inheritance",
      simpler: "Inheritance locks you into 'is-a' forever — the derived class IS the base, forever coupled. Composition ('has-a') lets you swap parts, test independently, and avoid fragile base class problems.",
      blocks: [
        text("comp-1", `The C++ Core Guidelines prefer **composition over inheritance**: inheritance is a strong coupling — derived classes depend on base internals, base changes break derived, and you can't swap implementations.\n\nUse inheritance for genuine 'is-a' polymorphism (interfaces, substitutable types). Use composition for 'has-a' and 'uses-a' — it's more flexible, testable, and doesn't suffer the fragile base class problem.`),
        { id: "comp-code", type: "code", lang: "cpp", runnable: false, source: `// Inheritance — rigid coupling:
class Report : public Formatter { /* IS a formatter forever */ };

// Composition — flexible:
class Report {
  Formatter& fmt;  // HAS a formatter — swappable
public:
  Report(Formatter& f) : fmt(f) {}
};` },
        question("q-comp", "composition", "When prefer composition over inheritance?", {
          has: "'Has-a' relationships and swappable parts — inheritance only for real polymorphism",
          never: "Never use inheritance",
          always: "Always use inheritance",
        }, "has", "Composition decouples — use inheritance only when polymorphic substitution is the point.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Virtual functions + virtual destructor for polymorphic hierarchies",
      "Pure virtual interfaces for substitutable types",
      "virtual inheritance for diamonds — or better, avoid the diamond",
      "Composition for 'has-a' — prefer it to inheritance",
      "override keyword on every override — catches signature mismatches",
      "final to seal classes/virtuals when extension isn't intended",
    ],
    avoid: [
      "Non-virtual destructor on polymorphic bases — delete leaks",
      "Deep inheritance hierarchies — fragile base class problem",
      "Diamond inheritance without virtual base",
      "Multiple inheritance for code reuse — use composition",
      "Virtual calls in hot paths without need — indirect call cost",
    ],
  },

  explain: {
    prompt: "Explain C++ inheritance: vtables and virtual dispatch, virtual destructors, pure virtual interfaces, the diamond problem, and why composition is preferred.",
    modelAnswer: "Polymorphic objects carry a vptr to a vtable of function pointers — virtual calls dispatch through it at runtime (one indirect call). Deleting through a base pointer requires a virtual destructor or the derived part leaks. Pure virtual functions (= 0) make abstract interfaces. Multiple inheritance can create diamond problems — duplicate base subobjects fixed by virtual inheritance at a cost. The Core Guidelines prefer composition over inheritance: 'is-a' polymorphism is the legitimate use; 'has-a' should be composition — more flexible, testable, avoids fragile base class coupling.",
  },

  reviewQuestions: [
    reviewQuestion("r-vt", "vtable", "Virtual dispatch works via...", { table: "vptr → vtable of function pointers", if: "if-else", name: "Name lookup" }, "table", "Runtime indirect call through the vtable."),
    reviewQuestion("r-dtor", "virtual-dtor", "Polymorphic base needs virtual destructor because...", { delete: "delete via base must destroy derived fully", speed: "Faster", style: "Style" }, "delete", "Otherwise only base subobject destroyed — leak."),
    reviewQuestion("r-pure", "pure-virtual", "Pure virtual function (= 0)...", { abstract: "Makes class abstract — interface, can't instantiate", error: "Compile error", slow: "Slower" }, "abstract", "Derived must override or stay abstract."),
    reviewQuestion("r-diamond", "multiple-inheritance", "Diamond problem...", { dup: "Two base subobjects — virtual inheritance fixes", none: "No issue", slow: "Slow" }, "dup", "Shared base duplicated unless virtual."),
    reviewQuestion("r-comp", "composition", "Prefer composition because...", { flexible: "Decoupled, testable, swappable parts", fast: "Faster", simple: "Simpler syntax" }, "flexible", "Inheritance is strong coupling — composition is flexible."),
  ],

  summary: [
    "vptr → vtable enables runtime virtual dispatch",
    "Polymorphic base REQUIRES virtual destructor",
    "Pure virtual = interface; can't instantiate abstract classes",
    "Diamond → duplicate bases; virtual inheritance or avoid",
    "Composition over inheritance per Core Guidelines",
    "override/final catch signature errors at compile time",
  ],

  sources: [
    { label: "cppreference: Inheritance", url: "https://en.cppreference.com/w/cpp/language/derived_class" },
    { label: "cppreference: Virtual functions", url: "https://en.cppreference.com/w/cpp/language/virtual" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "cppreference: Multiple inheritance", url: "https://en.cppreference.com/w/cpp/language/inheritance" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
