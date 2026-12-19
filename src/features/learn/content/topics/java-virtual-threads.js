// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-virtual-threads",
  title: "Virtual threads, scoped values and structured concurrency",
  mystery: "A server with 200 platform threads stops accepting connections at 200 concurrent requests, though each request spends most of its time waiting on a database. A rewrite handles 20,000 requests with the same memory. What changed?",
  minutes: 35,
  lang: "java",
  requires: ["java-threads-sync", "java-executors-futures"],

  shortAnswer:
    "Virtual threads are JDK-managed threads that unmount from a carrier platform thread when they block, so many can wait cheaply. They are final in Java 21 (JEP 444). Scoped values, final in Java 25 (JEP 506), share immutable data with child tasks without ThreadLocal. Structured concurrency groups related tasks into one scope; it is still a preview in Java 21 (JEP 453) and Java 25 (JEP 505, fifth preview). Virtual threads scale concurrency, not the capacity of shared databases or pools.",

  ideas: [
    { id: "virtual", text: "A virtual thread is a lightweight JDK thread that runs on a carrier platform thread and unmounts when it blocks" },
    { id: "mounting", text: "Mounting is cheap and parking does not occupy a carrier, but synchronized blocks and native calls can pin a virtual thread" },
    { id: "scale", text: "Virtual threads make blocking concurrency cheap; bounded shared resources such as DB pools still need a limit" },
    { id: "scoped", text: "ScopedValue binds immutable data for a thread and its structured children; it is final in Java 25, preview in Java 21" },
    { id: "structured", text: "StructuredTaskScope treats concurrent subtasks as one unit with cancellation and one lifetime; it is preview in Java 21 and 25" },
    { id: "versions", text: "Virtual threads are final in Java 21; scoped values are final in Java 25; structured concurrency still needs --enable-preview" },
  ],

  misconceptions: [
    {
      id: "no-block",
      belief: "Virtual threads should never block",
      correction: "Blocking is exactly what they are for. A blocking virtual thread unmounts, so the carrier is free to run another one.",
    },
    {
      id: "unlimited",
      belief: "Virtual threads remove the need for connection pool limits",
      correction: "Twenty thousand waiting threads can exhaust a twenty-connection database. Downstream resources still need bounds and backpressure.",
    },
    {
      id: "final-structured",
      belief: "Structured concurrency is a final Java 21 feature",
      correction: "JEP 453 was a preview in Java 21 and JEP 505 is the fifth preview in Java 25. Compile and run with --enable-preview.",
    },
  ],

  sections: [
    {
      id: "virtual",
      title: "Threads without a fixed pool",
      simpler: "A platform thread is a dedicated worker with a big desk. A virtual thread borrows a desk only while it is actually working and gives it back whenever it waits.",
      blocks: [
        text(
          "virtual-text",
          "A platform thread is managed by the OS, has a large stack and is expensive to create in large numbers. A virtual thread is managed by the JVM. When it runs, it is mounted on a carrier platform thread. When it performs a blocking operation such as a socket read or `Thread.sleep`, it unmounts and the carrier is reused for another virtual thread.\\n\\nBecause unmounting is cheap, one virtual thread per request or per task is practical. `Thread.ofVirtual().start(task)` creates one; `Thread.ofVirtual().factory()` gives a factory that can be passed to `Executors.newThreadPerTaskExecutor`.\\n\\nVirtual threads are final in Java 21 (JEP 444). They are ordinary `Thread` objects, so `Thread.currentThread()`, interruption and stack traces still work, but they are always daemon threads and have a fixed default name unless you supply one.",
        ),
        {
          id: "virtual-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "One virtual thread per blocking task",
          source: `import java.util.concurrent.Executors;\n\ntry (var executor = Executors.newThreadPerTaskExecutor(\n        Thread.ofVirtual().factory())) {\n    for (int i = 0; i < 10_000; i++) {\n        int id = i;\n        executor.submit(() -> callRemoteService(id));  // blocking is fine\n    }\n}\n// Thread.ofVirtual().start(() -> run()); also works`,
        },
        question(
          "q-virtual",
          "virtual",
          "What happens to a virtual thread when it blocks?",
          {
            unmount: "It unmounts so the carrier can run another thread",
            carrier: ["The carrier thread blocks with it", "no-block"],
            dies: "It is discarded and recreated",
          },
          "unmount",
          "That is why many blocking virtual threads need few carriers.",
        ),
      ],
    },
    {
      id: "mounting",
      title: "Mounting and pinning",
      simpler: "A virtual thread can step off its shared worker whenever it waits. Some code glues it to that worker, so the worker cannot help anyone else until the code finishes.",
      blocks: [
        text(
          "mounting-text",
          "The JDK arranges unmounting for most blocking operations: sleep, locks, queues, socket I/O and `CompletableFuture` waits. The carrier count defaults to the number of available processors and can be tuned with `jdk.virtualThreadScheduler.parallelism`.\\n\\n**Pinning** prevents unmounting. In Java 21, entering a `synchronized` block or method while blocking, or calling a native method or foreign function that blocks, pins the virtual thread to its carrier. A pinned thread occupies a carrier until it can continue. Replace synchronized with `ReentrantLock` on hot blocking paths; newer JDKs have removed most synchronized pinning, but the habit still matters on Java 21.\\n\\nPinning is visible in JFR events and thread dumps. A small number of pinned threads is harmless; thousands of them can reproduce the same carrier starvation that virtual threads were meant to remove.",
        ),
        compare(
          "mounting-compare",
          `synchronized (lock) {\n    callRemoteService();  // Java 21: carrier is pinned here\n}`,
          `lock.lock();\ntry {\n    callRemoteService();  // virtual thread can unmount\n} finally { lock.unlock(); }`,
          "ReentrantLock lets the scheduler unmount while the blocking call waits.",
        ),
        question(
          "q-pin",
          "mounting",
          "Which pattern can pin a virtual thread to its carrier in Java 21?",
          {
            sync: "Blocking inside a synchronized block",
            sleep: ["Thread.sleep", "no-block"],
            queue: "Waiting on a BlockingQueue",
          },
          "sync",
          "Use ReentrantLock or avoid blocking while holding a monitor.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "scale",
      title: "What scales and what does not",
      simpler: "Cheap workers let every request have its own thread. The database connection pool did not become cheap, so it still decides how many requests can actually work at once.",
      blocks: [
        text(
          "scale-text",
          "Virtual threads lower the cost of concurrency, not the capacity of the resources behind it. If a service has a pool of 20 connections, then 20,000 virtual threads queue for those connections. The fix is to bound concurrency at the entry point, queue deliberately, and apply backpressure rather than letting every request wait.\\n\\nThey suit server-side blocking work, batch jobs with many I/O waits, and simple synchronous code that previously needed callbacks. They do not speed up CPU-bound computations: a hundred CPU-bound virtual threads still compete for the same cores.\\n\\nKeep a bounded executor for CPU work, a semaphore or pool limit for scarce dependencies, and a bulkhead for each downstream service. Observability matters more, because there are far more threads to inspect.",
        ),
        realCase(
          "scale-case",
          "The pool that became the bottleneck",
          "A team replaced a 200-thread pool with virtual threads and let 20,000 requests in at once.",
          "Latency collapsed and the database rejected connections, although the application threads were healthy.",
          "The 50-connection database pool was still the limit; virtual threads only made the queue larger.",
          "Add a semaphore or bulkhead at the boundary and size the database pool deliberately.",
        ),
        question(
          "q-scale",
          "scale",
          "Which task does NOT benefit from virtual threads?",
          {
            cpu: "A CPU-bound image encoding loop",
            io: ["Waiting on a database call", "unlimited"],
            sleep: "Sleeping between retries",
          },
          "cpu",
          "Virtual threads help when threads wait, not when they compute.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "scoped",
      title: "Scoped values",
      simpler: "A scoped value is a note stamped 'valid only inside this request'. Child tasks can read it, and it disappears when the scope ends, with no way to change it halfway through.",
      blocks: [
        text(
          "scoped-text",
          "A `ScopedValue<T>` is declared `static final`. `where(value, boundValue).run(() -> ...)` binds it for the duration of the call; structured child tasks inherit the binding. Unlike `ThreadLocal`, it is immutable during the scope, is not inherited by unrelated threads, and its lifetime is explicit rather than tied to thread reuse.\\n\\nThat makes it a better carrier for a request id, user principal or trace context when using many virtual threads. A `ThreadLocal` can leak between requests on a pooled thread if the code forgets to remove it; a scoped value cannot outlive its `where` block.\\n\\n**Versions:** scoped values were a preview API in Java 21 (JEP 446) and became final in Java 25 (JEP 506). On Java 21, use `--enable-preview`; prefer the final API when compiling for Java 25.",
        ),
        {
          id: "scoped-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Final API in Java 25",
          source: `import java.util.concurrent.ScopedValue;\n\nstatic final ScopedValue<String> USER = ScopedValue.newInstance();\n\nUSER.where("ada").run(() -> {\n    handle(USER.get());          // "ada" in this thread and its subtasks\n});\n// USER.get() outside the scope throws NoSuchElementException`,
        },
        question(
          "q-scoped",
          "scoped",
          "How is a ScopedValue different from a ThreadLocal?",
          {
            immutable: "Its binding cannot change and ends with the scope",
            mutable: ["It can be set by any child task", "final-structured"],
            pooled: "It is cleared only when the thread dies",
          },
          "immutable",
          "Explicit, immutable scope prevents leaks across reused threads.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "structured",
      title: "Structured concurrency",
      simpler: "Tasks started for one request form a family. The family has one deadline, one cancellation switch, and the caller does not leave until every child has reported back.",
      blocks: [
        text(
          "structured-text",
          "A `StructuredTaskScope` forks subtasks and joins them in a `try`-with-resources block. If the owner is interrupted or a failure policy triggers cancellation, unfinished subtasks are interrupted. Leaving the scope waits for all children, so no task is orphaned.\\n\\nThe scope's **Joiner** decides what join returns: collect every successful result, stop on the first failure, or take the first successful result. `joinUntil(deadline)` adds a timeout. The caller gets a single unit of work with a clear lifetime instead of a pile of independent futures.\\n\\n**Versions:** JEP 453 was the first preview in Java 21. JEP 505 is the fifth preview in Java 25 and redesigned the API around `StructuredTaskScope.open(...)` and `Joiner`. Both require `--enable-preview` when compiling and running. The example uses the Java 25 shape; older preview releases used `new StructuredTaskScope.ShutdownOnFailure()`.",
        ),
        {
          id: "structured-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Java 25 preview: javac --release 25 --enable-preview",
          source: `import java.util.concurrent.StructuredTaskScope;\nimport java.util.concurrent.StructuredTaskScope.Joiner;\n\ntry (var scope = StructuredTaskScope.open(\n        Joiner.<String>anySuccessfulResultOrThrow())) {\n    scope.fork(() -> quote("region-a"));\n    scope.fork(() -> quote("region-b"));\n    String best = scope.join().get();\n    System.out.println(best);\n}\n// all children are done or cancelled before execution continues`,
        },
        question(
          "q-structured",
          "structured",
          "What does leaving a StructuredTaskScope guarantee?",
          {
            children: "All child tasks have completed or been cancelled",
            orphan: ["Children keep running in the background", "final-structured"],
            faster: "Any exception is automatically ignored",
          },
          "children",
          "The scope's lifetime is the lifetime of its children.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "versions",
      title: "Which Java version has what",
      simpler: "Some of these tools are finished, some are still trials. A trial needs a special flag and can change in the next release.",
      blocks: [
        text(
          "versions-text",
          "Java 21 (LTS) made virtual threads final through JEP 444. It also introduced scoped values as a preview (JEP 446) and structured concurrency as a preview (JEP 453).\\n\\nJava 25 (LTS) made scoped values final through JEP 506, and shipped structured concurrency as a fifth preview through JEP 505. Preview APIs can change between releases, so code that uses them needs `--enable-preview` at both compile and run time.\\n\\nBecause this track targets Java 21, use virtual threads freely there. Treat scoped values and structured concurrency as preview on Java 21 and check the target JDK's API before copying an example from a newer release.",
        ),
        realCase(
          "versions-case",
          "The example that would not compile",
          "A team copied a Java 25 structured concurrency example into a Java 21 service.",
          "Compilation failed on StructuredTaskScope.open and Joiner, which do not exist in the Java 21 preview.",
          "The API was redesigned between preview rounds, and neither release makes it permanent.",
          "Check the JEP for the target JDK and add --enable-preview to both javac and java.",
        ),
        question(
          "q-versions",
          "versions",
          "Which feature is final in Java 21?",
          {
            virtual: "Virtual threads (JEP 444)",
            scoped: ["Scoped values (JEP 446)", "final-structured"],
            structured: "Structured concurrency (JEP 453)",
          },
          "virtual",
          "The other two were previews in Java 21.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "one virtual thread per blocking request or task",
      "scoped values for request context with many virtual threads",
      "a structured scope for a family of related subtasks",
      "an explicit limit on scarce downstream resources",
    ],
    avoid: [
      "assuming virtual threads remove database pool limits",
      "CPU-bound work that needs more cores, not more threads",
      "blocking inside synchronized on Java 21 virtual threads",
      "using preview APIs without --enable-preview",
    ],
  },

  explain: {
    prompt: "Explain why virtual threads scale for blocking work, what scoped values and structured concurrency add, and which versions are final.",
    modelAnswer:
      "A virtual thread is managed by the JVM and mounts on a carrier platform thread only while it runs. When it blocks it unmounts, so a small number of carriers can serve many waiting requests. That makes one thread per request cheap, but it does not enlarge a database connection pool, so scarce resources still need bounds. Scoped values hold immutable context for a scope and its structured children, avoiding ThreadLocal leaks on reused threads. StructuredTaskScope forks related tasks, cancels them together and waits for all of them before the caller continues. Virtual threads are final in Java 21 through JEP 444. Scoped values were preview in Java 21 (JEP 446) and final in Java 25 (JEP 506). Structured concurrency was preview in Java 21 (JEP 453) and remains preview in Java 25 (JEP 505, fifth preview), with a redesigned open/Joiner API, so it requires --enable-preview.",
  },

  reviewQuestions: [
    reviewQuestion("r-block", "virtual", "What does a blocking virtual thread do?", { unmount: "Unmounts from its carrier", pin: ["Pins the carrier", "no-block"], exit: "Exits the JVM" }, "unmount", "The carrier is then free to run another virtual thread."),
    reviewQuestion("r-scope", "scoped", "Which property prevents a scoped value from leaking across requests?", { immutable: "Its binding is immutable and scope-bound", global: ["It is a global variable", "final-structured"], threadlocal: "It lives on the carrier" }, "immutable", "The binding ends with the where block."),
    reviewQuestion("r-joiner", "structured", "What decides what a StructuredTaskScope.join returns?", { joiner: "Its Joiner policy", clock: "The system clock", gc: "The garbage collector" }, "joiner", "Joiners collect all, stop on failure, or take the first success."),
    reviewQuestion("r-final", "versions", "Which Java 21 feature is still only a preview?", { structured: "Structured concurrency", virtual: ["Virtual threads", "final-structured"], classloading: "Class loading" }, "structured", "JEP 453 and JEP 505 are preview rounds."),
  ],

  summary: [
    "Virtual threads unmount when they block and are final in Java 21",
    "Blocking inside synchronized can pin a carrier on Java 21",
    "Virtual threads scale concurrency, not downstream resource capacity",
    "Scoped values are immutable and final in Java 25 (preview in Java 21)",
    "StructuredTaskScope cancels and joins a family of subtasks",
    "Structured concurrency is preview in Java 21 and Java 25: use --enable-preview",
  ],

  sources: [
    { label: "JEP 444: Virtual Threads", url: "https://openjdk.org/jeps/444" },
    { label: "JEP 446: Scoped Values (Preview)", url: "https://openjdk.org/jeps/446" },
    { label: "JEP 506: Scoped Values", url: "https://openjdk.org/jeps/506" },
    { label: "JEP 453: Structured Concurrency (Preview)", url: "https://openjdk.org/jeps/453" },
    { label: "JEP 505: Structured Concurrency (Fifth Preview)", url: "https://openjdk.org/jeps/505" },
    { label: "Oracle: Virtual Threads", url: "https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html" },
  ],
};
