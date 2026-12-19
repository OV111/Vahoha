// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-coroutines",
  title: "C++ coroutines",
  mystery: "A function 'returns' three times — yield 1, yield 2, yield 3 — yet it's a single function call. The caller gets values one at a time, pauses between them, and resumes where it left off. How can one function suspend and resume like a generator?",
  minutes: 45,
  lang: "cpp",
  requires: ["cpp-templates", "cpp-modern-idioms"],

  shortAnswer:
    "Coroutines (C++20) are functions that can suspend (co_yield/co_await) and resume, preserving local state. The compiler transforms them into state machines via a promise type. co_yield produces values lazily (generators); co_await suspends on async operations. std::generator (C++23) provides lazy sequences. Lifetime pitfalls: coroutine frame holds state — dangling references/this are dangerous.",

  ideas: [
    { id: "promise-handle", text: "Compiler generates coroutine frame (state) + promise type controlling behavior — initial_suspend, yield_value, await_transform" },
    { id: "suspend-points", text: "co_yield suspends producing value; co_await suspends on awaitable; co_return ends coroutine" },
    { id: "generator", text: "std::generator<T> (C++23) = lazy coroutine producing T values — pull-based iteration" },
    { id: "lifetime", text: "Coroutine frame holds locals — references/this must outlive coroutine; returning dangling refs is UB" },
    { id: "state-machine", text: "Compiler transforms coroutine into state machine — suspension point = state, resume = jump to state" },
  ],

  misconceptions: [
    {
      id: "coroutine-thread",
      belief: "Coroutines are threads or async magic",
      correction: "Coroutines are stackless state machines — they suspend WITHOUT a thread. co_await on async ops may resume on different thread, but coroutine itself isn't a thread.",
    },
    {
      id: "yield-copy",
      belief: "co_yield copies the yielded value",
      correction: "co_yield can move — depends on promise's yield_value. For expensive types, ensure move semantics or the copy happens.",
    },
    {
      id: "coroutine-safe-lifetime",
      belief: "Coroutine locals live as long as the function call",
      correction: "Coroutine frame persists across suspensions — locals live until coroutine completes/destroyed. References to dead stack = dangling.",
    },
  ],

  sections: [
    {
      id: "mechanism",
      title: "Promise type and coroutine handle",
      simpler: "A coroutine isn't a normal function — the compiler splits it into a state machine. The promise type controls what happens at suspension points; the coroutine handle lets you resume/destroy it.",
      blocks: [
        text("mech-1", `**Coroutine mechanics** (C++20):\n\n- Compiler creates **coroutine frame** holding locals + state\n- **promise_type** controls: initial_suspend, yield_value, await_transform, return_value\n- **coroutine_handle** — resume(), destroy(), done()\n- Suspension points save state; resume continues from there\n\nThe function signature hides the machinery — you write \`co_yield x\`, compiler generates the state machine.`),
        { id: "mech-code", type: "code", lang: "cpp", runnable: false, source: `// Conceptual — what compiler generates:
// Frame: { state, locals, promise }
// initial_suspend → suspend at start
// co_yield → suspend + produce value
// resume → continue from suspension point
// co_return → cleanup + destroy frame` },
        question("q-mech", "promise-handle", "Coroutine promise type controls...", {
          behavior: "Suspension/resumption behavior — initial_suspend, yield_value, await_transform",
          memory: "Memory allocation",
          thread: "Threading",
        }, "behavior", "promise_type is the customization point — defines what co_yield/co_await/co_return do.", { difficulty: 3 }),
        realCase("mech-case", "The generator that leaked frames", "A custom coroutine type forgot to destroy the coroutine handle — every suspended coroutine leaked its frame.", "coroutine_handle must be destroyed explicitly — RAII wrapper needed.", "Manual handle management without RAII cleanup.", "Used RAII wrapper or std::generator which handles lifetime."),
      ],
    },
    {
      id: "suspension",
      title: "Suspension points: co_yield, co_await, co_return",
      simpler: "co_yield produces a value and suspends (generator). co_await suspends until an awaitable is ready (async). co_return ends the coroutine and produces return value.",
      blocks: [
        text("sus-1", `**Suspension points**:\n\n- \`co_yield value\` — suspend + produce value (generators)\n- \`co_await awaitable\` — suspend until ready (async I/O, timers)\n- \`co_return value\` — end coroutine, produce return value\n- \`co_await std::suspend_always\` — manual suspend point\n\nEach suspension saves ALL locals in coroutine frame — resume continues exactly where left off.`),
        { id: "sus-code", type: "code", lang: "cpp", runnable: false, source: `// Generator pattern (C++23):
std::generator<int> count_to(int n) {
  for (int i = 1; i <= n; ++i) {
    co_yield i;  // suspend + produce i
  }
  co_return;     // end
}

for (int x : count_to(5)) { ... }  // lazy — computes on demand` },
        question("q-sus", "suspend-points", "co_yield does...", {
          produce: "Produces value + suspends — generator semantics",
          wait: "Waits for async",
          end: "Ends coroutine",
        }, "produce", "co_yield = suspend + yield value to caller. co_await = suspend until ready. co_return = end.", { difficulty: 2 }),
      ],
    },
    {
      id: "generator",
      title: "std::generator (C++23)",
      simpler: "std::generator<T> is the standard lazy sequence — a coroutine that yields T values. Like Python generators or JS function*. Perfect for infinite sequences, lazy pipelines, memory-efficient iteration.",
      blocks: [
        text("gen-1", `**std::generator<T>** (C++23) — standard lazy coroutine:\n\n- \`std::generator<int>\` — yields int values lazily\n- Pull-based — caller requests next value\n- Infinite sequences possible — generator never ends\n- Memory efficient — one value at a time\n\n\`\`\`cpp\nauto fib = []() -> std::generator<int> {\n  int a=0,b=1; while(true){ co_yield a; tie(a,b)=pair{b,a+b}; }\n};\n\`\`\`cpp`),
        { id: "gen-code", type: "code", lang: "cpp", runnable: false, source: `std::generator<int> evens() {
  for (int i = 0; ; i += 2) co_yield i;  // infinite
}

auto it = evens().begin();
std::cout << *it; ++it;  // pull-based — infinite OK` },
        question("q-gen", "generator", "std::generator advantage...", {
          lazy: "Lazy infinite sequences — pull-based, memory efficient",
          fast: "Always faster",
          simple: "Simpler",
        }, "lazy", "Generator yields values on demand — infinite sequences without storing all elements.", { difficulty: 2 }),
        realCase("gen-case", "The infinite sequence that wasn't", "Code needed all primes up to 1M — tried vector, ran out of memory. Needed lazy generation.", "Eager container for infinite/large sequence — memory exhaustion.", "Materializing infinite sequence into container.", "std::generator produces primes lazily — take only what's needed."),
      ],
    },
    {
      id: "lifetime-pit",
      title: "Lifetime pitfalls",
      simpler: "Coroutine frame holds locals across suspensions — references and this pointers can dangle. The coroutine outlives the scope that created it. Same dangling rules as lambdas, but worse — frame persists across suspensions.",
      blocks: [
        text("lp-1", `**Coroutine lifetime pitfalls**:\n\n- Locals live in coroutine frame — persist across suspensions\n- References to stack variables dangle if scope exits before coroutine completes\n- \`this\` pointer — if object dies before coroutine resumes, dangling\n- Returned references to coroutine locals — frame may be destroyed\n\nRule: coroutine must complete before referenced objects die, or capture by value/shared_ptr.`),
        { id: "lp-code", type: "code", lang: "cpp", runnable: false, source: `std::generator<int&> bad() {
  int x = 42;
  co_yield x;  // returns reference to frame local — dangles after!
}

// Fix: yield by value or ensure frame outlives use` },
        question("q-lp", "lifetime", "Coroutine capturing reference to local that dies...", {
          dangle: "Dangles — frame outlives the referenced stack",
          safe: "Safe — frame owns it",
          copy: "Copies",
        }, "dangle", "Frame persists across suspensions — referenced stack may be dead when resumed.", { difficulty: 3 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::generator for lazy sequences — C++23",
      "co_await for async I/O without callback hell",
      "Coroutines for state machines — parsers, generators",
      "RAII coroutine handles — never leak frames",
      "Capture by value/shared_ptr for deferred coroutines",
      "Understand promise_type customization for custom behavior",
    ],
    avoid: [
      "Coroutines without understanding frame lifetime",
      "Returning references to coroutine locals",
      "this captures in long-lived coroutines",
      "Assuming coroutines are threads — they're stackless",
      "co_await without understanding what resumes the coroutine",
    ],
  },

  explain: {
    prompt: "Explain C++ coroutines: promise types, suspension points, std::generator, and lifetime pitfalls.",
    modelAnswer: "Coroutines (C++20) suspend and resume preserving state — compiler generates coroutine frame + promise_type controlling behavior + coroutine_handle for resume/destroy. co_yield produces values (generators), co_await suspends on awaitables (async), co_return ends. std::generator<T> (C++23) provides standard lazy sequences — pull-based, infinite sequences, memory efficient. Lifetime pitfalls: frame holds locals across suspensions — references/this can dangle if scope exits early. Coroutines are stackless state machines, not threads.",
  },

  reviewQuestions: [
    reviewQuestion("r-mech", "promise-handle", "promise_type controls...", { behavior: "Suspend/resume behavior", memory: "Memory", thread: "Threading" }, "behavior", "Customization point for coroutine ops."),
    reviewQuestion("r-sus", "suspend-points", "co_yield...", { produce: "Produces value + suspends", wait: "Waits", end: "Ends" }, "produce", "Generator semantics."),
    reviewQuestion("r-gen", "generator", "std::generator is...", { lazy: "Lazy pull-based sequence", eager: "Eager", thread: "Thread" }, "lazy", "C++23 standard generator."),
    reviewQuestion("r-lp", "lifetime", "Coroutine locals live...", { frame: "In frame across suspensions — can dangle refs", stack: "On stack", heap: "Heap" }, "frame", "Frame persists; refs may die."),
    reviewQuestion("r-notthread", "state-machine", "Coroutines are...", { statemachine: "Stackless state machines", threads: "Threads", async: "Async magic" }, "statemachine", "Suspend without thread."),
    reviewQuestion("r-coawait", "suspend-points", "co_await...", { suspend: "Suspends until awaitable ready", yield: "Yields value", return: "Returns" }, "suspend", "Async suspension point."),
  ],

  summary: [
    "Coroutines = suspendable functions via compiler state machine",
    "promise_type controls suspension behavior",
    "co_yield = generate; co_await = async suspend; co_return = end",
    "std::generator (C++23) = lazy sequences",
    "Frame holds locals — references can dangle",
    "Stackless — not threads, no stack per coroutine",
  ],

  sources: [
    { label: "cppreference: Coroutines", url: "https://en.cppreference.com/w/cpp/language/coroutines" },
    { label: "cppreference: std::generator", url: "https://en.cppreference.com/w/cpp/coroutine/generator" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
