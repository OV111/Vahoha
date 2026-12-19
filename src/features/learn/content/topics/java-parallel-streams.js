// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-parallel-streams",
  title: "Parallel streams",
  mystery: "Adding parallel() made a pipeline four times slower and produced a different result on some runs. The data and code were unchanged. What did parallel change?",
  minutes: 25,
  lang: "java",
  requires: ["java-streams", "java-lambdas"],

  shortAnswer:
    "A parallel stream splits its source and processes parts on the shared ForkJoinPool, then combines the results. That helps only when each element takes real CPU work and the operations are stateless and associative. Side effects, blocking I/O and small sources usually make it slower or wrong.",

  ideas: [
    { id: "splitting", text: "parallel() lets the stream split the source into chunks, process them on worker threads and combine results" },
    { id: "commonpool", text: "Parallel streams share ForkJoinPool.commonPool, so unrelated work and blocking tasks can starve them" },
    { id: "associative", text: "Reductions must be stateless, associative and have a correct identity; side effects in lambdas cause races" },
    { id: "ordering", text: "Ordered streams keep encounter order for ordered terminals; forEach and findAny may return results in any order" },
    { id: "measure", text: "Parallelism helps large CPU-bound workloads; measure it, since setup, merging and small sources cost time" },
  ],

  misconceptions: [
    {
      id: "always-fast",
      belief: "parallel() always makes a stream faster",
      correction: "Splitting and merging cost time. Small sources, cheap operations and blocking work are often slower in parallel.",
    },
    {
      id: "shared-list",
      belief: "Adding to a shared ArrayList inside forEach is safe if the stream is parallel",
      correction: "It is a data race. Use a collector, or a thread-safe structure when a side effect is unavoidable.",
    },
    {
      id: "own-pool",
      belief: "Every parallel stream creates its own thread pool",
      correction: "They use the common ForkJoinPool by default. A custom pool is possible but runs the stream in a separate task.",
    },
  ],

  sections: [
    {
      id: "splitting",
      title: "How a parallel stream runs",
      simpler:
        "One worker sorts a huge pile of letters by splitting it into stacks. Other workers take a stack each, and their results are merged back at the end.",
      blocks: [
        text(
          "split-text",
          "Calling `parallel()` on a stream returns an equivalent stream marked parallel. At the terminal operation, the source is split into chunks. The framework assigns chunks to worker threads and combines partial results with a combiner function.\n\nSplitting depends on the source. An ArrayList splits cheaply by index; a linked list or an IO-backed stream splits poorly. `Stream.generate` cannot be split at all, so parallelising it does no useful work.\n\nThe result of a correct pipeline is the same as the sequential version. Only the execution strategy changed. `sequential()` can turn a parallel stream back, and the last call to either method wins.",
        ),
        {
          id: "split-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Parallelism is a property of the stream, not of the source collection",
          source: `List<Integer> nums = IntStream.rangeClosed(1, 100).boxed().toList();

int serial = nums.stream().mapToInt(Integer::intValue).sum();
int parallel = nums.parallelStream().mapToInt(Integer::intValue).sum();
System.out.println(serial == parallel);  // prints: true

// stream.parallel().sequential() is sequential again`,
        },
        question(
          "q-split",
          "splitting",
          "What does parallel() change?",
          {
            exec: "How the terminal operation splits and combines work",
            data: ["The elements in the source", "always-fast"],
            result: "The result of every reduction",
          },
          "exec",
          "A correct pipeline returns the same result; only execution changes.",
        ),
      ],
    },
    {
      id: "pool",
      title: "The common pool",
      simpler:
        "All parallel streams in the process borrow workers from the same shared team. If one job keeps the whole team busy, the others wait.",
      blocks: [
        text(
          "pool-text",
          "Parallel streams use `ForkJoinPool.commonPool` unless the current thread is already in a ForkJoinPool. Its default parallelism is roughly the number of available processors minus one.\n\nSharing is convenient but risky. A blocking call inside a parallel stream occupies a worker without doing CPU work, so other streams slow down. Long-running blocking tasks should use an ExecutorService with its own threads instead.\n\nThe pool size can be set with the `java.util.concurrent.ForkJoinPool.common.parallelism` system property before the pool is initialised. To run a parallel stream in a custom pool, submit the whole terminal operation as a task to that pool; calling parallel() while inside a ForkJoinPool task uses the current pool.",
        ),
        question(
          "q-pool",
          "commonpool",
          "Which pool do parallel streams use by default?",
          {
            common: "ForkJoinPool.commonPool",
            fixed: ["A new pool per stream", "own-pool"],
            cached: "An ExecutorService with cached threads",
          },
          "common",
          "Unrelated parallel streams share it.",
        ),
      ],
    },
    {
      id: "correctness",
      title: "Stateless and associative operations",
      simpler:
        "If workers each add to the same notebook at once, the notes are garbled. Each worker needs its own notebook, and the notebooks must combine cleanly.",
      blocks: [
        text(
          "correct-text",
          "A parallel reduction requires an identity value, an accumulator and a combiner. The accumulator must be stateless and associative: `(a op b) op c` must equal `a op (b op c)`. Addition and string concatenation are associative; subtraction and averaging with a naive combiner are not.\n\nA lambda that writes to a shared field or collection introduces a race. `forEach` with a side effect is especially deceptive: the result may be correct in small tests and lose elements under load. Use `collect` with a Collector, or `forEachOrdered` when order matters.\n\n`Collectors` implementations are built for parallel use: `toList` combines partial lists, and `groupingBy` merges maps. A hand-written `reduce` must supply a combiner that does the same job; the three-argument form takes identity, accumulator and combiner.",
        ),
        compare(
          "correct-compare",
          `List<String> out = new ArrayList<>();
names.parallelStream().forEach(n -> out.add(n.trim()));
// race: elements can be lost or corrupted`,
          `List<String> out = names.parallelStream()
    .map(String::trim)
    .toList();
// each worker builds its own partial list`,
          "Collecting makes the partial results independent, so combining them is safe.",
        ),
        realCase(
          "correct-case",
          "The list that lost a few records",
          "A team parallelised an export and added each result to a shared ArrayList inside forEach. Tests with twenty records always passed.",
          "Production exports of a million records were occasionally missing rows, with no error.",
          "ArrayList is not thread-safe. Concurrent add operations overwrote entries and corrupted the internal array.",
          "Replace the side effect with map and collect, or use forEachOrdered with a thread-safe sink if order is required.",
        ),
        question(
          "q-correct",
          "associative",
          "Why is a shared ArrayList in a parallel forEach unsafe?",
          {
            race: "Concurrent adds race and can lose elements",
            ordered: ["forEach preserves no order", "shared-list"],
            immutable: "ArrayList rejects parallel streams",
          },
          "race",
          "Use a collector so each worker builds its own partial result.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "ordering",
      title: "Order and short-circuiting",
      simpler:
        "A parallel race does not care who finishes first. If you care which answer comes back, ask for the ordered one.",
      blocks: [
        text(
          "order-text",
          "An ordered source such as a List has an encounter order. Terminals such as `forEachOrdered`, `findFirst` and `toList` respect it even in parallel, though the work may finish out of order.\n\n`forEach` does not promise order, and `findAny` deliberately accepts any result. Those operations can be faster because they do not have to coordinate a global order.\n\nShort-circuiting terminals behave differently too. `anyMatch` can stop as soon as one worker finds a match. `findFirst` must gather results in encounter order, so it may wait for earlier chunks even if a later one finished first. A source with no defined order, such as a HashSet stream, removes the obligation to preserve order and can help performance.",
        ),
        question(
          "q-order",
          "ordering",
          "Which terminal keeps encounter order on a parallel stream over a List?",
          {
            ordered: "forEachOrdered",
            any: ["forEach", "shared-list"],
            findany: "findAny",
          },
          "ordered",
          "forEachOrdered preserves order; forEach and findAny do not.",
        ),
      ],
    },
    {
      id: "measure",
      title: "When parallelism pays",
      simpler:
        "A second worker helps if the job is big and split fairly. It costs time to hand out the work and stitch the answers back together.",
      blocks: [
        text(
          "measure-text",
          "Parallelism helps when the source is large, each element takes meaningful CPU time, and the operations are independent. It rarely helps for small lists, cheap operations, or work dominated by I/O.\n\nBlocking I/O is a special problem on the common pool. Fetching URLs inside a parallel stream keeps workers idle while waiting. Use async APIs or a dedicated executor with an appropriate thread count instead.\n\nMeasure with a realistic workload and a warm JVM. Microbenchmarks need JMH, because a parallel stream's setup cost dominates short runs. Compare against the sequential version on the same machine and data, and check correctness under load before keeping the change.",
        ),
        realCase(
          "measure-case",
          "The parallel stream that slowed the API",
          "A team parallelised a request pipeline that called a remote service for each element. Latency increased and other endpoints became slow.",
          "The common pool filled with threads waiting on network calls, so unrelated parallel work stalled.",
          "Blocking I/O on the shared ForkJoinPool is a poor fit. The pool is sized for CPU-bound tasks.",
          "Move the calls to a dedicated executor or an async client, and keep CPU-bound transformations on the stream.",
        ),
        question(
          "q-measure",
          "measure",
          "Which workload is the best candidate for a parallel stream?",
          {
            cpu: "Large CPU-bound work with independent elements",
            io: ["Many blocking network calls", "always-fast"],
            small: "A list of ten integers",
          },
          "cpu",
          "Parallelism needs enough CPU work to repay splitting and merging.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "large CPU-bound streams with stateless operations",
      "collectors that combine partial results safely",
      "forEachOrdered or findFirst when encounter order matters",
    ],
    avoid: [
      "blocking I/O on the common pool",
      "side effects on shared mutable state inside a lambda",
      "small sources or cheap per-element operations",
    ],
  },

  explain: {
    prompt: "Explain how a parallel stream executes, why shared mutable state is unsafe, and when parallelism actually helps.",
    modelAnswer:
      "A parallel stream splits its source into chunks, processes them on the shared ForkJoinPool.commonPool and combines partial results. The source must split well, so an ArrayList works better than a linked list. A reduction needs an identity, a stateless associative accumulator and a combiner. Writing to a shared collection inside forEach is a race; use collect so each worker builds its own partial result. Ordered terminals such as findFirst and forEachOrdered preserve encounter order, while forEach and findAny do not. Parallelism helps large CPU-bound pipelines with independent elements. It hurts small sources, cheap operations and blocking I/O, because blocking occupies the shared pool and starving unrelated work. Measure against a warm sequential baseline.",
  },

  reviewQuestions: [
    reviewQuestion("r-pool", "commonpool", "Which pool runs parallel streams by default?", { common: "ForkJoinPool.commonPool", cached: ["Cached thread pool", "own-pool"], virtual: "Virtual threads" }, "common", "Unrelated parallel streams share it."),
    reviewQuestion("r-side", "associative", "Which pattern is safe in a parallel stream?", { collect: "map then collect", add: ["forEach adding to a shared list", "shared-list"], field: "Incrementing a field in map" }, "collect", "Collectors build independent partial results."),
    reviewQuestion("r-order", "ordering", "Which terminal preserves encounter order?", { ordered: "forEachOrdered", each: ["forEach", "shared-list"], any: "findAny" }, "ordered", "forEachOrdered coordinates results in source order."),
    reviewQuestion("r-when", "measure", "Which workload benefits most from parallel streams?", { cpu: "Large CPU-bound work", io: ["Blocking network calls", "always-fast"], tiny: "Ten elements" }, "cpu", "Splitting and merging cost time."),
  ],

  summary: [
    "parallel() splits work across the shared ForkJoinPool",
    "Reductions must be stateless and associative with a proper combiner",
    "Shared mutable state in forEach causes races",
    "forEachOrdered and findFirst preserve encounter order",
    "Blocking I/O starves the common pool",
    "Measure parallel against a warm sequential baseline",
  ],

  sources: [
    { label: "Oracle: Parallelism and Streams", url: "https://docs.oracle.com/javase/tutorial/collections/streams/parallelism.html" },
    { label: "Oracle: ForkJoinPool", url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ForkJoinPool.html" },
    { label: "dev.java: Parallel streams", url: "https://dev.java/learn/streams/parallelism/" },
    { label: "OpenJDK: JEP 126 Lambda Expressions and Virtual Extension Methods", url: "https://openjdk.org/jeps/126" },
  ],
};
