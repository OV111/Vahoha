// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-threads",
  title: "C++ threads and synchronization",
  mystery: "A thread pool processes tasks — but 'done' callbacks sometimes fire before the work finishes, and shutdown hangs forever. std::async returns a future you must wait on; jthread auto-joins but needs stop tokens; condition variables sleep until signaled. Which tool for which job?",
  minutes: 40,
  lang: "cpp",
  requires: ["cpp-memory-model"],

  shortAnswer:
    "std::jthread (C++20) is the modern thread — auto-joins, supports stop_token for cooperative cancellation. std::async runs functions returning futures. std::mutex + lock_guard protect shared data. std::condition_variable sleeps threads until notified — for producer/consumer. Always join/detach deliberately; detached threads accessing dead stack = UB.",

  ideas: [
    { id: "jthread", text: "std::jthread auto-joins on destruction + stop_token for cooperative cancellation — preferred over std::thread" },
    { id: "async-future", text: "std::async returns std::future — get() blocks for result; async launches on thread pool" },
    { id: "mutex", text: "std::mutex + std::lock_guard/std::unique_lock protect shared data — RAII locking" },
    { id: "condvar", text: "std::condition_variable sleeps until predicate true — wait(lock, pred) avoids missed wakeups" },
    { id: "join-detach", text: "Threads must join or detach — jthread joins automatically; detached threads must not touch dead stack" },
  ],

  misconceptions: [
    {
      id: "thread-safe-everything",
      belief: "std::thread makes code thread-safe",
      correction: "Threads share memory — you still need mutexes/atomics for shared data. Threads are just execution contexts.",
    },
    {
      id: "detach-safe",
      belief: "Detaching a thread is fine — it cleans itself up",
      correction: "Detached threads accessing destroyed stack/objects = UB. Only detach truly independent work (e.g., logging to file).",
    },
    {
      id: "condvar-simple",
      belief: "condition_variable.wait() is safe without predicate",
      correction: "wait() without predicate has missed-wakeup races — always use wait(lock, pred) which rechecks under lock.",
    },
  ],

  sections: [
    {
      id: "jthread",
      title: "std::jthread and stop_token",
      simpler: "std::jthread is std::thread with training wheels — it automatically joins when destroyed (no terminate on scope exit) and supports stop_token for cooperative cancellation. The modern default.",
      blocks: [
        text("jt-1", `**std::jthread** (C++20) improves on std::thread:\n\n- Auto-joins on destruction — no forgotten join → no terminate\n- \`request_stop()\` + \`stop_token\` — cooperative cancellation\n- \`std::stop_callback\` — register cleanup on stop\n\n\`\`\`cpp\nstd::jthread worker([&](std::stop_token st) {\n  while (!st.stop_requested()) { work(); }\n});\nworker.request_stop();  // signal stop\n// destructor joins automatically\n\`\`\`cpp`),
        { id: "jt-code", type: "code", lang: "cpp", runnable: false, source: `std::jthread t([](std::stop_token st) {
  while (!st.stop_requested()) {
    do_chunk();
    std::this_thread::sleep_for(1ms);
  }
});
// t goes out of scope → joins automatically
t.request_stop();  // cooperative cancel` },
        question("q-jt", "jthread", "std::jthread advantage over std::thread...", {
          auto: "Auto-joins + stop_token for cancellation",
          fast: "Faster",
          simple: "Simpler API only",
        }, "auto", "RAII join prevents terminate; stop_token enables clean shutdown.", { difficulty: 2 }),
        realCase("jt-case", "The thread that terminated the program", "A std::thread went out of scope without join/detach — std::terminate called, program crashed on shutdown.", "std::thread destructor requires join/detach — forgetting it terminates.", "std::thread not joined before scope exit.", "Switched to std::jthread — auto-join on destruction."),
      ],
    },
    {
      id: "async",
      title: "std::async and futures",
      simpler: "std::async runs a function asynchronously and returns a std::future — a placeholder for the result. future.get() blocks until ready. Unlike raw threads, async manages the thread for you.",
      blocks: [
        text("as-1", `**std::async** launches async work returning **std::future**:\n\n\`auto fut = std::async(std::launch::async, func, args...);\`\n\`auto result = fut.get();\` — blocks for result\n\nLaunch policies: \`async\` (new thread), \`deferred\` (runs on get()), \`any\` (implementation chooses).\n\nFuture also supports wait(), wait_for(), valid() — check readiness without blocking.`),
        { id: "as-code", type: "code", lang: "cpp", runnable: false, source: `auto fut = std::async([]{ return expensive_computation(); });
// ... do other work ...
auto result = fut.get();  // blocks until done

// Deferred:
auto fut2 = std::async(std::launch::deferred, []{ return 42; });
// doesn't run until get() called` },
        question("q-as", "async-future", "std::async returns...", {
          future: "std::future — placeholder for async result",
          thread: "std::thread",
          promise: "std::promise",
        }, "future", "future.get() blocks for the result; async manages the underlying thread.", { difficulty: 1 }),
        realCase("as-case", "The result that was never ready", "Code called std::async with launch::deferred then checked a shared flag expecting async completion — deferred doesn't run until get().", "Deferred launch doesn't execute until future.get() — code assumed it ran immediately.", "Wrong launch policy assumption — deferred is lazy.", "Used launch::async explicitly or called get() to trigger deferred."),
      ],
    },
    {
      id: "mutex-cv",
      title: "Mutexes and condition variables",
      simpler: "mutex + lock_guard protects shared data — RAII lock/unlock. condition_variable lets threads sleep until a condition is true — producer/consumer pattern. Always use wait(lock, pred) to avoid missed wakeups.",
      blocks: [
        text("mc-1", `**Mutex** protects shared data:\n\n\`std::mutex m; std::lock_guard lock(m); shared++;\` — RAII, unlocks on scope exit.\n\n**condition_variable** for waiting:\n\n\`cv.wait(lock, pred)\` — sleeps until pred true (rechecks under lock — avoids missed wakeups).\n\nProducer/consumer: producer notifies after push, consumer waits for non-empty.`),
        { id: "mc-code", type: "code", lang: "cpp", runnable: false, source: `std::mutex m;
std::condition_variable cv;
std::queue<int> q;

// Consumer:
std::unique_lock lock(m);
cv.wait(lock, [&]{ return !q.empty(); });  // pred rechecked!
int val = q.front(); q.pop(); lock.unlock();

// Producer:
{ std::lock_guard l(m); q.push(42); }
cv.notify_one();` },
        question("q-cv", "condvar", "cv.wait(lock, pred) is safer than wait(lock) because...", {
          recheck: "Pred rechecked under lock — avoids missed wakeups",
          fast: "Faster",
          simple: "Simpler",
        }, "recheck", "wait(lock) can miss notifications between check and sleep; predicate version loops until true.", { difficulty: 3 }),
        realCase("cv-case", "The consumer that slept forever", "A consumer checked queue empty, then called cv.wait() — producer notified between check and wait, consumer slept forever.", "Missed wakeup — notification arrived between predicate check and wait() call.", "wait() without predicate — no recheck under lock.", "Used cv.wait(lock, pred) — predicate rechecked atomically with lock."),
      ],
    },
    {
      id: "join-detach",
      title: "Join, detach, and thread lifetime",
      simpler: "Every thread must be joined (wait for completion) or detached (run independently). jthread joins automatically. Detached threads must not access destroyed stack — only truly independent work should detach.",
      blocks: [
        text("jd-1", `**Thread lifetime**:\n\n- **join()** — wait for thread to finish; must be called or std::terminate\n- **detach()** — thread runs independently; can't be joined; must not touch dead stack\n- **jthread** — auto-joins on destruction\n\nDetached threads accessing locals/references that die = UB. Only detach fire-and-forget work (logging, metrics) that owns its data.`),
        { id: "jd-code", type: "code", lang: "cpp", runnable: false, source: `void worker() { /* ... */ }

std::thread t(worker);
t.join();          // wait for completion
// or
t.detach();        // runs independently — DANGEROUS if accesses stack

// jthread — safest:
std::jthread jt(worker);  // auto-joins on scope exit` },
        question("q-jd", "join-detach", "Detached thread accessing a local variable after scope exit...", {
          ub: "UB — dangling reference to dead stack",
          safe: "Safe — thread owns copy",
          leak: "Memory leak",
        }, "ub", "Detached threads outlive scope — references to dead stack are dangling.", { difficulty: 2 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::jthread as default — auto-join + stop_token",
      "std::async for 'run and get result later' — futures",
      "std::mutex + lock_guard for shared data protection",
      "condition_variable with predicate for producer/consumer",
      "Join or jthread — never forget thread lifetime",
      "Detach only for truly independent fire-and-forget work",
    ],
    avoid: [
      "std::thread without join/detach — terminate",
      "Detached threads touching stack/locals — UB",
      "cv.wait() without predicate — missed wakeups",
      "Sharing data without synchronization — races",
      "std::async deferred expecting immediate execution",
    ],
  },

  explain: {
    prompt: "Explain C++ threading: jthread vs thread, async/futures, mutexes, condition variables, and join/detach semantics.",
    modelAnswer: "std::jthread (C++20) auto-joins + stop_token for cancellation — preferred over std::thread which requires manual join/detach. std::async returns std::future — get() blocks for result, launch policies control execution. std::mutex + lock_guard protect shared data via RAII. std::condition_variable sleeps threads until predicate true — always use wait(lock, pred) to avoid missed wakeups. Threads must join or detach; detached threads accessing dead stack = UB. jthread handles join automatically.",
  },

  reviewQuestions: [
    reviewQuestion("r-jt", "jthread", "jthread advantage...", { auto: "Auto-join + stop_token", fast: "Faster", simple: "Simpler" }, "auto", "RAII join, cooperative cancel."),
    reviewQuestion("r-async", "async-future", "async returns...", { future: "std::future for result", thread: "Thread", promise: "Promise" }, "future", "get() blocks for result."),
    reviewQuestion("r-mutex", "mutex", "lock_guard...", { raii: "RAII lock/unlock", manual: "Manual", atomic: "Atomic" }, "raii", "Unlocks on scope exit."),
    reviewQuestion("r-cv", "condvar", "wait(lock,pred) prevents...", { missed: "Missed wakeups", deadlock: "Deadlock", race: "Race" }, "missed", "Predicate rechecked under lock."),
    reviewQuestion("r-detach", "join-detach", "Detached thread + dead stack = ...", { ub: "UB", safe: "Safe", leak: "Leak" }, "ub", "Dangling references."),
    reviewQuestion("r-forget", "join-detach", "std::thread without join = ...", { terminate: "std::terminate", leak: "Leak", safe: "Safe" }, "terminate", "Destructor requires join/detach."),
  ],

  summary: [
    "jthread = auto-join + stop_token — modern default",
    "async = future for async results",
    "mutex + lock_guard = RAII shared data protection",
    "condition_variable + predicate = no missed wakeups",
    "join or detach required — jthread auto-joins",
    "Detached threads must not touch dead stack",
  ],

  sources: [
    { label: "cppreference: jthread", url: "https://en.cppreference.com/w/cpp/thread/jthread" },
    { label: "cppreference: async", url: "https://en.cppreference.com/w/cpp/thread/async" },
    { label: "cppreference: condition_variable", url: "https://en.cppreference.com/w/cpp/thread/condition_variable" },
    { label: "C++ Concurrency in Action", url: "https://www.manning.com/books/c-plus-plus-concurrency-in-action-second-edition" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
