// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-executors-futures",
  title: "Executors, thread pools and CompletableFuture",
  mystery: "A service creates a new Thread for every request. Under load it slows to a crawl and eventually throws OutOfMemoryError. Reusing threads fixes the crash but introduces a different failure. What has to be managed now?",
  minutes: 35,
  lang: "java",
  requires: ["java-threads-sync", "java-lambdas"],

  shortAnswer:
    "An ExecutorService decouples submitting a task from creating a thread. Pick a pool for the workload, shut it down explicitly, and use Future or CompletableFuture to collect results. A Future.get blocks, while CompletableFuture chains stages and combines them with allOf or anyOf. Worker threads are finite, so do not block them waiting for other tasks on the same pool.",

  ideas: [
    { id: "executor", text: "ExecutorService reuses a bounded set of worker threads and queues tasks submitted with execute or submit" },
    { id: "lifecycle", text: "An executor must be shut down with shutdown or shutdownNow and awaited with awaitTermination" },
    { id: "future", text: "submit returns a Future; get blocks for the result, can time out, and rethrows the task's exception" },
    { id: "completion", text: "CompletableFuture chains non-blocking stages with thenApply, thenCompose, thenAccept and handles errors with exceptionally" },
    { id: "combine", text: "allOf waits for every future and anyOf for the first; thenCombine merges two independent results" },
    { id: "starvation", text: "Blocking a worker while waiting for another task on the same fixed pool can deadlock the pool" },
  ],

  misconceptions: [
    {
      id: "pool-faster",
      belief: "A larger thread pool is always faster",
      correction: "Threads cost memory and context switches. Beyond the useful concurrency of the workload, more threads mostly add contention.",
    },
    {
      id: "auto-stop",
      belief: "An ExecutorService stops its threads when the submitted tasks finish",
      correction: "It keeps workers alive waiting for more work. Calling shutdown or using a try-with-resources on Java 19+ is required.",
    },
    {
      id: "silent-exception",
      belief: "An exception thrown inside a submitted task is printed to the console immediately",
      correction: "execute sends it to the uncaught exception handler; submit captures it in the Future and rethrows it wrapped in ExecutionException at get.",
    },
  ],

  sections: [
    {
      id: "executor",
      title: "Why reuse threads",
      simpler: "Creating a worker for every job is like hiring a new employee for each email. A pool keeps a small team and hands them the next job when they finish.",
      blocks: [
        text(
          "executor-text",
          "Creating a thread has a cost: memory for its stack, registration with the OS and scheduling overhead. An `ExecutorService` keeps a set of worker threads and a queue of tasks, so threads are reused.\\n\\n`newFixedThreadPool(n)` keeps n workers and an unbounded queue. `newCachedThreadPool` grows when tasks arrive and removes idle threads after a timeout; it is risky when tasks are long-lived. `newScheduledThreadPool` handles delayed and periodic work. `newWorkStealingPool` uses the ForkJoinPool and balances recursively split tasks.\\n\\n`execute(Runnable)` submits work with no result. `submit(Callable<T>)` returns a `Future<T>`. For blocking or I/O-bound work, a bounded queue and an explicit rejection policy matter more than a large pool.",
        ),
        {
          id: "executor-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Submitting work to a fixed pool",
          source: `import java.util.concurrent.*;\n\nExecutorService pool = Executors.newFixedThreadPool(4);\nfor (int i = 0; i < 100; i++) {\n    int id = i;\n    pool.submit(() -> process(id));\n}\npool.shutdown();\n// pool.execute(() -> ...);  // no result, no Future`,
        },
        question(
          "q-executor",
          "executor",
          "What does an ExecutorService reuse?",
          {
            threads: "Worker threads and a task queue",
            objects: ["Task objects from the GC", "pool-faster"],
            connections: "Database connections",
          },
          "threads",
          "Threads are expensive to create, so the pool keeps them alive between tasks.",
        ),
      ],
    },
    {
      id: "lifecycle",
      title: "Shutting a pool down",
      simpler: "A pool does not go home when the queue is empty. Someone has to tell it to stop taking new work and wait for the current jobs to finish.",
      blocks: [
        text(
          "lifecycle-text",
          "`shutdown()` stops accepting new tasks but lets queued tasks finish. `shutdownNow()` interrupts workers and returns the tasks that never started. Neither waits: call `awaitTermination(timeout, unit)` to give them time, and check its boolean result.\\n\\nBecause ExecutorService extends AutoCloseable since Java 19, a short-lived pool can be created in try-with-resources. At the end of the block it shuts down and waits; an interruption restores the interrupt flag.\\n\\nIn an application server, the container often owns the pool. Creating one per request leaks threads on every call, which is why a shared executor or virtual threads are preferred.",
        ),
        compare(
          "lifecycle-compare",
          `ExecutorService pool = Executors.newFixedThreadPool(4);\nsubmitAll(pool);\n// process exits only if non-daemon workers are stopped`,
          `try (ExecutorService pool = Executors.newFixedThreadPool(4)) {\n    submitAll(pool);\n}  // shutdown + awaitTermination on Java 19+`,
          "A pool must be closed explicitly or the JVM may never exit.",
        ),
        question(
          "q-lifecycle",
          "lifecycle",
          "What does shutdown() do?",
          {
            queued: "Stops new tasks but finishes queued ones",
            now: ["Interrupts all running tasks", "auto-stop"],
            exit: "Immediately exits the JVM",
          },
          "queued",
          "Use shutdownNow to interrupt, and awaitTermination to wait.",
        ),
      ],
    },
    {
      id: "future",
      title: "Future and its exceptions",
      simpler: "A Future is a receipt for a job you handed to the pool. You can ask for the result later, wait a bounded time, or cancel if you no longer need it.",
      blocks: [
        text(
          "future-text",
          "`Future<T>.get()` blocks until the task completes. `get(timeout, unit)` throws TimeoutException if it takes too long, and `cancel(true)` requests interruption. `isDone` and `isCancelled` let you poll without blocking.\\n\\nAn exception inside a `submit` task is stored in the Future. Calling get rethrows it inside an `ExecutionException`, with the original throwable as its cause. Unwrap the cause to decide what to do. With `execute`, the exception instead reaches the thread's uncaught exception handler.\\n\\nCalling get immediately after submit throws away the benefit of concurrency: the main thread waits for one task while the others run. Submit all independent tasks first, then collect their futures.",
        ),
        realCase(
          "future-case",
          "The parallel job that ran serially",
          "A report submitted six tasks to a pool and called get after each submit.",
          "The report took as long as the sum of all six tasks, not the longest one.",
          "Each get blocked before the next task was submitted, so at most one worker was busy.",
          "Submit all six, keep the futures in a list, then call get on each one.",
        ),
        question(
          "q-future",
          "future",
          "Where does an exception from a submit task appear?",
          {
            wrapped: "Wrapped in ExecutionException from get",
            console: ["Printed immediately by the JVM", "silent-exception"],
            ignored: "It is always discarded",
          },
          "wrapped",
          "Inspect getCause() to see the original failure.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "completion",
      title: "CompletableFuture pipelines",
      simpler: "Instead of standing and waiting for a receipt, leave a note: when this result arrives, do the next step. Several notes can be chained without a thread sitting idle.",
      blocks: [
        text(
          "completion-text",
          "A `CompletableFuture<T>` is both a Future and a CompletionStage. `thenApply` transforms a result, `thenAccept` consumes it, and `thenCompose` chains another asynchronous stage, avoiding a nested `CompletableFuture<CompletableFuture<T>>`.\\n\\nThe `Async` variants (`thenApplyAsync`, `thenAcceptAsync`) schedule the continuation on an executor instead of running it in the thread that completed the stage. Pass an executor to keep work off a shared pool. `exceptionally` supplies a fallback, `handle` sees both result and error, and `whenComplete` observes without changing the result.\\n\\nA pipeline is only as non-blocking as its stages. A `supplyAsync` stage that performs blocking I/O still occupies a worker from its executor. On Java 21+, virtual threads are a good fit for that executor.",
        ),
        {
          id: "completion-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A stage pipeline with a fallback",
          source: `import java.util.concurrent.CompletableFuture;\n\nCompletableFuture<String> price =\n    CompletableFuture.supplyAsync(() -> fetchPrice(sku))\n        .thenApply(p -> format(p))\n        .exceptionally(ex -> "unavailable");\n\nprice.thenAccept(System.out::println);  // asynchronous callback`,
        },
        question(
          "q-completion",
          "completion",
          "Which method chains a stage that itself returns a CompletableFuture?",
          {
            compose: "thenCompose",
            apply: ["thenApply", "silent-exception"],
            accept: "thenAccept",
          },
          "compose",
          "thenCompose flattens the nested future.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "combine",
      title: "Combining several futures",
      simpler: "If you need every answer, wait for all of them. If the first answer is enough, take the first one and ignore the rest.",
      blocks: [
        text(
          "combine-text",
          "`allOf(f1, f2, ...)` completes when every input completes. Its own result is `Void`, so call `join()` on each original future afterwards to read values. If one fails, allOf completes exceptionally.\\n\\n`anyOf(...)` completes when the first input completes, normally or exceptionally. It is useful for a fast replica or a fallback service. `thenCombine(other, (a, b) -> ...)` merges exactly two results.\\n\\n`join()` is the unchecked sibling of `get()`: it does not throw a checked exception but still blocks until done. Use it at the very edge of an asynchronous pipeline, not inside stages that hold a worker.",
        ),
        compare(
          "combine-compare",
          `CompletableFuture.allOf(a, b).join();\nreturn combine(a.join(), b.join());`,
          `CompletableFuture.anyOf(fast, slow).thenAccept(this::useFirst);`,
          "allOf is for every result; anyOf is for the first result.",
        ),
        question(
          "q-combine",
          "combine",
          "What is allOf's own result type?",
          {
            voidtype: "Void; read each original future separately",
            list: ["A List of all values", "silent-exception"],
            first: "The first value",
          },
          "voidtype",
          "allOf only signals that all inputs are done.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "starvation",
      title: "Pool starvation and exception hygiene",
      simpler: "If all the cooks are waiting for another cook to finish the same order, nobody cooks. A fixed pool can deadlock on itself.",
      blocks: [
        text(
          "starvation-text",
          "A fixed pool has N workers. If each of those N tasks submits a subtask to the same pool and blocks on its Future, no worker is left to run the subtasks. The pool starves; it is a deadlock even though no lock is involved.\\n\\nThe fix is to not block a worker on work from the same pool. Flatten the pipeline with `thenCompose`, use a separate pool for the dependent work, or switch the blocking tasks to virtual threads.\\n\\nAlso avoid swallowing CompletionStage exceptions. An empty `exceptionally` that returns null turns a failure into a confusing NullPointerException later. Log with the cause, or propagate the failure to the caller.",
        ),
        realCase(
          "starvation-case",
          "The executor that stopped answering",
          "A batch job used a fixed pool of eight threads. Each task submitted a subtask to the same pool and called get on it.",
          "All eight workers blocked, the queue grew, and the job never finished.",
          "No worker remained to execute the queued subtasks, so nobody could unblock the others.",
          "Replace get with thenCompose, or give dependent tasks a separate executor.",
        ),
        question(
          "q-starvation",
          "starvation",
          "Why can a fixed pool deadlock when a task waits on another task from the same pool?",
          {
            workers: "Every worker may be blocked, leaving none to run the subtask",
            locks: ["The Future holds a monitor", "auto-stop"],
            gc: "The GC pauses all threads",
          },
          "workers",
          "Never block a bounded pool on its own queued work.",
          { difficulty: 3 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "a bounded worker pool for background work",
      "submitting independent tasks before collecting any results",
      "CompletableFuture chains for asynchronous composition",
      "allOf or anyOf to combine several futures",
    ],
    avoid: [
      "creating a new executor per request",
      "forgetting shutdown or awaitTermination",
      "blocking a fixed pool on tasks submitted to that same pool",
    ],
  },

  explain: {
    prompt: "Explain why thread pools exist, how Future differs from CompletableFuture, and when a pool can deadlock on itself.",
    modelAnswer:
      "Threads are expensive to create, so an ExecutorService reuses a bounded set of workers with a task queue. execute submits a Runnable with no result; submit returns a Future whose get blocks and rethrows task failures wrapped in ExecutionException. A CompletableFuture is also a CompletionStage, so thenApply, thenCompose and thenAccept build a pipeline of continuations, and exceptionally or handle deals with failures. allOf waits for every stage and anyOf takes the first. submit all tasks before calling get, or the work runs serially. A fixed pool can deadlock if every worker blocks waiting for a subtask on that same pool, because no worker is left to run it. Use thenCompose, a separate executor, or virtual threads for blocking work, and always shut the pool down.",
  },

  reviewQuestions: [
    reviewQuestion("r-pool", "executor", "Which method submits a task and returns a Future?", { submit: "submit", execute: ["execute", "pool-faster"], start: "start" }, "submit", "execute returns void."),
    reviewQuestion("r-shutdown", "lifecycle", "What does shutdown() allow?", { queued: "Queued tasks to finish", newtasks: ["New tasks to be accepted", "auto-stop"], nothing: "Nothing; it exits at once" }, "queued", "shutdown is a graceful stop."),
    reviewQuestion("r-compose", "completion", "Which method avoids nesting CompletableFutures?", { compose: "thenCompose", apply: ["thenApply", "silent-exception"], handle: "handle" }, "compose", "thenCompose flattens the result."),
    reviewQuestion("r-starve", "starvation", "Which fix avoids self-starvation in a fixed pool?", { compose: "Use thenCompose or a separate executor", block: ["Block on get in each worker", "auto-stop"], bigger: ["Make the pool bigger", "pool-faster"] }, "compose", "Blocking removes workers from the available set."),
  ],

  summary: [
    "ExecutorService reuses workers instead of creating threads per task",
    "Always shut a pool down and await termination",
    "submit returns a Future whose get blocks and wraps task exceptions",
    "Submit all independent tasks before collecting results",
    "CompletableFuture chains stages and combines them with allOf or anyOf",
    "Never block a fixed pool on work queued to that same pool",
  ],

  sources: [
    { label: "Oracle: Executors", url: "https://docs.oracle.com/javase/tutorial/essential/concurrency/executors.html" },
    { label: "Oracle: ExecutorService", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ExecutorService.html" },
    { label: "Oracle: CompletableFuture", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html" },
    { label: "Oracle: Future", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html" },
  ],
};
