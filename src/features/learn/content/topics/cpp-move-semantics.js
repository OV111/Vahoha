// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-move-semantics",
  title: "C++ move semantics and value categories",
  mystery: "std::move(v) was called on a vector — and v still held all its elements. The 'move' function didn't move anything. The programmer then used v assuming it was empty, and the program corrupted silently. What does std::move actually do?",
  minutes: 50,
  lang: "cpp",
  requires: ["cpp-classes", "cpp-memory"],

  shortAnswer:
    "Every expression is an lvalue (named), prvalue (temporary) or xvalue (expiring) — the category picks the overload. std::move doesn't move: it's a cast to xvalue that lets the move constructor steal resources in O(1). Moved-from objects are valid but unspecified. Returning prvalues is guaranteed elided since C++17; std::forward preserves value category through wrappers; noexcept moves let containers move instead of copy.",

  ideas: [
    { id: "value-categories", text: "Every expression is an lvalue (named/addressable), prvalue (temporary) or xvalue (expiring value) — this decides what binds to it" },
    { id: "move-cast", text: "std::move is a cast to xvalue, not a move — it just enables the move overload; the actual move happens in the constructor" },
    { id: "moved-from", text: "A moved-from object is valid but unspecified — you may destroy or assign it, but never assume its contents" },
    { id: "copy-elision", text: "Returning locals/temporaries often skips the copy entirely (NRVO/guaranteed elision since C++17)" },
    { id: "forwarding", text: "std::forward<T> restores the original value category — perfect forwarding passes lvalues as lvalues, rvalues as rvalues" },
    { id: "noexcept-move", text: "Move constructors should be noexcept — otherwise std::vector copies instead of moves on reallocation" },
  ],

  misconceptions: [
    {
      id: "move-empties",
      belief: "std::move empties the object it is called on",
      correction: "std::move only casts to xvalue. The object is unchanged until a move constructor/assignment actually runs — and even then it's 'valid but unspecified', not guaranteed empty.",
    },
    {
      id: "move-everything",
      belief: "You should std::move everything that can be moved to make code faster",
      correction: "Moving is for transferring ownership when the source won't be used. Moving a value you'll read later forces a copy or leaves you with unspecified state. Premature std::move is a classic pessimization.",
    },
    {
      id: "rvalue-ref-var",
      belief: "An rvalue reference variable can be used like an lvalue forever",
      correction: "T&& named variables are lvalues — using them after a move gives the moved-from state. std::move must be reapplied for each transfer.",
    },
    {
      id: "elision-always",
      belief: "Copy elision is optional so you must write efficient copy code anyway",
      correction: "Guaranteed elision applies to prvalues since C++17 — returning a temporary or constructing in place can't be copied. But NRVO for named locals is still optional.",
    },
    {
      id: "forwarding-ref",
      belief: "T&& in a template always means rvalue reference",
      correction: "In a deduced context T&& is a forwarding reference — it binds to both lvalues and rvalues, with T deducing to T& for lvalues. That's the basis of perfect forwarding.",
    },
  ],

  sections: [
    {
      id: "categories",
      title: "Value categories",
      simpler:
        "Think of values as packages: prvalues are packages still at the warehouse (temporaries), lvalues are packages sitting on your desk with an address (named variables), xvalues are packages marked 'about to leave' — they can only be moved, not copied.",
      blocks: [
        text(
          "cat-1",
          `Every expression has a **value category** that decides what can bind to it:

- **lvalue** — named, addressable: variables, \`*p\`, \`arr[i]\`. Binds to \`T&\` and \`const T&\`.
- **prvalue** — a temporary/materialized value: \`42\`, \`T{}\`, function returns by value. Binds to \`const T&\` and \`T&&\`.
- **xvalue** — an "expiring" value, usually the result of \`std::move\`: binds to \`T&&\` but not \`T&\`.

Overload resolution uses these: \`void f(T&)\` vs \`void f(T&&)\` — lvalues pick the first, temporaries and std::move results pick the second.`,
        ),
        {
          id: "cat-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `void take(T &l);    // lvalues only
void take(T &&r);   // temporaries + xvalues

T obj;
take(obj);          // lvalue -> take(T&)
take(T{});          // prvalue -> take(T&&)
take(std::move(obj)); // xvalue -> take(T&&)`,
        },
        question(
          "q-cat",
          "value-categories",
          "Which overload does `take(std::move(obj))` pick?",
          {
            rref: "take(T&&) — std::move produces an xvalue",
            lref: "take(T&) — obj is still named",
            constref: "Neither — it won't compile",
          },
          "rref",
          "std::move casts obj to xvalue, which binds to T&&. The lvalue overload loses.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "move-basics",
      title: "std::move and the move constructor",
      simpler:
        "std::move doesn't move anything — it's a sticky note saying 'this package is leaving'. The move constructor reads the note and steals the contents (usually a pointer swap) instead of deep-copying.",
      blocks: [
        text(
          "move-1",
          `\`std::move(x)\` is just \`static_cast<T&&>(x)\` — a cast to xvalue. Nothing moves until an overload takes it. When you write \`v2 = std::move(v1)\`, overload resolution picks the **move constructor/assignment**, which typically steals the resource: copy the pointer, null out the source's pointer. O(1) instead of copying every element.

The moved-from object is **valid but unspecified** — you can destroy it or assign to it, but its contents are unknown. Standard containers guarantee moved-from vectors are empty in practice, but the standard only promises 'valid'.`,
        ),
        {
          id: "move-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `class Buffer {
public:
  Buffer(const Buffer &o) { /* deep copy — expensive */ }
  Buffer(Buffer &&o) noexcept
      : data_(o.data_), size_(o.size_) {
    o.data_ = nullptr;   // steal, leave source empty
    o.size_ = 0;
  }
private:
  int *data_;
  size_t size_;
};

Buffer a = makeBuffer();
Buffer b = std::move(a);  // steals a's pointer — O(1)`,
        },
        question(
          "q-move-state",
          "move-cast",
          "After `Buffer b = std::move(a)`, what is guaranteed about `a`?",
          {
            valid: "Valid but unspecified — safe to destroy or assign, contents unknown",
            empty: "Definitely empty",
            same: "Unchanged — move did nothing",
          },
          "valid",
          "Moved-from means 'valid but unspecified'. Relying on it being empty is a bug waiting to happen.",
          { difficulty: 2 },
        ),
        realCase(
          "premature-move",
          "The vector that lost its data",
          "A function returned `std::move(result)` 'for performance'. Callers sometimes used the returned vector and sometimes the original — both looked fine in review.",
          "Intermittent empty results: std::move marked result as xvalue, the return moved from it, and any later read of result got moved-from state — often empty.",
          "Premature std::move: the function author moved a value the caller might still need. Move only when ownership actually transfers.",
          "Removed the std::move — returning a local already triggers move/copy elision; the extra cast only hurt.",
        ),
      ],
    },
    {
      id: "elision",
      title: "Copy elision and RVO",
      simpler:
        "Sometimes the compiler just... doesn't copy. Returning a fresh object can construct it directly in the caller's space — no copy, no move, guaranteed since C++17 for temporaries.",
      blocks: [
        text(
          "elide-1",
          `**Guaranteed elision** (C++17): returning a prvalue — \`return T{}\` or \`return f()\` where f returns by value — constructs the result directly in the caller's storage. No copy or move is even *eligible*; copy/move constructors aren't called. This is why C++17 made copy elision mandatory for prvalues.

**NRVO** (named return value optimization): \`T f() { T x; ...; return x; }\` — the compiler *may* construct x directly in the return slot. It's optional but universal in practice. The rule: return by value freely — elision makes it cheap, and when it doesn't apply, move semantics kick in.`,
        ),
        {
          id: "elide-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::vector<int> make() {
  return {1, 2, 3};   // prvalue -> guaranteed elision, no copy
}

std::string greet() {
  std::string s = "hi";
  return s;            // NRVO likely — s built in return slot
}

// Both return BY VALUE — cheap thanks to elision + moves`,
        },
        question(
          "q-elide",
          "copy-elision",
          "Since C++17, returning `T{}` from a function...",
          {
            guaranteed: "Guaranteed elision — the object is constructed directly in the caller's storage",
            optional: "Still optional — copy may happen",
            move: "Always requires a move constructor",
          },
          "guaranteed",
          "Prvalue returns are guaranteed elided since C++17 — copy/move ctors aren't even candidates.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "forwarding",
      title: "Perfect forwarding",
      simpler:
            "A forwarding function is a mailroom: it must pass each package along exactly as it arrived — some need signature (lvalue), some are already packed to ship (rvalue). std::forward preserves which.",
      blocks: [
        text(
          "fwd-1",
          `A template parameter \`T&&\` in a deduced context is a **forwarding reference** — it binds to lvalues *and* rvalues. Inside, \`T\` deduces to \`U&\` for lvalues, \`U\` for rvalues.

To pass the argument on with its original category intact, use \`std::forward<T>(arg)\` — it casts back to \`T&&\`, restoring lvalueness or rvalueness. Without it, the named parameter is always an lvalue and the move overload never fires — the classic perfect-forwarding bug.`,
        ),
        {
          id: "fwd-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `template <typename T>
void wrapper(T &&arg) {
  // T deduced: U& for lvalue, U for rvalue
  callee(std::forward<T>(arg));  // preserves category
}

int x = 5;
wrapper(x);          // T = int&, forwards as lvalue
wrapper(42);         // T = int, forwards as rvalue

// Bug: callee(arg) always passes lvalue — moves never happen`,
        },
        question(
          "q-forward",
          "forwarding",
          "Why does `callee(arg)` inside a forwarding function break perfect forwarding?",
          {
            named: "Named variables are always lvalues — the rvalue category is lost without std::forward",
            type: "arg has no type",
            const: "It adds const",
          },
          "named",
          "A named rvalue-reference variable is an lvalue. std::forward<T> restores the deduced category.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "noexcept-vector",
      title: "noexcept moves and std::vector",
      simpler:
        "std::vector grows by allocating new storage and moving elements. If a move can throw, the vector must copy instead — strong exception guarantee. Mark your move noexcept and the vector trusts it.",
      blocks: [
        text(
          "noex-1",
          `When \`std::vector\` reallocates, it moves elements to the new buffer. If an element's move constructor can throw, the vector faces a problem: some elements moved, some didn't — the strong guarantee requires copying instead. So **vector uses move only if it's noexcept**; otherwise it copies.

Mark move constructors and move assignments \`noexcept\` — moving should steal pointers, not allocate. The Rule of Five in modern C++: destructor, copy ctor, copy assign, **noexcept** move ctor, **noexcept** move assign. A throwing move is almost always a bug anyway.`,
        ),
        {
          id: "noex-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `struct Element {
  Element(Element &&) noexcept;            // vector will MOVE
  // Element(Element &&);                  // vector would COPY
};

std::vector<Element> v;
v.reserve(100);
for (int i = 0; i < 100; ++i)
  v.emplace_back();  // reallocation moves, not copies`,
        },
        question(
          "q-noexcept",
          "noexcept-move",
          "Why does std::vector check noexcept on move constructors?",
          {
            strong: "If a move throws mid-reallocation, the vector can't maintain its strong guarantee — so it copies instead",
            speed: "noexcept moves are faster",
            legal: "It's required by the standard",
          },
          "strong",
          "Copying is the fallback that preserves the strong guarantee when moves might throw.",
          { difficulty: 3 },
        ),
        realCase(
          "move-copy-case",
          "The reallocation that copied everything",
          "Profiling showed a hot loop spending 40% of time in a 'move' that was actually a deep copy. The type had a move constructor — it just wasn't marked noexcept.",
          "std::vector detected the potentially-throwing move and fell back to copy semantics on every reallocation — O(n) deep copies instead of O(1) pointer steals.",
          "The move constructor could throw (it allocated), so vector couldn't use it during reallocation without breaking exception safety.",
          "Made the move noexcept by stealing the pointer instead of allocating — vector now moves, reallocation became ~free.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Return by value — elision and moves make it cheap",
      "std::move only at the point ownership actually transfers",
      "noexcept on move ctor/assignment so containers move, not copy",
      "std::forward<T> in perfect-forwarding wrappers",
      "Move-only types (unique_ptr, threads, files) for unique resources",
      "Treat moved-from objects as valid-but-unspecified — destroy or reassign only",
    ],
    avoid: [
      "std::move on values you'll use again — moved-from state is unspecified",
      "Premature std::move in returns — elision already handles it",
      "Move constructors that allocate or throw — mark them noexcept or don't move",
      "Assuming moved-from containers are empty — valid, but unspecified",
      "Copying large objects when a move or const& would do",
    ],
  },

  explain: {
    prompt:
      "Explain C++ value categories, what std::move actually does, move ctor/assignment, copy elision/RVO, perfect forwarding, and noexcept moves.",
    modelAnswer:
      "Every expression is an lvalue (named/addressable), prvalue (temporary) or xvalue (expiring). std::move is just a cast to xvalue — it doesn't move; it enables the move overload. Move constructors/assignment steal resources (pointer swap) in O(1) instead of deep-copying, leaving the source valid-but-unspecified. Copy elision: returning prvalues is guaranteed elided since C++17; NRVO for named returns is optional but universal. Perfect forwarding: T&& in deduced contexts binds both categories, and std::forward<T> restores the original category through wrappers — named variables are always lvalues without it. noexcept moves matter because std::vector falls back to copying if a move might throw, preserving its strong guarantee.",
  },

  reviewQuestions: [
    reviewQuestion("r-cat", "value-categories", "An xvalue is...", {
      expiring: "An expiring value — binds to T&& but not T&",
      named: "A named variable",
      temp: "A temporary that can't be moved",
    }, "expiring", "xvalues are the 'about to leave' category — std::move produces them.", { difficulty: 2 }),
    reviewQuestion("r-move-cast", "move-cast", "std::move actually...", {
      cast: "Casts to xvalue — enables the move overload, moves nothing itself",
      moves: "Moves the object's contents",
      empties: "Empties the source",
    }, "cast", "It's static_cast<T&&> — the move happens in the constructor that receives it.", { difficulty: 1 }),
    reviewQuestion("r-moved-from", "moved-from", "A moved-from object is...", {
      valid: "Valid but unspecified — destroy or assign, don't read",
      empty: "Guaranteed empty",
      dead: "Destroyed",
    }, "valid", "The standard promises validity, not contents.", { difficulty: 1 }),
    reviewQuestion("r-elision", "copy-elision", "Guaranteed elision applies to...", {
      prvalue: "Returning prvalues — no copy/move since C++17",
      named: "All returns",
      params: "Function parameters",
    }, "prvalue", "Prvalue returns construct directly in caller storage — mandatory since C++17.", { difficulty: 2 }),
    reviewQuestion("r-forward", "forwarding", "std::forward is needed because...", {
      lvalue: "Named variables are always lvalues — forward restores the deduced category",
      move: "It moves faster",
      const: "It removes const",
    }, "lvalue", "Without forward, rvalue arguments degrade to lvalues and move overloads never fire.", { difficulty: 3 }),
    reviewQuestion("r-noexcept", "noexcept-move", "std::vector copies instead of moves when...", {
      throw: "The move constructor isn't noexcept — strong guarantee requires it",
      size: "The vector is large",
      type: "The type is trivial",
    }, "throw", "A throwing move mid-reallocation can't maintain strong guarantee — vector falls back to copy.", { difficulty: 3 }),
  ],

  summary: [
    "Value categories: lvalue (named), prvalue (temporary), xvalue (expiring) — they pick overloads",
    "std::move is a cast to xvalue, not a move — the move ctor does the stealing",
    "Moved-from = valid but unspecified; never assume contents",
    "Return by value — guaranteed elision for prvalues, NRVO usually applies",
    "Perfect forwarding needs std::forward<T> to preserve lvalue/rvalue category",
    "Mark moves noexcept or containers silently copy instead",
  ],

  sources: [
    { label: "cppreference: Value categories", url: "https://en.cppreference.com/w/cpp/language/value_category" },
    { label: "cppreference: std::move", url: "https://en.cppreference.com/w/cpp/utility/move" },
    { label: "cppreference: Guaranteed copy elision", url: "https://en.cppreference.com/w/cpp/language/copy_elision" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
    { label: "Effective Modern C++ (Meyers)", url: "https://www.aristeia.com/books.html" },
  ],
};
