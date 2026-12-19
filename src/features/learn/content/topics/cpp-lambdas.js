// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-lambdas",
  title: "C++ lambdas and closures",
  mystery: "A lambda captures a local variable by reference — the function returns, the variable dies, but the lambda still 'works'. It compiled, it ran, and it read freed stack memory. What did the capture actually capture?",
  minutes: 35,
  lang: "cpp",
  requires: ["cpp-basics", "cpp-value-categories"],

  shortAnswer:
    "A lambda is an anonymous function object — the compiler generates a closure class with captured variables as members. Capture modes [&] (by reference) and [=] (by copy) determine lifetime: references dangle when the captured variable dies; copies are safe but can be stale. [&] is default-dangerous in async/deferred contexts; [=] is safer but copies. Mutable lambdas can modify captures.",

  ideas: [
    { id: "closure", text: "Lambda = closure object — compiler-generated class with captured vars as members, operator() as the function" },
    { id: "capture-modes", text: "[&] captures by reference (alias, dangles if source dies); [=] captures by copy (safe, may be stale)" },
    { id: "mutable", text: "mutable lambda allows modifying captures — without it, operator() is const" },
    { id: "dangling-ref", text: "Capturing by reference a variable that dies before lambda runs = dangling — UB" },
    { id: "generic", text: "auto params (C++14) make lambdas generic — template operator()" },
  ],

  misconceptions: [
    {
      id: "lambda-function",
      belief: "A lambda is just a function",
      correction: "A lambda is a closure OBJECT — it can hold state (captures) and be passed around like any object.",
    },
    {
      id: "capture-by-value-safe",
      belief: "Capturing by value is always safe",
      correction: "By-value copies are safe from dangling but can be STALE — the lambda sees the copy, not updates to the original.",
    },
    {
      id: "ref-capture-fine",
      belief: "Capturing by reference is fine if the lambda doesn't outlive the variable",
      correction: "Mostly true but [&] captures EVERYTHING by reference including temporaries that die immediately — dangerous default.",
    },
  ],

  sections: [
    {
      id: "closure",
      title: "Lambdas as closure objects",
      simpler: "A lambda isn't a function — it's an object the compiler generates on the spot. The captures become member variables; calling the lambda runs operator(). That's why lambdas can hold state and be stored in variables.",
      blocks: [
        text("cl-1", `**Lambda** = anonymous closure object:\n\n\`\`\`cpp\nauto add = [](int a, int b) { return a + b; };\nadd(1, 2);  // calls operator()\n\`\`\`cpp\n\nThe compiler generates a class with \`operator()\` — captures become member variables. Lambdas are objects: storable, passable, comparable (if no captures).`),
        { id: "cl-code", type: "code", lang: "cpp", runnable: false, source: `// Conceptual expansion:
struct __lambda_1 {
  int captured_x;  // capture becomes member
  int operator()(int a) const { return a + captured_x; }
};
auto f = [x=5](int a){ return a + x; };  // x is member` },
        question("q-cl", "closure", "A lambda is...", {
          object: "A closure object with captured state as members",
          function: "Just a function",
          pointer: "A function pointer",
        }, "object", "Compiler generates a class — captures are members, call is operator().", { difficulty: 2 }),
        realCase("cl-case", "The lambda that wasn't a function", "Code stored lambdas in a vector expecting function pointers — captureless lambdas convert, but capturing ones don't compile as function pointers.", "Lambdas with captures are objects, not function pointers — can't convert.", "Assumed all lambdas are function pointers.", "Used std::function or stored the closure objects directly."),
      ],
    },
    {
      id: "captures",
      title: "Capture modes and lifetime",
      simpler: "[&] captures by reference — like a pointer to the original. [=] captures by copy — a snapshot. [&] is dangerous if the original dies first; [=] can be stale if you expect updates. Choose per-variable with [x, &y].",
      blocks: [
        text("cap-1", `**Capture modes**:\n\n- \`[&]\` — all by reference: aliases original, dangles if it dies\n- \`[=]\` — all by copy: snapshot, safe but stale\n- \`[x, &y]\` — mixed: x by copy, y by reference\n- \`[this]\` — capture this pointer (careful with lifetime)\n\nDefault \`[&]\` in async/deferred = dangling risk. Default \`[=]\` in C++17+ captures this by copy of pointer.`),
        { id: "cap-code", type: "code", lang: "cpp", runnable: false, source: `int x = 10;
auto f1 = [&]{ return x; };   // reference — sees updates
auto f2 = [=]{ return x; };   // copy — snapshot at creation
x = 20;
f1();  // 20 — sees current
f2();  // 10 — captured old value` },
        question("q-cap", "capture-modes", "[&] capture means...", {
          ref: "Reference to original — dangles if it dies",
          copy: "Copy of value",
          ptr: "Pointer copy",
        }, "ref", "By-reference captures alias the original — safe only if it outlives the lambda.", { difficulty: 1 }),
        realCase("cap-case", "The async lambda that crashed", "A lambda captured a local by reference and was posted to a thread pool — the function returned, the local died, the lambda read freed memory.", "Reference capture outlived the captured variable — dangling reference.", "[&] capture in deferred/async context — source died before lambda ran.", "Captured by value [=] or shared_ptr — lambda owns what it needs."),
      ],
    },
    {
      id: "mutable-generic",
      title: "mutable and generic lambdas",
      simpler: "Lambda's operator() is const by default — can't modify captures. mutable removes const. auto parameters (C++14) make lambdas generic — they work with any type, like templates.",
      blocks: [
        text("mg-1", `**mutable**: lambda's \`operator()\` is const — captures can't be modified. \`mutable\` removes const:\n\n\`auto counter = [n=0]() mutable { return ++n; };\` — modifies capture.\n\n**Generic lambdas** (C++14): \`auto\` params → template operator():\n\n\`auto twice = [](auto x){ return x * 2; };\` — works for int, double, string.`),
        { id: "mg-code", type: "code", lang: "cpp", runnable: false, source: `auto counter = [n=0]() mutable { return ++n; };
counter();  // 1
counter();  // 2 — n persists between calls

// Without mutable: error — can't modify const capture

auto twice = [](auto x) { return x * 2; };
twice(5);      // 10 — int
twice(2.5);    // 5.0 — double` },
        question("q-mut", "mutable", "mutable lambda allows...", {
          modify: "Modifying captures — operator() isn't const",
          copy: "Copying",
          share: "Sharing",
        }, "modify", "Default operator() is const — mutable makes captures modifiable.", { difficulty: 2 }),
        realCase("mut-case", "The counter that reset every call", "A lambda captured a counter by value and tried to increment it — compile error: 'increment of read-only variable'.", "Lambda operator() is const — captures are const by default.", "Attempted to modify capture without mutable.", "Added mutable — capture becomes modifiable member."),
      ],
    },
    {
      id: "lifetime",
      title: "Lambda lifetime pitfalls",
      simpler: "Captures have lifetimes — references die with their source, copies persist. The classic bug: capturing `this` or a local by reference, then the lambda outlives them. Store shared_ptr captures for shared ownership.",
      blocks: [
        text("life-1", `**Lambda lifetime rules**:\n\n- By-value captures: lambda owns a copy — safe, lives as long as lambda\n- By-reference captures: must outlive lambda — dangling if source dies\n- \`this\` capture: if object dies before lambda, dangling\n- Capturing temporaries by reference: they die at end of full expression\n\nFor deferred/async lambdas: capture by value or shared_ptr — never rely on references outliving scope.`),
        { id: "life-code", type: "code", lang: "cpp", runnable: false, source: `auto make_lambda() {
  int x = 42;
  return [&]{ return x; };  // DANGLES — x dies at return
}
// Fix: [=] or capture shared_ptr

auto safe = [x=std::make_shared<int>(42)]{ return *x; };` },
        question("q-life", "dangling-ref", "Returning a lambda that captured local by reference...", {
          dangle: "Dangles — captured variable dies at function exit",
          safe: "Safe — copy made",
          error: "Compile error",
        }, "dangle", "Reference captures alias the original — when it dies, the lambda reads freed memory.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Lambdas for short callbacks — sort predicates, algorithm params",
      "Capture by value [=] or explicit [x] for deferred/async — safe",
      "mutable for stateful lambdas (counters, accumulators)",
      "auto params for generic lambdas",
      "shared_ptr captures for shared ownership in deferred contexts",
      "Explicit captures [x, &y] — only what you need",
    ],
    avoid: [
      "[&] capture in async/deferred contexts — dangling risk",
      "Capturing this by reference in long-lived lambdas",
      "Capturing everything when you need one variable",
      "Assuming by-value captures see updates — they're snapshots",
      "Returning lambdas that capture locals by reference",
    ],
  },

  explain: {
    prompt: "Explain C++ lambdas: closure objects, capture modes (& vs =), mutable, generic lambdas, and lifetime pitfalls.",
    modelAnswer: "A lambda is a closure object — compiler generates a class with captures as members and operator() as the function. Capture modes: [&] by reference (aliases original, dangles if it dies), [=] by copy (safe snapshot, may be stale), mixed [x, &y]. Lambda's operator() is const — mutable allows modifying captures. auto params (C++14) make generic lambdas. Lifetime pitfalls: reference captures outliving their source = dangling UB; this captures can dangle; temporaries die at expression end. For deferred/async: capture by value or shared_ptr.",
  },

  reviewQuestions: [
    reviewQuestion("r-cl", "closure", "Lambda is...", { object: "Closure object with state", function: "Function", pointer: "Function pointer" }, "object", "Compiler-generated class."),
    reviewQuestion("r-cap", "capture-modes", "[&] captures...", { ref: "By reference — dangles if source dies", copy: "By copy", ptr: "Pointer" }, "ref", "Aliases original."),
    reviewQuestion("r-mut", "mutable", "mutable allows...", { modify: "Modifying captures", copy: "Copying", share: "Sharing" }, "modify", "Removes const from operator()."),
    reviewQuestion("r-life", "dangling-ref", "Lambda capturing local by ref that outlives it...", { dangle: "Dangles — UB", safe: "Safe", error: "Error" }, "dangle", "Reference to dead variable."),
    reviewQuestion("r-gen", "generic", "auto params make lambda...", { generic: "Generic — works with any type", slow: "Slow", copy: "Copy" }, "generic", "Template operator() deduction."),
    reviewQuestion("r-val", "capture-modes", "[=] capture gives...", { copy: "Copy snapshot — safe but stale", ref: "Reference", ptr: "Pointer" }, "copy", "Owns copy — doesn't see updates."),
  ],

  summary: [
    "Lambda = closure object, not just a function",
    "[&] = reference (dangles); [=] = copy (safe, stale)",
    "mutable allows modifying captures",
    "auto params = generic lambdas",
    "Reference captures in async = dangling UB",
    "Capture by value/shared_ptr for deferred contexts",
  ],

  sources: [
    { label: "cppreference: Lambda expressions", url: "https://en.cppreference.com/w/cpp/language/lambda" },
    { label: "cppreference: Closure", url: "https://en.cppreference.com/w/cpp/language/lambda_capture" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
