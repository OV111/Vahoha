// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-undefined-behavior",
  title: "C++ undefined behavior",
  mystery: "A bounds check 'passed' — the program read past the array end, printed a plausible value, and passed every test. On the next compiler version it crashed instantly. Nothing about the code changed. What did the compiler assume?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-memory"],

  shortAnswer:
    "Undefined behavior is the standard saying 'this can't happen' — the compiler may assume it doesn't and optimize accordingly. Dangling pointers, out-of-bounds access, signed overflow (technically), and type punning are all UB. Debug builds often mask UB that release builds expose. The fix is never to rely on 'it works' — sanitizers (ASan, UBSan) catch UB at runtime, and the language rules exist so the compiler can optimize aggressively.",

  ideas: [
    { id: "ub-definition", text: "UB = the standard imposes no requirements — the compiler may do anything, including appearing to work" },
    { id: "dangling", text: "Using an object after its lifetime ends — dangling pointer/reference — is UB even if the memory looks valid" },
    { id: "oob", text: "Out-of-bounds access is UB — not 'reads adjacent memory', the compiler may assume it can't happen" },
    { id: "opt-assumes", text: "Compilers optimize assuming UB never occurs — that's why debug builds can mask bugs release builds expose" },
    { id: "sanitizer-catch", text: "ASan/UBSan catch UB at runtime — they exist because 'looks fine' isn't a guarantee" },
  ],

  misconceptions: [
    {
      id: "ub-crashes",
      belief: "Undefined behavior always crashes",
      correction: "UB can do anything — crash, garbage output, or appear to work. 'Works by accident' is still UB and can break on any compiler change.",
    },
    {
      id: "debug-safe",
      belief: "If it works in debug builds it's fine",
      correction: "Debug builds often mask UB — different optimization, different memory layout. Release builds expose what debug hid.",
    },
    {
      id: "oob-reads",
      belief: "Reading past an array just reads adjacent memory",
      correction: "It's UB — the compiler may assume it can't happen and optimize around it. You might get garbage, a crash, or silently wrong code.",
    },
    {
      id: "signed-overflow",
      belief: "Signed integer overflow wraps around like unsigned",
      correction: "Signed overflow is UB in C++ (unlike unsigned which wraps). Compilers exploit this for optimization — it can produce surprising results.",
    },
  ],

  sections: [
    {
      id: "what-is-ub",
      title: "What UB actually means",
      simpler:
        "UB is the contract saying 'this can't happen' — the compiler builds assuming it doesn't. If you do it anyway, you're outside the contract: any behavior is legal, including 'works perfectly until it doesn't'.",
      blocks: [
        text("ub-1", `**Undefined behavior** means the C++ standard imposes no requirements — the compiler is free to do anything, including generating code that appears to work. Examples: dereferencing nullptr, out-of-bounds access, use-after-free, signed overflow, misaligned access, violating strict aliasing.\n\nThe compiler **optimizes assuming UB never happens** — it can reorder, eliminate, or transform code on that basis. That's why the same source produces different results across compilers, flags, or even runs.`),
        { id: "ub-code", type: "code", lang: "cpp", runnable: false, source: `int *p = nullptr;
int x = *p;  // UB — compiler assumes this never happens
// May crash, read garbage, or 'work' — all legal

int arr[3] = {1,2,3};
int y = arr[5];  // UB — out of bounds
// Not 'reads adjacent memory' — undefined` },
        question("q-ub", "ub-definition", "UB means the compiler may...", {
          anything: "Do anything — crash, garbage, or appear to work; no guarantees",
          crash: "Always crash",
          error: "Always error at compile time",
        }, "anything", "UB is outside the contract — any behavior is legal, including silent wrong answers.", { difficulty: 1 }),
      ],
    },
    {
      id: "dangling",
      title: "Dangling pointers and use-after-free",
      simpler:
        "A dangling pointer is a key to a house that was demolished — the key still fits the lock, but there's nothing inside. Reading it might work, return garbage, or crash.",
      blocks: [
        text("dangle-1", `A **dangling pointer/reference** points to an object whose lifetime ended — local went out of scope, delete ran, container reallocated. The address looks valid; the object is gone. Reading it is UB — may return garbage, crash, or appear fine.\n\nCommon causes: returning pointers/references to locals, storing pointers to elements that get erased/reallocated, iterator invalidation.`),
        { id: "dangle-code", type: "code", lang: "cpp", runnable: false, source: `const int& bad() {
  int x = 42;
  return x;   // returns reference to local — dangles!
}
// Caller gets reference to dead stack memory

auto &r = bad();
std::cout << r;  // UB — reads freed stack` },
        question("q-dangle", "dangling", "Returning `const int&` to a local is...", {
          ub: "UB — the reference dangles the moment the function returns",
          copy: "Safe — copies the value",
          fine: "Fine — references are cheap",
        }, "ub", "The local dies at return — the reference points to dead stack. Return by value instead.", { difficulty: 2 }),
        realCase("dangle-case", "The iterator that survived the erase", "A cache stored iterators into a vector for fast lookup. When entries were evicted, the vector reallocated — every stored iterator dangled.", "Lookups returned garbage or crashed under eviction pressure — iterators pointed into freed memory.", "Vector reallocation invalidates all iterators — the cache held pointers into the old buffer.", "Switched to indices or std::list (stable iterators) — or stored keys and re-found iterators."),
      ],
    },
    {
      id: "oob",
      title: "Out-of-bounds and strict aliasing",
      simpler:
        "Reading past an array isn't 'reading the next thing' — it's stepping off a cliff the compiler pretends doesn't exist. It may have optimized the check away entirely.",
      blocks: [
        text("oob-1", `**Out-of-bounds access** — \`arr[i]\` where i is outside [0, size) — is UB. The compiler may assume indices are valid and eliminate bounds checks, reorder accesses, or produce code that 'works' until memory layout changes.\n\n**Strict aliasing**: accessing an object through an incompatible type is UB — \`int*\` can't legally alias a \`float\`. Compilers exploit this for optimization; type-punning needs \`std::bit_cast\` (C++20) or memcpy.`),
        { id: "oob-code", type: "code", lang: "cpp", runnable: false, source: `std::vector<int> v{1,2,3};
int x = v[10];        // UB — no bounds check on operator[]
int y = v.at(10);     // throws std::out_of_range — safe

// Strict aliasing:
float f = 1.5f;
int i = *reinterpret_cast<int*>(&f);  // UB!
int j = std::bit_cast<int>(f);        // C++20 — legal` },
        question("q-oob", "oob", "v[10] on a 3-element vector is...", {
          ub: "UB — operator[] doesn't bounds-check; use .at() for checked access",
          safe: "Safe — returns garbage",
          error: "Compile error",
        }, "ub", "operator[] is unchecked — out of bounds is UB. .at() throws instead.", { difficulty: 1 }),
        question("q-alias", "oob", "Type-punning via reinterpret_cast is...", {
          ub: "UB under strict aliasing — use std::bit_cast or memcpy",
          safe: "Safe — just casts",
          slow: "Slow but safe",
        }, "ub", "Accessing through incompatible types violates strict aliasing — bit_cast is the legal way.", { difficulty: 3 }),
      ],
    },
    {
      id: "opt-ub",
      title: "Why optimizations expose UB",
      simpler:
        "The compiler writes code assuming the rules are followed. If you break them, it doesn't add checks — it removes them, because 'this can't happen'. Debug builds have different assumptions, so bugs hide until release.",
      blocks: [
        text("opt-1", `Compilers optimize on the assumption that UB never occurs — they can hoist loads, eliminate 'impossible' branches, reorder side effects. When UB does happen, the optimized code may do anything: skip your 'check', reuse stale values, or crash in unrelated code.\n\nThis is why **debug and release builds differ**: -O0 keeps everything literal; -O2/-O3 exploit UB-freedom. A bug that 'works' in Debug can corrupt silently in Release.`),
        { id: "opt-code", type: "code", lang: "cpp", runnable: false, source: `int *p = maybe_null();
if (p == nullptr) return;
// compiler 'knows' p isn't null here —
// if maybe_null() lied (UB), check may be removed

// Signed overflow:
int x = INT_MAX;
int y = x + 1;  // UB — not 'wraps to INT_MIN'` },
        question("q-opt", "opt-assumes", "Why does -O2 expose bugs -O0 hides?", {
          assume: "Optimizations assume UB never happens — they remove 'impossible' checks and reorder aggressively",
          fast: "It's faster",
          inline: "It inlines more",
        }, "assume", "Release builds exploit UB-freedom — checks that 'can't fail' get eliminated, exposing latent bugs.", { difficulty: 3 }),
        realCase("opt-case", "The check that got optimized away", "A function validated a pointer then dereferenced it. In Debug it worked; in Release the null check was optimized out — the compiler 'knew' the pointer couldn't be null after the check.", "The validation itself was the UB trigger — once UB occurred, all bets were off and the compiler's assumptions produced crashes.", "UB earlier in the function poisoned everything after — the compiler assumed the impossible and removed the guard.", "Fixed the actual UB (dangling pointer) — the 'check' was treating a symptom, not the cause."),
      ],
    },
    {
      id: "catching",
      title: "Catching UB: sanitizers and hygiene",
      simpler:
        "You can't see UB — it looks like working code. Sanitizers instrument every memory access and arithmetic op to catch violations at runtime. Compile with them in CI; they turn invisible UB into a report with a stack trace.",
      blocks: [
        text("san-1", `**Sanitizers** catch UB that looks like working code:\n\n- **ASan** (\`-fsanitize=address\`) — memory errors: use-after-free, overflow, leaks\n- **UBSan** (\`-fsanitize=undefined\`) — UB: signed overflow, bad casts, misalignment\n- **TSan** (\`-fsanitize=thread\`) — data races\n\nBuild a sanitizer CI job — they catch what tests miss. Also: use \`.at()\` not \`[]\` when bounds matter, \`std::bit_cast\` not reinterpret_cast, and never rely on 'it worked in debug'.`),
        { id: "san-code", type: "code", lang: "cpp", runnable: false, source: `// Sanitizer build
g++ -std=c++20 -fsanitize=address,undefined -g main.cpp -o main_asan
./main_asan   # reports UB with stack traces

// UBSan catches:
int x = INT_MAX + 1;      // signed overflow
float f; int i = *(int*)&f;  // strict aliasing` },
        question("q-san", "sanitizer-catch", "Which sanitizer catches signed overflow?", {
          ubsan: "UBSan — -fsanitize=undefined",
          asan: "ASan — memory only",
          tsan: "TSan — races",
        }, "ubsan", "UBSan catches UB including signed overflow; ASan is memory, TSan is races.", { difficulty: 1 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Treat every UB as a bug — 'works by accident' isn't working",
      "Sanitizers in CI — ASan, UBSan, TSan catch invisible UB",
      ".at() for checked vector access when bounds matter",
      "std::bit_cast/memcpy for type punning — never reinterpret_cast tricks",
      "Test in Release builds too — -O0 masks what -O2 exposes",
      "Signed arithmetic with overflow checks or unsigned where wrap is intended",
    ],
    avoid: [
      "Dereferencing possibly-null pointers 'because it worked before'",
      "Out-of-bounds access — UB, not 'reads adjacent memory'",
      "Use-after-free — dangling pointers are UB even if memory looks valid",
      "Signed overflow assumptions — it's UB, not wraparound",
      "Type-punning via reinterpret_cast — strict aliasing violation",
      "Trusting debug builds — release optimization exposes latent UB",
    ],
  },

  explain: {
    prompt: "Explain undefined behavior in C++: what it means, dangling pointers, out-of-bounds, why optimizations expose it, and how sanitizers catch it.",
    modelAnswer: "UB means the standard imposes no requirements — the compiler may do anything including appearing to work. It assumes UB never happens and optimizes accordingly: removes 'impossible' checks, reorders, eliminates branches. Dangling pointers (use-after-free, references to dead locals) and out-of-bounds access are UB even when memory looks valid. Debug builds mask UB that release builds expose through aggressive optimization. Signed overflow is UB (unlike unsigned wraparound); type-punning violates strict aliasing — use std::bit_cast. Sanitizers (ASan memory, UBSan UB, TSan races) instrument code to catch violations at runtime — run them in CI because 'looks fine' proves nothing.",
  },

  reviewQuestions: [
    reviewQuestion("r-ub", "ub-definition", "Undefined behavior means...", { anything: "Compiler may do anything — no guarantees", crash: "Always crashes", error: "Compile error" }, "anything", "Outside the contract — any behavior is legal."),
    reviewQuestion("r-dangle", "dangling", "Returning a reference to a local is...", { ub: "UB — dangles at return", copy: "Safe copy", fine: "Fine" }, "ub", "Local dies at return — reference points to dead stack."),
    reviewQuestion("r-oob", "oob", "v[10] on vector of 3 is...", { ub: "UB — operator[] unchecked; use .at()", safe: "Safe garbage", error: "Compile error" }, "ub", "No bounds check — UB. .at() throws."),
    reviewQuestion("r-opt", "opt-assumes", "Release builds expose UB because...", { assume: "Optimizations assume UB never happens — remove 'impossible' checks", fast: "Faster", inline: "Inlining" }, "assume", "Compiler exploits UB-freedom — latent bugs surface."),
    reviewQuestion("r-alias", "oob", "Type-punning via reinterpret_cast is...", { ub: "UB — strict aliasing; use bit_cast", safe: "Safe", slow: "Slow" }, "ub", "Incompatible-type access violates strict aliasing."),
    reviewQuestion("r-san", "sanitizer-catch", "Signed overflow is caught by...", { ubsan: "UBSan", asan: "ASan", tsan: "TSan" }, "ubsan", "UBSan catches UB including signed overflow."),
  ],

  summary: [
    "UB = no requirements — compiler may do anything, including appear to work",
    "Dangling pointers/use-after-free are UB even if memory looks valid",
    "Out-of-bounds is UB — operator[] doesn't check; use .at()",
    "Optimizations assume UB never happens — release exposes what debug hides",
    "Signed overflow is UB; type-punning needs bit_cast",
    "Sanitizers (ASan/UBSan/TSan) catch UB in CI",
  ],

  sources: [
    { label: "cppreference: Undefined behavior", url: "https://en.cppreference.com/w/cpp/language/ub" },
    { label: "cppreference: Lifetime", url: "https://en.cppreference.com/w/cpp/language/lifetime" },
    { label: "cppreference: std::bit_cast", url: "https://en.cppreference.com/w/cpp/utility/bit_cast" },
    { label: "GCC: Sanitizer options", url: "https://gcc.gnu.org/onlinedocs/gcc/Instrumentation-Options.html" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
