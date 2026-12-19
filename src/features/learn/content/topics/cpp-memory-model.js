// Same shape as py-references-mutability.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "cpp-memory-model",
  title: "C++ memory model and atomics",
  mystery: "Two threads increment a shared counter — expected 200,000, got 137,421. No crash, no error, just lost updates. The increments 'worked' individually but overlapped invisibly. What does the hardware actually guarantee when two cores touch the same memory?",
  minutes: 45,
  lang: "cpp",
  requires: ["cpp-memory", "cpp-undefined-behavior"],

  shortAnswer:
    "The C++ memory model defines what threads can observe: data races (concurrent conflicting access, one write) are UB. Happens-before edges order operations; memory_order controls synchronization strength (relaxed→acquire/release→seq_cst). std::atomic provides race-free primitives; seq_cst is default. TSan catches races. Lock-free algorithms need careful ordering — most code should use mutexes.",

  ideas: [
    { id: "data-race", text: "Data race = concurrent conflicting access (one write) without synchronization = UB — not just 'wrong result'" },
    { id: "happens-before", text: "Happens-before edges order memory operations across threads — without them, writes may be reordered/invisible" },
    { id: "memory-order", text: "memory_order: relaxed (atomic only), acquire/release (sync), seq_cst (total order, default)" },
    { id: "atomic", text: "std::atomic<T> provides race-free read-modify-write — fetch_add, compare_exchange, load/store" },
    { id: "tsan", text: "ThreadSanitizer detects data races at runtime — catches what tests miss" },
  ],

  misconceptions: [
    {
      id: "race-wrong-not-ub",
      belief: "Data races just give wrong results — not UB",
      correction: "Data races are UB in C++ — the compiler may optimize assuming they don't happen, producing arbitrary behavior.",
    },
    {
      id: "atomic-magic",
      belief: "std::atomic makes any code thread-safe",
      correction: "atomics make individual operations race-free, but compound logic still needs synchronization — atomic counter + non-atomic check = race.",
    },
    {
      id: "seq-cst-slow-always",
      belief: "seq_cst is always too slow — use relaxed everywhere",
      correction: "seq_cst is the safe default — on x86 it's nearly free. Relaxed requires proving correctness; premature optimization causes bugs.",
    },
  ],

  sections: [
    {
      id: "races",
      title: "Data races are UB",
      simpler: "When two threads access the same memory and at least one writes, WITHOUT synchronization — that's a data race, and it's undefined behavior. Not 'wrong answer' — literally anything can happen, including the compiler deleting your 'impossible' checks.",
      blocks: [
        text("dr-1", `**Data race** definition: two threads access the same memory location, at least one is a write, and there's no happens-before ordering between them. Result: **undefined behavior** — the compiler assumes races don't happen and optimizes accordingly.\n\nSymptoms: lost updates, torn reads, stale values, crashes in 'impossible' places. TSan detects races at runtime.`),
        { id: "dr-code", type: "code", lang: "cpp", runnable: false, source: `int counter = 0;
// Thread 1 and 2 both do: counter++;
// Read-modify-write isn't atomic — lost updates:
// T1 reads 5, T2 reads 5, both write 6 — one increment lost

std::atomic<int> safe{0};
safe.fetch_add(1);  // atomic — no lost updates` },
        question("q-dr", "data-race", "Data race means...", {
          ub: "Concurrent conflicting access without sync = UB",
          wrong: "Just wrong results",
          slow: "Slow",
        }, "ub", "Not merely incorrect — UB. Compiler assumes races don't happen.", { difficulty: 2 }),
        realCase("dr-case", "The counter that lost 30%", "A stats endpoint incremented a shared counter from 8 threads — expected exact counts, got consistently ~30% low.", "counter++ is read-modify-write — concurrent threads read same value, write same result.", "Non-atomic shared counter accessed from multiple threads.", "std::atomic<int> with fetch_add — race-free increments."),
      ],
    },
    {
      id: "ordering",
      title: "Happens-before and memory ordering",
      simpler: "Threads don't just share memory — they share ORDER. 'Happens-before' says thread A's writes are visible to thread B. memory_order controls how strong that guarantee is: relaxed (just atomic), acquire/release (synchronization), seq_cst (total order).",
      blocks: [
        text("hb-1", `**Happens-before**: operation A happens-before B if A is sequenced-before B in same thread, or A synchronizes-with B (atomic release→acquire), or transitively. Without happens-before, B may see stale values or reordered writes.\n\n**memory_order**:\n- \`relaxed\` — atomic only, no ordering (counters)\n- \`acquire\`/\`release\` — synchronizes-with pairing (flags, queues)\n- \`seq_cst\` — single total order (default, safest)`),
        { id: "hb-code", type: "code", lang: "cpp", runnable: false, source: `std::atomic<bool> ready{false};
std::atomic<int> data{0};

// Writer:
data.store(42, std::memory_order_relaxed);
ready.store(true, std::memory_order_release);  // release

// Reader:
if (ready.load(std::memory_order_acquire)) {  // acquire
  // guaranteed to see data=42 — happens-before established
  int x = data.load();  // sees 42
}` },
        question("q-hb", "happens-before", "Release-acquire pairing ensures...", {
          visible: "Writer's prior writes visible to reader after acquire sees release",
          atomic: "Atomicity only",
          order: "Total order",
        }, "visible", "release publishes, acquire consumes — establishes happens-before, all prior writes visible.", { difficulty: 3 }),
        realCase("hb-case", "The flag that didn't synchronize", "A producer set data then a flag; consumer checked flag then read data — saw flag=true but stale data.", "Plain stores can be reordered — flag visible before data on weak memory models.", "No acquire/release pairing — no happens-before edge.", "Used release/acquire on the flag — data write guaranteed visible after flag observed."),
      ],
    },
    {
      id: "atomics",
      title: "std::atomic operations",
      simpler: "std::atomic<T> provides race-free primitives: load/store, exchange, fetch_add (atomic increment), compare_exchange (CAS loop). seq_cst is default — safe but can be slower on weak architectures. Most code should use mutexes; atomics for lock-free algorithms.",
      blocks: [
        text("at-1", `**std::atomic<T>** operations:\n\n- \`load()\` / \`store()\` — atomic read/write\n- \`fetch_add(1)\` — atomic increment (returns old)\n- \`exchange()\` — atomic swap\n- \`compare_exchange_strong(expected, desired)\` — CAS loop primitive\n\nDefault \`seq_cst\` is safest; \`relaxed\`/\`acq_rel\` for performance when proven correct. Most code should use \`std::mutex\` — atomics for lock-free only.`),
        { id: "at-code", type: "code", lang: "cpp", runnable: false, source: `std::atomic<int> counter{0};
counter.fetch_add(1);           // atomic ++
counter.fetch_add(1, std::memory_order_relaxed);  // faster, less sync

std::atomic_flag lock = ATOMIC_FLAG_INIT;
lock.test_and_set();  // spinlock primitive` },
        question("q-at", "atomic", "std::atomic provides...", {
          racefree: "Race-free individual operations — not compound logic safety",
          all: "Full thread safety",
          mutex: "Mutex replacement always",
        }, "racefree", "Each atomic op is race-free, but sequences still need synchronization — atomics ≠ thread-safe code.", { difficulty: 2 }),
        realCase("at-case", "The atomic that wasn't enough", "A 'thread-safe' cache used atomic<size_t> for size but plain vector for data — size updates were atomic, data writes weren't.", "Compound operation (check size, write data) isn't atomic even with atomic members.", "Atomic on one field doesn't make the whole structure thread-safe.", "Protected whole structure with mutex — atomics only for single-word ops."),
      ],
    },
    {
      id: "tsan-use",
      title: "ThreadSanitizer and when to use what",
      simpler: "TSan instruments your code to detect data races at runtime — like ASan but for threads. Run it in CI on threaded code. Most code: mutexes. Atomics: lock-free queues, counters. seq_cst default; weaken only with proof.",
      blocks: [
        text("ts-1", `**ThreadSanitizer** (\`-fsanitize=thread\`) detects data races — reports racing accesses with stack traces. Run on threaded code in CI.\n\n**Guidelines**:\n- Default: \`std::mutex\` + \`lock_guard\` — simple, correct\n- \`std::atomic\`: single-word ops, lock-free algorithms\n- \`memory_order\`: seq_cst default; weaken only when proven\n- TSan in CI catches races tests miss`),
        { id: "ts-code", type: "code", lang: "cpp", runnable: false, source: `// TSan build:
g++ -std=c++20 -fsanitize=thread -g main.cpp -o main_tsan
./main_tsan  # reports data races with stacks

// Most code: mutex
std::mutex m;
std::lock_guard lock(m);
shared_data++;

// Lock-free: atomic
std::atomic<int> counter;
counter.fetch_add(1);` },
        question("q-ts", "tsan", "ThreadSanitizer detects...", {
          races: "Data races — concurrent conflicting unsynchronized access",
          leaks: "Memory leaks",
          deadlock: "Deadlocks",
        }, "races", "TSan reports racing memory accesses with stack traces — run on threaded code in CI.", { difficulty: 1 }),
      ],
    },
  ],

  whenToUse: {
    use: [
      "std::mutex for most shared state — simple, correct",
      "std::atomic for single-word ops and lock-free algorithms",
      "seq_cst default — weaken ordering only with proof",
      "release/acquire for flag-based synchronization",
      "TSan in CI for threaded code",
      "Design ownership to minimize sharing — threads own their data",
    ],
    avoid: [
      "Data races — UB, not just wrong results",
      "Atomics for compound logic — sequences still race",
      "Premature memory_order weakening — seq_cst is safe default",
      "Assuming volatile = atomic — it's not",
      "Lock-free without TSan verification",
    ],
  },

  explain: {
    prompt: "Explain the C++ memory model: data races as UB, happens-before, memory orderings, std::atomic operations, and ThreadSanitizer.",
    modelAnswer: "Data races (concurrent conflicting access, one write, no sync) are UB — compiler assumes they don't happen. Happens-before edges order memory operations across threads; without them writes may be invisible/reordered. memory_order: relaxed (atomic only), acquire/release (synchronizes-with pairing), seq_cst (total order, default). std::atomic provides race-free load/store/fetch_add/CAS — but compound logic still needs sync. TSan detects races in CI. Most code should use mutexes; atomics for lock-free algorithms with proven ordering.",
  },

  reviewQuestions: [
    reviewQuestion("r-dr", "data-race", "Data race = ...", { ub: "Concurrent conflicting unsync access = UB", wrong: "Wrong results", slow: "Slow" }, "ub", "UB — compiler assumes impossible."),
    reviewQuestion("r-hb", "happens-before", "Release-acquire ensures...", { visible: "Prior writes visible after sync", atomic: "Atomicity", order: "Total order" }, "visible", "Synchronizes-with edge."),
    reviewQuestion("r-mo", "memory-order", "seq_cst is...", { default: "Default — total order, safest", slow: "Always slow", rare: "Rarely used" }, "default", "Safe default; weaken only with proof."),
    reviewQuestion("r-at", "atomic", "atomic guarantees...", { op: "Race-free individual ops", all: "Full safety", mutex: "Mutex" }, "op", "Compound logic still needs sync."),
    reviewQuestion("r-tsan", "tsan", "TSan detects...", { races: "Data races", leaks: "Leaks", deadlock: "Deadlocks" }, "races", "Runtime race detection."),
    reviewQuestion("r-pref", "atomic", "Default threading primitive...", { mutex: "std::mutex", atomic: "atomic always", spin: "Spinlock" }, "mutex", "Simple and correct — atomics for lock-free."),
  ],

  summary: [
    "Data races = UB — compiler assumes they don't happen",
    "Happens-before orders memory ops across threads",
    "memory_order: relaxed/acquire-release/seq_cst",
    "seq_cst default — safe, weaken only with proof",
    "atomics = race-free ops, not compound safety",
    "TSan detects races — mutex for most code",
  ],

  sources: [
    { label: "cppreference: Memory model", url: "https://en.cppreference.com/w/cpp/atomic/memory_order" },
    { label: "cppreference: std::atomic", url: "https://en.cppreference.com/w/cpp/atomic/atomic" },
    { label: "cppreference: Data races", url: "https://en.cppreference.com/w/cpp/language/race" },
    { label: "C++ Concurrency in Action", url: "https://www.manning.com/books/c-plus-plus-concurrency-in-action-second-edition" },
    { label: "LearnCpp.com", url: "https://www.learncpp.com/" },
  ],
};
