// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-error-handling",
  title: "C++ error handling",
  mystery: "A function returns int — 0 for success, -1 for file error, -2 for network error. Callers check for <0 but one forgot — error propagated as a valid result, corrupting data silently. When should you throw, return a Result type, or use error codes?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-basics", "cpp-exception-safety"],
  
  shortAnswer:
    "C++ offers three error handling styles: exceptions (throw/catch — for exceptional, unrecoverable conditions), error codes/Result types (expected failures — file not found, invalid input), and assert (programmer errors — should never happen). Exceptions unwind the stack safely with RAII; Result types make errors explicit in the type system. Choose based on whether the error is exceptional or expected.",

  ideas: [
    { id: "exceptions", text: "Exceptions for exceptional conditions — throw/catch unwinds stack, RAII cleans up" },
    { id: "result-type", text: "Result<T,E>/expected<T> for expected failures — error in type, caller must handle" },
    { id: "error-codes", text: "Error codes (int, enum) — simple but easy to ignore; less type-safe than Result" },
    { id: "hierarchy", text: "Exception hierarchies — catch specific types; std::exception base for generic handling" },
    { id: "noexcept-boundary", text: "Mark boundaries noexcept where appropriate — terminate on escape prevents corruption" },
  ],

  misconceptions: [
    {
      id: "exceptions-slow",
      belief: "Exceptions are slow — avoid them",
      correction: "Zero-cost until thrown — the 'slow' myth is outdated. Exceptions are the right tool for exceptional conditions.",
    },
    {
      id: "catch-all",
      belief: "catch(...) is a good safety net",
      correction: "catch(...) swallows everything including programmer errors — hides bugs. Catch specific types.",
    },
    {
      id: "error-code-better",
      belief: "Error codes are always better than exceptions",
      correction: "Error codes are ignorable — callers forget to check. Exceptions can't be ignored; they unwind whether you like it or not.",
    },
  ],

  sections: [
    {
      id: "exceptions",
      title: "Exceptions and hierarchies",
      simpler: "Exceptions unwind the stack — destructors run, resources clean up (RAII), and you catch at the appropriate level. Custom exception classes carry context; hierarchies let you catch specific or generic.",
      blocks: [
        text("exc-1", `**Exceptions** for exceptional conditions:\n\n\`\`\`cpp\nthrow std::runtime_error("disk full");\ntry { risky(); }\ncatch (const std::exception& e) { log(e.what()); }\n\`\`\`cpp\n\n- Stack unwinds — destructors run, RAII cleans up\n- \`std::exception\` base — catch specific or generic\n- Custom exceptions derive from std::exception — carry context\n- noexcept boundary — terminate on escape prevents corruption`),
        { id: "exc-code", type: "code", lang: "cpp", runnable: false, source: `class FileError : public std::runtime_error {
public:
  FileError(const std::string& path)
    : std::runtime_error("Cannot open: " + path) {}
};

try {
  auto f = open_file(path);  // throws FileError
} catch (const FileError& e) {
  // handle file-specific error
} catch (const std::exception& e) {
  // generic fallback
}` },
        question("q-exc", "exceptions", "Exceptions are appropriate for...", {
          exceptional: "Exceptional/unrecoverable conditions — can't continue normally",
          expected: "Expected failures",
          validation: "Input validation",
        }, "exceptional", "Throw for 'can't proceed' — return codes/Result for 'might fail' expected cases.", { difficulty: 2 }),
        realCase("exc-case", "The error code that was ignored", "A function returned -1 on failure — caller forgot to check, used -1 as a valid index, corrupted data.", "Error code return — caller can ignore it, no enforcement.", "Return code convention — easy to miss the check.", "Switched to exceptions or Result type — errors can't be silently ignored."),
      ],
    },
    {
      id: "result",
      title: "Result types for expected failures",
      simpler: "Result<T,E> or std::expected<T,E> (C++23) explicitly models 'value or error' in the type — caller MUST handle both cases. No exceptions needed, errors can't be ignored.",
      blocks: [
        text("res-1", `**Result types** model expected failures:\n\n- \`std::expected<T, E>\` (C++23) — value or error\n- Custom \`Result<T>\` — variant of T or Error\n- \`tl::expected\`, \`std::optional\` for simple cases\n\nCaller must check: \`if (auto r = might_fail(); r) use(*r); else handle(r.error());\`\n\nNo exceptions — works in noexcept contexts, errors explicit in type.`),
        { id: "res-code", type: "code", lang: "cpp", runnable: false, source: `std::expected<int, std::string> parse_int(const std::string& s) {
  try { return std::stoi(s); }
  catch (...) { return std::unexpected("invalid int"); }
}

auto r = parse_int("42");
if (r) std::cout << *r;      // value
else std::cout << r.error(); // error — must handle` },
        question("q-res", "result-type", "Result/expected type advantage...", {
          explicit: "Error in type system — caller must handle, no exceptions",
          fast: "Faster",
          simple: "Simpler",
        }, "explicit", "Errors are part of the type — can't be ignored, works without exceptions.", { difficulty: 2 }),
        realCase("res-case", "The API that couldn't fail (but did)", "A parsing function returned optional<int> — empty meant 'invalid', but also used for 'not found'. Callers confused the two cases.", "optional conflates 'no value' reasons — can't distinguish error types.", "Single empty state for multiple failure modes.", "Switched to expected<int, Error> — distinct error types, explicit handling."),
      ],
    },
    {
      id: "choosing",
      title: "Choosing the right mechanism",
      simpler: "Exceptions for exceptional (can't continue), Result/expected for expected failures (might fail), error codes for simple cases, assert for programmer errors. Match mechanism to failure likelihood and recoverability.",
      blocks: [
        text("ch-1", `**Decision guide**:\n\n- **Exceptions**: exceptional conditions — I/O failure, invariant violation, can't proceed\n- **Result/expected**: expected failures — parse error, not found, validation\n- **Error codes**: simple cases where exceptions unavailable (C APIs, noexcept boundaries)\n- **assert**: programmer errors — should never happen in correct code\n\nMix appropriately — low-level code uses codes/Result, high-level uses exceptions.`),
        { id: "ch-code", type: "code", lang: "cpp", runnable: false, source: `// Low-level: Result for expected failures
std::expected<Buffer, Error> read_file(path);

// Mid-level: exceptions for unrecoverable
void load_config() { /* throws on corrupt */ }

// High-level: catch and handle
try { load_config(); }
catch (const ConfigError& e) { use_defaults(); }` },
        question("q-ch", "error-codes", "When use error codes over exceptions?", {
          boundary: "C APIs, noexcept boundaries, performance-critical paths",
          always: "Always",
          never: "Never",
        }, "boundary", "Error codes for interop/noexcept contexts; exceptions for normal C++ exceptional handling.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Exceptions for exceptional/unrecoverable conditions",
      "Result/expected for expected failures — type-safe",
      "Error codes for C interop and noexcept boundaries",
      "assert for programmer errors — should never happen",
      "Custom exception hierarchies for domain errors",
      "noexcept at boundaries to prevent corruption",
    ],
    avoid: [
      "catch(...) — swallows everything including bugs",
      "Error codes that can be ignored — use Result/exceptions",
      "Exceptions for expected failures — too heavy",
      "assert for runtime conditions — use exceptions",
      "Mixing mechanisms inconsistently — pick per layer",
    ],
  },

  explain: {
    prompt: "Explain C++ error handling: exceptions vs Result types vs error codes — when to use each and how they interact with exception safety.",
    modelAnswer: "Three mechanisms: exceptions (throw/catch) for exceptional conditions — stack unwinds with RAII cleanup; Result types (std::expected, custom Result<T,E>) for expected failures — error in type system, can't be ignored; error codes for C interop/noexcept boundaries. assert for programmer errors (should never happen). Choose by failure likelihood: exceptions for can't-continue, Result for might-fail, codes for interop. Exceptions provide strong guarantee via RAII; Result types are noexcept-friendly. Don't use catch(...) — hides bugs.",
  },

  reviewQuestions: [
    reviewQuestion("r-exc", "exceptions", "Exceptions for...", { exceptional: "Exceptional/unrecoverable", expected: "Expected", validation: "Validation" }, "exceptional", "Can't continue normally."),
    reviewQuestion("r-res", "result-type", "Result/expected provides...", { explicit: "Type-safe errors — must handle", fast: "Speed", simple: "Simple" }, "explicit", "Error in type system."),
    reviewQuestion("r-code", "error-codes", "Error codes for...", { boundary: "C APIs, noexcept, perf paths", always: "Always", never: "Never" }, "boundary", "Interop contexts."),
    reviewQuestion("r-catch", "exceptions", "catch(...) is bad because...", { swallows: "Swallows everything including bugs", slow: "Slow", verbose: "Verbose" }, "swallows", "Hides programmer errors."),
    reviewQuestion("r-hier", "hierarchy", "Exception hierarchies enable...", { specific: "Catch specific types", generic: "Generic only", none: "Nothing" }, "specific", "Domain-specific error handling."),
    reviewQuestion("r-noexcept", "noexcept-boundary", "noexcept boundary...", { terminate: "Terminates on escape — prevents corruption", safe: "Safe", ignore: "Ignores" }, "terminate", "Fail-fast at boundaries."),
  ],

  summary: [
    "Exceptions = exceptional conditions, RAII cleanup",
    "Result/expected = expected failures, type-safe",
    "Error codes = C interop, noexcept boundaries",
    "assert = programmer errors only",
    "Never catch(...) — hides bugs",
    "Match mechanism to failure likelihood",
  ],

  sources: [
    { label: "cppreference: Exception handling", url: "https://en.cppreference.com/w/cpp/language/exceptions" },
    { label: "cppreference: std::expected", url: "https://en.cppreference.com/w/cpp/utility/expected" },
    { label: "cppreference: noexcept", url: "https://en.cppreference.com/w/cpp/language/noexcept" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
