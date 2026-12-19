// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-error-handling",
  title: "C++ error handling and robustness",
  mystery: "A function returned -1 on failure — and the caller checked for nullptr instead. Both 'error' conventions were in the same codebase. One path returned errors, the other crashed. What should the contract have been?",
  minutes: 50,
  lang: "cpp",
  requires: ["cpp-classes"],

  shortAnswer:
    "Exceptions (throw/catch) handle exceptional conditions with zero-cost-when-not-thrown; std::expected/error_code handle expected failures with typed errors. Exception safety levels define post-throw guarantees — strong = commit-or-rollback via copy-and-swap. noexcept on moves lets containers move not copy.",

  ideas: [
    { id: "exceptions", text: "throw/catch for exceptional conditions — unwinds stack, runs destructors, skips to nearest handler" },
    { id: "error-code", text: "std::error_code/std::expected for expected failures — no unwinding, explicit error checking" },
    { id: "exception-safety", text: "Basic/strong/no-throw guarantees define state after exceptions — strong = commit-or-rollback" },
    { id: "noexcept", text: "noexcept marks functions that can't throw — required on move ops so containers move not copy" },
    { id: "copy-swap", text: "Copy-and-swap gives strong exception guarantee — copy to temp, swap, temp cleans up on failure" },
    { id: "expected", text: "std::expected<T,E> (C++23) returns value-or-error explicitly — like Result types, no exceptions" },
  ],

  misconceptions: [
    {
      id: "exceptions-slow",
      belief: "Exceptions are slow so avoid them",
      correction: "Exceptions are zero-cost when not thrown — the 'slow' myth is outdated. Throwing is expensive (unwinding), but the check is free. Use them for exceptional paths.",
    },
    {
      id: "error-code-better",
      belief: "Error codes are always better than exceptions",
      correction: "Error codes for expected failures (file not found), exceptions for exceptional (invariant violated, programmer error). Mixing them arbitrarily creates inconsistent APIs.",
    },
    {
      id: "catch-all",
      belief: "catch(...) is a safe way to handle everything",
      correction: "catch(...) swallows everything including bugs — you can't inspect or rethrow properly. Catch specific types, log, and decide: handle or rethrow.",
    },
    {
      id: "noexcept-optional",
      belief: "noexcept is optional documentation",
      correction: "noexcept on move ctor/assignment is functional — without it, std::vector copies instead of moves during reallocation. It's a performance contract, not just documentation.",
    },
    {
      id: "expected-null",
      belief: "std::expected is just a nullable with extra steps",
      correction: "expected<T,E> carries a typed error E alongside T — you know what failed and why, not just 'empty'. It's a Result type, not optional.",
    },
  ],

  sections: [
    {
      id: "exceptions",
      title: "Exceptions and unwinding",
      simpler:
        "An exception is an emergency exit — throw launches it, the stack unwinds (running every destructor on the way), and the nearest catch handles it. Like an elevator that skips floors but still lets everyone off safely.",
      blocks: [
        text(
          "exc-1",
          `\`throw\` launches an exception; the stack **unwinds** — destructors run for every object leaving scope, then the nearest matching \`catch\` handles it. If none matches, \`std::terminate\`.

Key rules:

- Catch **specific types** — \`catch (const std::exception &e)\`, not \`catch(...)\` which swallows bugs
- Destructors run during unwinding — RAII cleans up automatically
- Exceptions are **zero-cost when not thrown** — the check is a table lookup
- Throw for **exceptional** conditions — invariant violations, unrecoverable errors. Expected failures (file not found) use error codes or expected

\`\`\`cpp
try {
  risky();
} catch (const std::runtime_error &e) {
  log(e.what());  // handle or rethrow
}
\`\`\``,
        ),
        {
          id: "exc-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `void load(const std::string &path) {
  std::ifstream f(path);
  if (!f) throw std::runtime_error("can't open " + path);
  // ...
}

try {
  load("data.txt");
} catch (const std::runtime_error &e) {
  std::cerr << "failed: " << e.what();
}
// Destructors ran during unwind — no leaks`,
        },
        question(
          "q-throw",
          "exceptions",
          "When should you throw vs return an error code?",
          {
            exceptional: "Throw for exceptional conditions — violations, unrecoverable. Error codes for expected failures",
            always: "Always throw",
            never: "Never throw",
          },
          "exceptional",
          "Exceptions for the exceptional — file-not-found is expected (error code), invariant-violated is exceptional (throw).",
          { difficulty: 2 }),
        realCase(
          "exception-case",
          "The catch(...) that hid a bug",
          "A catch-all handler logged 'something failed' and returned a default. A real bug — null pointer in parsing — was silently swallowed, producing wrong data.",
          "catch(...) caught everything including the bug — no type info, no stack, just 'error occurred'. The bug looked like normal operation.",
          "catch(...) treats programmer errors the same as expected failures — bugs become invisible.",
          "Replaced with specific catches — std::runtime_error logged and rethrown, std::exception caught at top level. Bugs now surface.",
        ),
      ],
    },
    {
      id: "safety-levels",
      title: "Exception safety guarantees",
      simpler:
        "Exception safety is a promise about object state after a throw: no-throw (nothing changed), strong (all-or-nothing — commit or rollback), basic (valid but unspecified). Strong is what you want — copy-and-swap delivers it.",
      blocks: [
        text(
          "safe-1",
          `**Exception safety levels** define what callers can rely on when an operation throws:

- **No-throw** — operation can't throw (or guarantees no state change on throw)
- **Strong** — commit-or-rollback: either fully succeeds or object unchanged (vector's guarantee)
- **Basic** — object is valid but contents unspecified (minimum)

**Copy-and-swap** achieves strong guarantee: copy to a temp, swap with original — if copy throws, original untouched; if swap succeeds (noexcept), done. The temp's destructor cleans up on failure.`,
        ),
        {
          id: "safe-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `class Buffer {
public:
  Buffer &operator=(const Buffer &other) {
    Buffer tmp(other);   // copy — may throw, *this untouched
    swap(tmp);           // noexcept — instant exchange
    return *this;        // tmp destructs, freeing old data
  }
private:
  void swap(Buffer &o) noexcept { std::swap(data_, o.data_); }
};
// Strong guarantee: either copied fully or unchanged`,
        },
        question(
          "q-strong",
          "exception-safety",
          "What does the strong exception guarantee promise?",
          {
            commit: "Commit-or-rollback — either fully succeeds or object is unchanged",
            valid: "Object stays valid",
            none: "Nothing is guaranteed",
          },
          "commit",
          "Strong = all-or-nothing — the operation either completes or leaves the object as it was. Copy-and-swap delivers it.",
          { difficulty: 2 }),
      ],
    },
    {
      id: "noexcept-move",
      title: "noexcept and move operations",
      simpler:
        "noexcept is a promise: 'this can't throw.' On move constructors it's not documentation — it's a performance contract. std::vector checks it: if move is noexcept, it moves during reallocation; if not, it copies to preserve exception safety.",
      blocks: [
        text(
          "noex-1",
          `\`noexcept\` marks functions that can't throw. Two uses:

1. **Move operations** — \`X(X&&) noexcept\` tells containers 'you can move me safely'. Without it, std::vector copies during reallocation (strong guarantee requires it).

2. **Destructors** — \`~X() noexcept\` is default; a throwing destructor during unwinding calls std::terminate.

Move constructors should steal pointers, not allocate — if yours allocates, it can throw, so either make it noexcept by not allocating or accept the copy penalty.`,
        ),
        {
          id: "noex-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `struct Widget {
  Widget(Widget &&) noexcept;        // vector MOVES
  // Widget(Widget &&);             // vector COPIES
};

// Destructors are noexcept by default:
struct Bad {
  ~Bad() { throw 1; }  // terminate if during unwind
};`,
        },
        question(
          "q-noexcept-move",
          "noexcept",
          "Why does std::vector care about noexcept on move constructors?",
          {
            strong: "If move throws mid-reallocation, strong guarantee breaks — vector copies instead",
            fast: "noexcept moves are faster",
            legal: "Required by law",
          },
          "strong",
          "Copying preserves strong exception guarantee when moves might throw — noexcept lets vector move.",
          { difficulty: 3 }),
        realCase(
          "noexcept-case",
          "The vector that secretly copied",
          "A custom type had a move constructor but it allocated memory — could throw. std::vector silently copied on every reallocation instead of moving.",
          "Profiling showed deep copies in a hot loop — the move constructor existed but wasn't noexcept, so vector fell back to copy for exception safety.",
          "The move could throw (allocation), so vector couldn't use it during reallocation without breaking strong guarantee.",
          "Made move noexcept by stealing the pointer — no allocation in move — vector now moves, reallocation ~free.",
        ),
      ],
    },
    {
      id: "expected",
      title: "std::expected and error codes",
      simpler:
        "std::expected is a Result type — it either holds your value or an error, explicitly. Like optional but with a typed error instead of just 'empty'. No exceptions, no sentinel values — the error is part of the type.",
      blocks: [
        text(
          "exp-1",
          `**std::expected<T, E>** (C++23) returns either a value or an error — like a Result/Either type:

\`\`\`cpp
std::expected<int, Error> parse(const std::string &s) {
  if (s.empty()) return std::unexpected(Error::Empty);
  return std::stoi(s);
}
\`\`\`cpp

Check with \`has_value()\`, get with \`value()\` or \`error()\`. The error type E is explicit — callers must handle it. Use for **expected failures** where exceptions are wrong (parsing, validation, I/O).

**std::error_code** is the lighter alternative — a value+category pair for system errors, integrates with std::expected and std::filesystem.`,
        ),
        {
          id: "exp-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `enum class ParseError { Empty, Invalid, Overflow };

std::expected<int, ParseError> parseInt(const std::string &s) {
  if (s.empty()) return std::unexpected(ParseError::Empty);
  try { return std::stoi(s); }
  catch (...) { return std::unexpected(ParseError::Invalid); }
}

auto result = parseInt("42");
if (result) std::cout << *result;
else std::cout << "error: " << (int)result.error();`,
        },
        question(
          "q-expected",
          "expected",
          "How does std::expected differ from std::optional?",
          {
            error: "expected carries a typed error E — optional just has 'empty' with no error info",
            same: "They're the same",
            faster: "expected is faster",
          },
          "error",
          "expected<T,E> = value-or-error with typed E. optional<T> = value-or-nothing. Expected failures need the error type.",
          { difficulty: 2 }),
        realCase(
          "error-code-case",
          "The API that returned -1 for everything",
          "A parsing API returned -1 on any failure — empty input, invalid format, overflow all looked identical to callers.",
          "Callers couldn't distinguish 'empty' from 'invalid' from 'overflow' — they showed the same 'parse error' message for everything, or worse, treated -1 as a valid number.",
          "Sentinel values collapse distinct failures into one — the type system can't help because the return type is just int.",
          "Switched to std::expected<int, ParseError> — callers now match on the specific error type.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Exceptions for exceptional conditions — invariant violations, unrecoverable errors",
      "std::expected/error_code for expected failures — parsing, validation, I/O",
      "noexcept on move ctor/assignment — containers need it to move",
      "Copy-and-swap for strong exception guarantee on assignment",
      "RAII so destructors clean up during unwinding",
      "Catch specific types — never catch(...) as a habit",
    ],
    avoid: [
      "catch(...) — swallows bugs, can't inspect or rethrow properly",
      "Sentinel return values (-1, nullptr) for errors — use expected/error_code",
      "Throwing destructors — terminate during unwinding",
      "noexcept omission on move ops — vector silently copies",
      "Exceptions for control flow — they're for exceptional paths",
      "Assuming exceptions are slow — zero-cost unless thrown",
    ],
  },

  explain: {
    prompt:
      "Explain C++ error handling: exceptions vs error codes vs expected, exception safety levels, noexcept, and copy-and-swap.",
    modelAnswer:
      "Exceptions (throw/catch) handle exceptional conditions — stack unwinds running destructors, zero-cost when not thrown. Error codes (std::error_code) and std::expected<T,E> (C++23) handle expected failures explicitly — no unwinding, typed errors. Exception safety levels: no-throw, strong (commit-or-rollback), basic (valid but unspecified). Copy-and-swap delivers strong guarantee — copy to temp, noexcept swap, temp cleans up. noexcept on move ctor/assignment is a performance contract — std::vector moves only if noexcept, else copies. RAII ensures cleanup during unwinding. Choose: exceptions for exceptional, expected/error_code for expected failures, never sentinel values.",
  },

  reviewQuestions: [
    reviewQuestion("r-throw", "exceptions", "Throw vs error code?", {
      exceptional: "Throw for exceptional; error codes for expected failures",
      always: "Always throw",
      never: "Never throw",
    }, "exceptional", "Exceptions for violations/unrecoverable; error codes for file-not-found etc.", { difficulty: 1 }),
    reviewQuestion("r-unwind", "exceptions", "During exception unwinding...", {
      dtors: "Destructors run for every object leaving scope — RAII cleans up",
      skip: "Destructors are skipped",
      leak: "Memory leaks",
    }, "dtors", "Unwinding runs destructors — that's why RAII works with exceptions.", { difficulty: 1 }),
    reviewQuestion("r-strong", "exception-safety", "Strong guarantee means...", {
      commit: "Commit-or-rollback — fully succeeds or unchanged",
      valid: "Valid but unspecified",
      none: "No guarantee",
    }, "commit", "Strong = all-or-nothing — copy-and-swap delivers it.", { difficulty: 2 }),
    reviewQuestion("r-noexcept", "noexcept", "noexcept on move ctor matters because...", {
      move: "std::vector moves only if noexcept — else copies for strong guarantee",
      doc: "It's documentation",
      fast: "It's faster",
    }, "move", "Move that can throw breaks strong guarantee — vector falls back to copy.", { difficulty: 3 }),
    reviewQuestion("r-expected", "expected", "std::expected vs optional?", {
      error: "expected has typed error E; optional just 'empty'",
      same: "Same thing",
      fast: "Faster",
    }, "error", "expected<T,E> = value-or-error; optional<T> = value-or-nothing.", { difficulty: 2 }),
    reviewQuestion("r-catch", "exceptions", "catch(...) is bad because...", {
      swallow: "It swallows everything including bugs — no type info",
      slow: "It's slow",
      legal: "Illegal",
    }, "swallow", "Catch specific types — catch-all hides programmer errors.", { difficulty: 1 }),
  ],

  summary: [
    "Exceptions for exceptional conditions; error codes/expected for expected failures",
    "Unwinding runs destructors — RAII cleans up automatically",
    "Exception safety: no-throw, strong (commit-or-rollback), basic",
    "Copy-and-swap delivers strong guarantee on assignment",
    "noexcept on moves lets containers move instead of copy",
    "std::expected<T,E> = typed Result; never sentinel return values",
  ],

  sources: [
    { label: "cppreference: Exceptions", url: "https://en.cppreference.com/w/cpp/language/exceptions" },
    { label: "cppreference: std::expected", url: "https://en.cppreference.com/w/cpp/utility/expected" },
    { label: "cppreference: noexcept", url: "https://en.cppreference.com/w/cpp/language/noexcept" },
    { label: "isocpp FAQ: Exceptions", url: "https://isocpp.org/wiki/faq/exceptions" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
