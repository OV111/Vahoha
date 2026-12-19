// Same shape as cpp-syntax.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-concurrency",
  title: "C++ concurrency",
  mystery: "A counter incremented by 4 threads produced 7 instead of 4000. Each thread 'did' ++count a thousand times — the code was correct, the result was wrong, and it only failed under load. What did the threads actually share?",
  minutes: 55,
  lang: "cpp",
  requires: ["cpp-classes", "cpp-memory"],

  shortAnswer:
    "Data races — concurrent unsynchronized access with ≥1 write — are undefined behavior, not just wrong results. std::mutex + lock_guard serializes access; std::condition_variable waits on predicates; std::atomic gives thread-safe ops on primitives. std::jthread auto-joins with stop_token; std::async + future returns task results. TSan finds races in CI.",

  ideas: [
    { id: "data-race-ub", text: "A data race — concurrent access to same memory, ≥1 write, no synchronization — is undefined behavior, not just a wrong result" },
    { id: "mutex-guard", text: "std::mutex serializes access; std::lock_guard/std::unique_lock RAII-locks and unlocks on every path including exceptions" },
    { id: "condition-variable", text: "std::condition_variable waits for a predicate — always wait under a mutex with a predicate to avoid missed wakeups" },
    { id: "atomic", text: "std::atomic<T> gives thread-safe read-modify-write on primitives — fetch_add, compare_exchange; not a general mutex replacement" },
    { id: "jthread-future", text: "std::jthread auto-joins and supports stop_token for cooperative cancel; std::async returns std::future for the result" },
    { id: "tsan", text: "ThreadSanitizer (-fsanitize=thread) detects data races at runtime — compile it into CI" },
  ],

  misconceptions: [
    {
      id: "race-just-wrong",
      belief: "A data race just gives wrong results sometimes — it's a logic bug",
      correction: "Data races are undefined behavior — the compiler may optimize assuming no race exists, producing arbitrary behavior including 'works in debug, crashes in release'.",
    },
    {
      id: "mutex-everything",
      belief: "Lock a mutex around everything shared to be safe",
      correction: "Over-locking kills parallelism and invites deadlock. Lock only shared state, hold locks briefly, use atomics for simple counters, and prefer message passing.",
    },
    {
      id: "atomic-mutex",
      belief: "std::atomic replaces mutexes for all shared state",
      correction: "atomics work on single primitives (int, bool, pointer). Compound invariants across multiple variables still need mutexes — atomic<int> can't protect 'if a < b then...'.",
    },
    {
      id: "cv-no-predicate",
      belief: "condition_variable.wait() without a predicate is fine",
      correction: "Spurious wakeups happen — wait(lock, pred) re-checks the condition after waking. Without the predicate you can proceed when the condition isn't actually true.",
    },
    {
      id: "thread-dtor",
      belief: "std::thread cleans up when it goes out of scope",
      correction: "A joinable std::thread's destructor calls std::terminate — you must join() or detach(). std::jthread (C++20) auto-joins and is the safer default.",
    },
    {
      id: "shared-ptr-safe",
      belief: "shared_ptr makes shared objects thread-safe",
      correction: "shared_ptr's refcount is atomic, but the object it points to is not — concurrent access to the object still races. Protect the object separately.",
    },
  ],

  sections: [
    {
      id: "races",
      title: "Data races are UB",
      simpler:
        "Two people editing the same document at once without talking — the result isn't just 'confusing', it's undefined. The compiler assumes no race exists and optimizes accordingly, so 'it worked in testing' proves nothing.",
      blocks: [
        text(
          "race-1",
          `A **data race** is concurrent access to the same memory location where at least one access is a write, with no happens-before ordering. It's **undefined behavior** — the standard doesn't say what happens, so the compiler may reorder, cache, or eliminate code assuming races don't occur.

This is why 'it worked on my machine' fails: debug builds often mask races that release builds expose through optimization. **ThreadSanitizer** (\`-fsanitize=thread\`) instruments your code and reports races with stack traces — run it in CI.

The fix is always **synchronization**: mutexes, atomics, or message passing — something that establishes happens-before.`,
        ),
        {
          id: "race-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `int counter = 0;

void worker() {
  for (int i = 0; i < 1000; ++i)
    ++counter;   // RACE — read-modify-write, not atomic
}

// 4 threads -> counter ends up wrong (not 4000)
// Fix: std::atomic<int> counter; or protect with mutex`,
        },
        question(
          "q-race",
          "data-race-ub",
          "Why is a data race worse than just 'wrong results'?",
          {
            ub: "It's undefined behavior — compiler may optimize assuming no race, producing arbitrary results",
            slow: "It's slower",
            crash: "It always crashes",
          },
          "ub",
          "Races are UB — 'works in debug' doesn't mean 'works in release'. The compiler assumes they don't happen.",
          { difficulty: 2 },
        ),
        realCase(
          "race-case",
          "The counter that only failed in production",
          "A stats counter incremented by worker threads passed all tests. In production under load, counts were consistently ~30% low.",
          "Data race on ++counter — read-modify-write isn't atomic. Threads read the same value, incremented, wrote back — lost updates. Debug builds had different timing that masked it.",
          "Unsynchronized concurrent ++ is a data race — UB, and the lost-update pattern is the classic symptom.",
          "Changed to std::atomic<int> with fetch_add — now thread-safe and correct under load.",
        ),
      ],
    },
    {
      id: "mutex",
      title: "Mutexes and lock guards",
      simpler:
        "A mutex is a 'one person at a time' sign for shared data. lock_guard is the automatic version — you take the sign on entry and it's returned on exit, even if you leave early or an exception flies.",
      blocks: [
        text(
          "mutex-1",
          `\`std::mutex\` serializes access to shared state — only one thread holds it at a time. **std::lock_guard** is RAII: locks on construction, unlocks on destruction — every exit path covered, including exceptions.

\`std::unique_lock\` is more flexible — can lock/unlock manually, works with condition variables, supports defer_lock. Use lock_guard when you just need scope-bound locking.

**Deadlock**: two threads each hold a lock the other needs — circular wait. Prevent with consistent lock ordering, std::scoped_lock for multiple mutexes, or redesign to avoid holding locks.

\`\`\`cpp
std::mutex m;
void add(int x) {
  std::lock_guard<std::mutex> lock(m);  // locked here
  data.push_back(x);                    // protected
}  // unlocked here — even on exception
\`\`\``,
        ),
        {
          id: "mutex-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `std::mutex m;
std::vector<int> shared;

void producer(int n) {
  std::lock_guard lock(m);   // C++17 CTAD
  shared.push_back(n);
}

// unique_lock for condition variables:
std::unique_lock<std::mutex> lock(m);
cv.wait(lock, [&]{ return !queue.empty(); });`,
        },
        question(
          "q-lockguard",
          "mutex-guard",
          "Why prefer std::lock_guard over manual lock()/unlock()?",
          {
            raii: "RAII unlocks on every exit path — return, break, exception — can't be forgotten",
            fast: "It's faster",
            simple: "It's simpler syntax",
          },
          "raii",
          "lock_guard's destructor unlocks — same guarantee as any RAII. Manual unlock misses exception paths.",
          { difficulty: 1 }),
        question(
          "q-deadlock",
          "mutex-guard",
          "Thread A holds mutex1 wants mutex2; Thread B holds mutex2 wants mutex1. This is...",
          {
            deadlock: "Deadlock — circular wait, neither can proceed",
            race: "A data race",
            livelock: "Livelock",
          },
          "deadlock",
          "Circular wait = deadlock. Fix with consistent lock ordering or scoped_lock.",
          { difficulty: 2 }),
        realCase(
          "deadlock-case",
          "The two-lock deadlock",
          "A transfer function locked account A's mutex then B's. A concurrent reverse transfer locked B then A. Under load, both hung forever.",
          "Circular wait — each thread held one lock and waited for the other. Classic ABBA deadlock.",
          "Inconsistent lock ordering — thread1 locks A→B, thread2 locks B→A.",
          "Ordered locks by address (always lock lower address first) or used std::scoped_lock for atomic multi-lock.",
        ),
      ],
    },
    {
      id: "cv-atomic",
      title: "Condition variables and atomics",
      simpler:
        "A condition variable is an 'I'm waiting for X' sign — you wait under a mutex until the condition is true, then proceed. atomics are hardware-level thread-safe operations on single values — counters, flags — no mutex needed.",
      blocks: [
        text(
          "cv-1",
          `**std::condition_variable** lets threads wait for a condition: \`cv.wait(lock, pred)\` releases the mutex and sleeps until notified, then re-acquires and re-checks pred. Always use the predicate form — spurious wakeups happen.

**std::atomic<T>** gives thread-safe operations on primitives: \`fetch_add\`, \`compare_exchange\`, \`load\`/\`store\` with memory orderings. Use for counters, flags, simple state — NOT for compound invariants.

\`\`\`cpp
std::atomic<int> counter{0};
counter.fetch_add(1);  // thread-safe ++

std::condition_variable cv;
cv.wait(lock, [&]{ return !queue.empty(); });
\`\`\``,
        ),
        {
          id: "cv-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// Producer-consumer with condition_variable
std::mutex m;
std::condition_variable cv;
std::queue<int> q;
bool done = false;

void consumer() {
  std::unique_lock lock(m);
  cv.wait(lock, [&]{ return !q.empty() || done; });
  if (!q.empty()) { int x = q.front(); q.pop(); }
}

// atomic flag
std::atomic<bool> stop{false};
while (!stop.load()) { work(); }`,
        },
        question(
          "q-cv-pred",
          "condition-variable",
          "Why must condition_variable.wait() use a predicate?",
          {
            spurious: "Spurious wakeups happen — the predicate re-checks the real condition after waking",
            fast: "It's faster",
            legal: "It's required by law",
          },
          "spurious",
          "wait() can wake without notification — the predicate ensures the condition is actually true before proceeding.",
          { difficulty: 2 }),
        question(
          "q-atomic",
          "atomic",
          "std::atomic<int> is appropriate for...",
          {
            counter: "Simple counters, flags — single-value thread-safe ops",
            vector: "Protecting a vector's contents",
            all: "All shared state",
          },
          "counter",
          "Atomics work on single primitives — compound invariants (if a<b then...) still need mutexes.",
          { difficulty: 2 }),
      ],
    },
    {
      id: "threads-futures",
      title: "jthread, async and futures",
      simpler:
        "std::thread is a raw worker — you must join() or detach() or it terminates. std::jthread (C++20) auto-joins and supports stop_token for cooperative cancellation. std::async runs a task and returns a std::future you can .get() the result from.",
      blocks: [
        text(
          "thread-1",
          `**std::jthread** (C++20): like thread but auto-joins on destruction and supports \`stop_token\` for cooperative cancellation — the thread checks \`stop_requested()\` and exits cleanly. Prefer it over std::thread.

**std::async** launches a task and returns **std::future** — call \`.get()\` to wait for and retrieve the result (or exception). \`.wait()\` waits without getting. Futures also work with \`std::promise\` for manual result setting.

**Thread sanitizer** finds races — compile with \`-fsanitize=thread\` in CI.`,
        ),
        {
          id: "thread-code",
          type: "code",
          lang: "cpp",
          runnable: false,
          source: `// jthread with stop_token (C++20)
std::jthread worker([](std::stop_token stop) {
  while (!stop.stop_requested()) {
    doWork();
    std::this_thread::sleep_for(1ms);
  }
});  // auto-joins on destruction

// async + future
auto fut = std::async(std::launch::async, compute, arg);
int result = fut.get();  // waits, returns value or throws`,
        },
        question(
          "q-jthread",
          "jthread-future",
          "Why prefer std::jthread over std::thread?",
          {
            auto: "Auto-joins on destruction — no terminate() if forgotten; supports stop_token",
            fast: "It's faster",
            simple: "It's simpler",
          },
          "auto",
          "std::thread's destructor calls terminate() if still joinable — jthread auto-joins and adds cooperative cancellation.",
          { difficulty: 2 }),
        question(
          "q-future",
          "jthread-future",
          "What does std::future::get() do?",
          {
            wait: "Waits for the result and returns it — or rethrows the exception",
            check: "Checks if ready",
            cancel: "Cancels the task",
          },
          "wait",
          "get() blocks until the async task completes, returns the value, or propagates the exception.",
          { difficulty: 1 }),
        realCase(
          "terminate-case",
          "The thread that killed the process",
          "A worker std::thread went out of scope while still joinable during shutdown. The process called std::terminate and died mid-cleanup.",
          "std::thread's destructor requires join() or detach() first — a joinable thread destructing is terminate() by design.",
          "The thread object was destroyed without joining — the standard mandates termination for joinable thread destruction.",
          "Switched to std::jthread — auto-joins on destruction, no manual join needed, cleaner shutdown.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::jthread over std::thread — auto-join, stop_token cancellation",
      "std::lock_guard for scope-bound mutex locking; unique_lock for condition variables",
      "std::condition_variable with predicate for producer-consumer",
      "std::atomic for simple counters/flags — not compound invariants",
      "std::async + future for task results",
      "ThreadSanitizer in CI to catch races",
    ],
    avoid: [
      "Data races — they're UB, not just bugs; always synchronize",
      "Holding locks across I/O or long operations",
      "condition_variable.wait() without a predicate",
      "std::thread without join/detach — destructor terminates",
      "shared_ptr as a thread-safety mechanism — refcount is atomic, object isn't",
      "Over-locking — prefer atomics and message passing where possible",
    ],
  },

  explain: {
    prompt:
      "Explain C++ concurrency: data races as UB, mutexes/lock guards, condition variables, atomics, jthread/async/futures, and TSan.",
    modelAnswer:
      "Data races — concurrent unsynchronized access with ≥1 write — are undefined behavior, not just wrong results; the compiler assumes they don't happen. std::mutex serializes access; std::lock_guard RAII-locks on every exit path; std::unique_lock works with condition variables. std::condition_variable waits for predicates (always use pred form — spurious wakeups). std::atomic gives thread-safe ops on primitives — counters, flags — not compound invariants. std::jthread auto-joins and supports stop_token; std::async returns std::future for results. Deadlock from circular wait needs consistent lock ordering or scoped_lock. TSan (-fsanitize=thread) finds races in CI.",
  },

  reviewQuestions: [
    reviewQuestion("r-race", "data-race-ub", "A data race is...", {
      ub: "Undefined behavior — concurrent access, ≥1 write, no sync",
      wrong: "Just wrong results",
      slow: "Slow code",
    }, "ub", "Races are UB — compiler optimizes assuming they don't happen.", { difficulty: 1 }),
    reviewQuestion("r-lockguard", "mutex-guard", "lock_guard's advantage over manual lock/unlock...", {
      raii: "RAII unlocks on every path including exceptions",
      fast: "It's faster",
      simple: "Simpler syntax",
    }, "raii", "Destructor unlocks — can't be forgotten on exception paths.", { difficulty: 1 }),
    reviewQuestion("r-deadlock", "mutex-guard", "ABBA deadlock is...", {
      circular: "Circular wait — each holds one lock, wants the other",
      race: "A data race",
      livelock: "Livelock",
    }, "circular", "Inconsistent lock ordering — fix with ordering or scoped_lock.", { difficulty: 2 }),
    reviewQuestion("r-cv", "condition-variable", "condition_variable.wait needs a predicate because...", {
      spurious: "Spurious wakeups — predicate re-checks the real condition",
      fast: "It's faster",
      legal: "Required by law",
    }, "spurious", "wait() can wake without notification — predicate ensures condition holds.", { difficulty: 2 }),
    reviewQuestion("r-atomic", "atomic", "std::atomic is for...", {
      primitive: "Single primitives — counters, flags, simple state",
      all: "All shared state",
      vector: "Vectors",
    }, "primitive", "Atomics work on one value — compound invariants need mutexes.", { difficulty: 2 }),
    reviewQuestion("r-jthread", "jthread-future", "std::jthread beats std::thread because...", {
      auto: "Auto-joins + stop_token — no terminate() on destruction",
      fast: "It's faster",
      simple: "Simpler",
    }, "auto", "thread's destructor terminates if joinable — jthread auto-joins safely.", { difficulty: 2 }),
  ],

  summary: [
    "Data races are UB — synchronize or it's undefined, not just wrong",
    "mutex + lock_guard for scope-bound locking; unique_lock for condition variables",
    "condition_variable always waits with a predicate — spurious wakeups exist",
    "atomic for single primitives; mutexes for compound invariants",
    "jthread auto-joins + stop_token; async + future for task results",
    "TSan in CI catches races; consistent lock ordering prevents deadlock",
  ],

  sources: [
    { label: "cppreference: Concurrency support", url: "https://en.cppreference.com/w/cpp/thread" },
    { label: "cppreference: atomics", url: "https://en.cppreference.com/w/cpp/atomic" },
    { label: "cppreference: jthread", url: "https://en.cppreference.com/w/cpp/thread/jthread" },
    { label: "cppreference: condition_variable", url: "https://en.cppreference.com/w/cpp/thread/condition_variable" },
    { label: "C++ Concurrency in Action (Williams)", url: "https://www.manning.com/books/c-plus-plus-concurrency-in-action-second-edition" },
    { label: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" },
  ],
};
