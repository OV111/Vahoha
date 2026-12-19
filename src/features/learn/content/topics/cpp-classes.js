// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-classes",
  title: "C++ classes, OOP and RAII",
  mystery: "A base-class pointer held a Derived object, delete was called on it — and the Derived destructor never ran. The program 'worked', leaked quietly, and corrupted memory weeks later. The class hierarchy compiled perfectly. What did the compiler assume it knew?",
  minutes: 55,
  lang: "cpp",
  requires: ["cpp-memory"],

  shortAnswer:
    "A class bundles data and member functions behind public/private/protected. Constructors initialize, destructors run at scope end on every path — pairing them gives RAII. Virtual functions dispatch through a vtable; polymorphic bases need virtual destructors. The Rule of Zero says RAII members need no special members; the Rule of Five covers raw resources — prefer composition over inheritance except for substitutable types.",

  ideas: [
    { id: "class-basics", text: "class = data + member functions; public/private/protected gate access; members default private in class" },
    { id: "ctor-dtor", text: "Constructors initialize, destructors destroy at scope end — RAII pairs acquisition with release so cleanup always runs" },
    { id: "virtual-dispatch", text: "Virtual functions dispatch through the vtable at runtime; the most-derived override wins" },
    { id: "virtual-dtor", text: "Deleting a derived object through a base pointer without a virtual destructor skips the derived destructor — UB" },
    { id: "rule-five", text: "Rule of Zero: no resources, no special members. Rule of Three/Five: manage a resource, define all five (or use RAII members)" },
    { id: "composition", text: "Prefer composition and interfaces over deep inheritance — has-a beats is-a for most design" },
  ],

  misconceptions: [
    {
      id: "class-public",
      belief: "Class members are public by default like in a struct",
      correction: "class defaults to private; struct defaults to public. Access specifiers gate what outside code can touch — that's the whole point of encapsulation.",
    },
    {
      id: "virtual-speed",
      belief: "Virtual functions are basically free — the compiler inlines them like normal calls",
      correction: "Virtual calls go through the vtable — an indirect call the compiler usually can't devirtualize or inline. Hot paths sometimes prefer templates (CRTP) for static dispatch.",
    },
    {
      id: "dtor-automatic-derived",
      belief: "A derived destructor always runs when you delete through a base pointer",
      correction: "Only if the base destructor is virtual. Without it the compiler calls only the base destructor — the derived part leaks and it's undefined behavior.",
    },
    {
      id: "rule-five-always",
      belief: "Every class must define all five special member functions",
      correction: "That's the Rule of Five trap. If your class owns no raw resource, the Rule of Zero says define none — the compiler-generated ones do the right thing.",
    },
    {
      id: "inheritance-default",
      belief: "Inheritance is the default way to reuse code in C++",
      correction: "Composition is usually better: it doesn't couple the classes, doesn't break when the base changes, and doesn't impose the base's interface on you.",
    },
  ],

  sections: [
    {
      id: "class-basics",
      title: "Classes and access",
      simpler:
        "A class is a blueprint: data fields plus the functions allowed to touch them. public is the shop front, private is the back room, protected is the back room your subclasses may enter.",
      blocks: [
        text(
          "class-1",
          `A class bundles data members with member functions. \`class\` defaults members to **private** (\`struct\` defaults public). Access specifiers:

- \`public\` — anyone can call
- \`private\` — only this class's members and friends
- \`protected\` — this class plus subclasses

Encapsulation isn't about hiding for secrecy — it's about giving the class **invariants**: private state can only change through member functions that enforce the rules. \`this\` is the pointer to the current object inside any member function.`,
        ),
        {
          id: "class-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `class Account {
public:
  Account(double balance) : balance_(balance) {}
  void deposit(double amount) {
    if (amount <= 0) throw std::invalid_argument("amount");
    balance_ += amount;
  }
  double balance() const { return balance_; }
private:
  double balance_;   // only member functions may touch it
};`,
        },
        question(
          "q-access",
          "class-basics",
          "Why keep `balance_` private instead of public?",
          {
            invariant: "So member functions can enforce rules — no negative deposits, no direct tampering",
            secret: "So nobody can read it at all",
            speed: "Private members are faster",
          },
          "invariant",
          "Private state + public member functions = invariants the class controls. Public fields let anyone break them.",
          { difficulty: 1 },
        ),
      ],
    },
    {
      id: "ctor-dtor-rai",
      title: "Constructors, destructors, RAII",
      simpler:
        "A constructor is the moving-in crew; the destructor is the moving-out crew. If the destructor always runs — even when you leave early or an exception flies — whatever you acquired in the constructor is always released.",
      blocks: [
        text(
          "ctor-1",
          `Constructors initialize members (prefer the **member initializer list** \`X() : a(1), b(2) {}\` — it initializes directly instead of default-then-assign). Destructors run when the object dies — at scope end, delete, or unwinding. Because they **always** run, pairing acquisition in the ctor with release in the dtor is **RAII**: the resource's lifetime is bound to the object's.

\`~Account() = default\` or an empty body suffices when members clean themselves up — a \`std::ofstream\` member closes its file in its own destructor. RAII is why C++ code has almost no manual cleanup.`,
        ),
        {
          id: "ctor-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `class File {
public:
  explicit File(const std::string &path)
      : f_(path) {}              // opens — may throw
  ~File() = default;            // f_'s dtor closes it
  // copy deleted so two Files can't own one handle:
  File(const File &) = delete;
private:
  std::ofstream f_;             // RAII member does the work
};

void work() {
  File f("data.txt");
  if (boom()) return;   // f_ still closes — dtor runs
  // exception? same — stack unwinding destroys f
}`,
        },
        question(
          "q-raii",
          "ctor-dtor",
          "What makes RAII reliable where manual cleanup fails?",
          {
            always: "The destructor runs on every exit path — return, break, exception — so release can't be skipped",
            fast: "It's faster than manual cleanup",
            optional: "You can call it early if needed",
          },
          "always",
          "Scope-bound destruction covers every exit path, including exceptions. Manual cleanup only covers the paths you remembered.",
          { difficulty: 1 },
        ),
        realCase(
          "lock-case",
          "The deadlock that a missing unlock caused",
          "A cache layer locked a mutex, then called a function that could throw. On the error path the unlock was skipped — the next reader blocked forever.",
          "Rare deadlocks under error conditions, impossible to reproduce in tests that didn't trigger the throw.",
          "Manual lock/unlock has no 'always' — every exit path must remember it, and exceptions bypass the ones you forgot.",
          "Wrapped the mutex in std::lock_guard — its destructor unlocks on every path, including unwinding.",
        ),
      ],
    },
    {
      id: "virtual",
      title: "Inheritance and virtual functions",
      simpler:
        "Without virtual, the compiler hard-codes which function runs — decided when it compiles. With virtual, each object carries a vtable: a menu of function pointers, and the call looks up the right entry at runtime.",
      blocks: [
        text(
          "virt-1",
          `Mark a base member function \`virtual\` and calls through a base pointer/reference dispatch to the **most-derived override** at runtime — via the **vtable**, a per-class table of function pointers stored with each object. That's how \`Shape *s = new Circle(); s->area();\` calls Circle's area.

Two rules follow. First, a base class used polymorphically needs a **virtual destructor** — otherwise \`delete\` through the base pointer skips the derived destructor (UB). Second, virtual calls are indirect — they cost a vtable lookup and usually can't be inlined, so hot code sometimes prefers static polymorphism (CRTP/templates).`,
        ),
        {
          id: "virt-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `struct Shape {
  virtual double area() const = 0;  // pure virtual
  virtual ~Shape() = default;       // REQUIRED for polymorphic base
};

struct Circle : Shape {
  double r;
  double area() const override { return 3.14159 * r * r; }
};

Shape *s = new Circle{2};
double a = s->area();  // Circle::area via vtable
delete s;              // ~Circle runs — virtual dtor`,
        },
        question(
          "q-vtable",
          "virtual-dispatch",
          "Why does a polymorphic base need a virtual destructor?",
          {
            derived: "Otherwise delete through a base pointer skips the derived destructor — UB and leaks",
            speed: "Virtual destructors are faster",
            vtable: "It's needed to build the vtable",
          },
          "derived",
          "delete s calls whatever the static type's destructor is. Without virtual, ~Circle never runs — members leak, behavior is undefined.",
          { difficulty: 2 },
        ),
        question(
          "q-pure",
          "virtual-dispatch",
          "What does `= 0` on a virtual function mean?",
          {
            abstract: "Pure virtual — the class is abstract and can't be instantiated; subclasses must override",
            zero: "Returns 0",
            delete: "The function is deleted",
          },
          "abstract",
          "Pure virtual makes the class an interface — it defines a contract, not an implementation.",
          { difficulty: 1 },
        ),
        realCase(
          "dtor-case",
          "The plugin that leaked on unload",
          "A plugin SDK returned Shape* objects to host code. The host deleted them through the base pointer — but Shape's destructor wasn't virtual.",
          "Derived destructors never ran. Resources leaked on every plugin unload, and on some builds the vtable pointer was freed before derived members — heap corruption.",
          "Deleting a derived object through a non-virtual base destructor is undefined behavior — the compiler only guarantees the base part is destroyed.",
          "Made ~Shape() virtual. Every derived destructor now runs correctly through base pointers.",
        ),
      ],
    },
    {
      id: "operators-rule",
      title: "Operator overloading and the Rule of Five",
      simpler:
        "Operators are just functions with symbol names — you can teach +, ==, [] to your own types. And if your class holds a raw resource, you must decide who copies it, who moves it, who cleans up: all five, or none of them.",
      blocks: [
        text(
          "ops-1",
          `Operators are member or free functions: \`a + b\` can be \`a.operator+(b)\` or \`operator+(a, b)\`. Overload only operators with obvious meanings — \`+\` for concatenation or addition, never for 'send email'. Keep them symmetric: if \`a + b\` works, \`b + a\` should too, often as a free function.

**The special five**: default ctor, copy ctor, copy assignment, move ctor, move assignment — plus the destructor makes six, but 'Rule of Five' names the resource-managing five. **Rule of Zero**: if members clean themselves up (strings, vectors, smart pointers), write none — compiler-generated ones do the right thing. **Rule of Three/Five**: if you manage a raw resource (owning a pointer), define all five — or better, wrap the resource in an RAII member and drop to Rule of Zero.`,
        ),
        {
          id: "ops-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `struct Vec {
  double x, y;
  Vec operator+(const Vec &o) const { return {x + o.x, y + o.y}; }
  bool operator==(const Vec &o) const { return x == o.x && y == o.y; }
};

// Rule of Zero: string/vector members clean themselves
struct User {
  std::string name;
  std::vector<int> scores;
  // no ctor/dtor/copy/move needed — all generated correctly
};

// Rule of Five territory: owns a raw int*
// -> wrap it in std::unique_ptr and drop back to Rule of Zero`,
        },
        question(
          "q-rule",
          "rule-five",
          "A class stores `int *data` it allocates in the ctor. What's the safest fix?",
          {
            unique: "Replace it with std::unique_ptr<int[]> — the member's destructor frees it, Rule of Zero applies",
            five: "Manually write all five special members",
            public: "Make data public so callers manage it",
          },
          "unique",
          "Owning a raw pointer means writing five correct functions — error-prone. An RAII member makes the compiler do it.",
          { difficulty: 2 },
        ),
        realCase(
          "copy-case",
          "The buffer that double-freed on copy",
          "A Buffer class owned a malloc'd array and defined a destructor that freed it. Copying a Buffer was allowed — two objects, one pointer.",
          "Every copy destroyed the same memory twice. Crashes appeared when Buffers were returned by value or stored in containers.",
          "The class managed a resource but followed neither Rule of Zero nor Five — the compiler-generated copy ctor copied the pointer, creating two owners.",
          "Either deleted the copy operations (move-only) or switched to std::vector which handles all five correctly.",
        ),
      ],
    },
    {
      id: "design",
      title: "Composition, pimpl and non-copyable types",
      simpler:
        "Instead of 'is-a' inheritance, most reuse is 'has-a' composition — a Car has an Engine. The pimpl idiom hides the implementation behind a pointer so the header stays stable. And sometimes you want a type that can't be copied at all.",
      blocks: [
        text(
          "design-1",
          `**Composition over inheritance**: prefer \`class Car { Engine engine_; }\` over \`class Car : Engine\`. Inheritance couples you to the base's interface and breaks when it changes; composition lets you swap parts. Use inheritance for true substitutable types (Shape/Circle), interfaces (abstract bases), and that's mostly it.

**Pimpl** (pointer to implementation): the header declares \`class Foo { struct Impl; Impl *p_; };\` and the .cpp defines Impl. The class layout never exposes internals — you can change Impl freely without recompiling every includer. Costs one indirection and one allocation.

**Non-copyable**: \`Foo(const Foo&) = delete; Foo& operator=(const Foo&) = delete;\` — for types wrapping unique resources (files, threads, mutexes). Often paired with a move constructor so they can still transfer ownership.`,
        ),
        {
          id: "design-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Pimpl: header stays stable
// foo.h
class Foo {
public:
  Foo();
  ~Foo();
  void run();
private:
  struct Impl;        // defined only in foo.cpp
  Impl *p_;
};

// Non-copyable, movable:
class Thread {
public:
  Thread(const Thread &) = delete;
  Thread &operator=(const Thread &) = delete;
  Thread(Thread &&) noexcept;             // movable
  Thread &operator=(Thread &&) noexcept;
};`,
        },
        question(
          "q-compose",
          "composition",
          "When is inheritance the right choice over composition?",
          {
            substitutable: "When the derived really is-a base — substitutable through a base pointer (Shape/Circle)",
            reuse: "Whenever you want to reuse code",
            speed: "When you need maximum performance",
          },
          "substitutable",
          "Inheritance earns its cost for polymorphic substitutability. For code reuse, composition is cheaper and safer.",
          { difficulty: 2 },
        ),
        text(
          "design-2",
          `Multiple inheritance is legal but rare — the **diamond problem** (two paths to the same base subobject) needs \`virtual\` inheritance to resolve. Most designs that 'need' multiple inheritance want composition plus interfaces instead. Keep hierarchies shallow: every level of inheritance is a coupling you maintain forever.`,
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "private members + member functions to enforce invariants",
      "Member initializer lists for construction — direct init, correct order",
      "RAII members (fstream, vector, unique_ptr) so destructors clean up",
      "virtual + virtual destructor for polymorphic hierarchies",
      "Rule of Zero by default; RAII members before writing Rule of Five",
      "Composition for reuse; inheritance only for substitutable types",
    ],
    avoid: [
      "Public data members — they break every invariant the class owns",
      "Non-virtual destructors in polymorphic bases",
      "Deep inheritance trees — prefer composition",
      "Multiple inheritance except for pure interfaces",
      "Operator overloads without obvious meanings",
      "Hand-writing five special members when an RAII member would do",
    ],
  },

  explain: {
    prompt:
      "Explain C++ classes: access control, ctor/dtor and RAII, virtual dispatch and the virtual destructor rule, operator overloading, and the Rule of Zero vs Five.",
    modelAnswer:
      "A class bundles data and member functions; public/protected/private gate access and private state lets the class enforce invariants. Constructors initialize via member initializer lists; destructors run at scope end on every exit path — pairing acquisition with release gives RAII. Virtual functions dispatch through the vtable at runtime; a polymorphic base needs a virtual destructor or deleting through a base pointer is UB. Operators are just functions — overload only with obvious meanings. The Rule of Zero says classes owning only RAII members need no special members; the Rule of Three/Five applies when managing a raw resource — but wrapping it in unique_ptr/vector drops you back to Zero. Prefer composition over inheritance except for true substitutable types; keep hierarchies shallow and avoid multiple inheritance except interfaces.",
  },

  reviewQuestions: [
    reviewQuestion("r-access", "class-basics", "class members default to...", {
      private: "private — struct defaults public",
      public: "public",
      protected: "protected",
    }, "private", "class is private-by-default; that's encapsulation.", { difficulty: 1 }),
    reviewQuestion("r-raii", "ctor-dtor", "RAII works because...", {
      dtor: "The destructor runs on every exit path — return, exception, scope end",
      ctor: "The constructor runs first",
      heap: "It uses the heap",
    }, "dtor", "Scope-bound destruction can't be skipped — that's the guarantee manual cleanup lacks.", { difficulty: 1 }),
    reviewQuestion("r-vtable", "virtual-dispatch", "Virtual calls dispatch via...", {
      vtable: "The vtable — a per-class table of function pointers, looked up at runtime",
      vptr: "A global switch",
      template: "Template metaprogramming",
    }, "vtable", "Each polymorphic object carries a vtable pointer; the call is indirect.", { difficulty: 2 }),
    reviewQuestion("r-vdtor", "virtual-dtor", "Deleting Derived through Base* without virtual ~Base()...", {
      ub: "UB — ~Derived never runs, members leak",
      fine: "Calls ~Derived anyway",
      warn: "Compiler warning only",
    }, "ub", "The static type decides the destructor; without virtual, the derived part is skipped.", { difficulty: 2 }),
    reviewQuestion("r-rule", "rule-five", "A class owns a raw int* it allocated. Best fix?", {
      unique: "std::unique_ptr member — Rule of Zero",
      five: "Write all five special members",
      copy: "Allow copies and free in each",
    }, "unique", "RAII member beats hand-written special members every time.", { difficulty: 2 }),
    reviewQuestion("r-compose", "composition", "Prefer composition over inheritance because...", {
      coupling: "It doesn't couple you to a base interface that can change",
      speed: "It's faster",
      simple: "It's less code",
    }, "coupling", "has-a swaps parts freely; is-a inherits constraints forever.", { difficulty: 1 }),
  ],

  summary: [
    "class = data + member functions; private by default, access specifiers gate the interface",
    "Constructors initialize (member init list), destructors clean up on every path — that's RAII",
    "Virtual functions dispatch through the vtable; polymorphic bases need virtual destructors",
    "Operators are functions — overload only with obvious meanings",
    "Rule of Zero: RAII members need no special members; Rule of Five for raw resources",
    "Composition over inheritance; shallow hierarchies; interfaces via pure virtual",
  ],

  sources: [
    { label: "cppreference: Classes", url: "https://en.cppreference.com/w/cpp/language/class" },
    { label: "cppreference: Virtual functions", url: "https://en.cppreference.com/w/cpp/language/virtual" },
    { label: "cppreference: Special member functions", url: "https://en.cppreference.com/w/cpp/language/copy_constructor" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "Effective Modern C++ (Meyers)", url: "https://www.aristeia.com/books.html" },
  ],
};
