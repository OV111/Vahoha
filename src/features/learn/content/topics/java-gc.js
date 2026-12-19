// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-gc",
  title: "Garbage collectors: G1 and ZGC",
  mystery: "Two services allocate at the same rate. One has 200 ms pauses every few seconds; the other has sub-millisecond pauses but uses more CPU. Both are 'correct'. What choice produced the difference?",
  minutes: 30,
  lang: "java",
  requires: ["java-memory", "java-jvm-basics"],

  shortAnswer:
    "The JVM reclaims objects that are not reachable from GC roots such as thread stacks and static fields. Collectors mark live objects, then sweep or compact. G1, the default since Java 9, divides the heap into regions and targets a pause goal with mostly concurrent marking and evacuation. Generational ZGC, final in Java 21, moves objects concurrently for very short pauses at the cost of extra CPU and memory overhead. Read GC logs before changing flags.",

  ideas: [
    { id: "roots", text: "An object is live when reachable from GC roots such as stack references, static fields and JNI handles; unreachable objects are reclaimed" },
    { id: "algorithms", text: "Marking finds live objects; sweeping reclaims dead space and compaction moves survivors to remove fragmentation" },
    { id: "g1", text: "G1 divides the heap into regions, marks concurrently and evacuates selected regions to meet a pause goal set by MaxGCPauseMillis" },
    { id: "zgc", text: "Generational ZGC, final in Java 21 (JEP 439), relocates objects concurrently and keeps pauses short at extra CPU and memory cost" },
    { id: "logs", text: "Unified logging with -Xlog:gc* shows pause times, heap occupancy, allocation and promotion so tuning starts from evidence" },
    { id: "tuning", text: "Fix allocation and retention first; choose collector and heap size from latency and throughput goals, then adjust sparingly" },
  ],

  misconceptions: [
    {
      id: "full-gc",
      belief: "Calling System.gc() reliably performs a full collection at a convenient moment",
      correction: "It is only a suggestion and may be ignored or cause a full stop-the-world cycle. It is not a memory-management strategy.",
    },
    {
      id: "zgc-free",
      belief: "ZGC removes pauses without any cost",
      correction: "Concurrent work uses CPU and needs headroom in the heap. If allocation outruns reclamation, allocation stalls still occur.",
    },
    {
      id: "xmx-fix",
      belief: "Raising -Xmx fixes any long GC pause",
      correction: "A larger heap can make evacuation slower and hide a leak. Read logs to see whether the problem is allocation rate, live set or promotion.",
    },
  ],

  sections: [
    {
      id: "roots",
      title: "Reachability",
      simpler: "The collector starts from everything the running program can still touch. Anything it cannot reach through a chain of references is rubbish.",
      blocks: [
        text(
          "roots-text",
          "GC roots include local variables and operand stacks of live threads, static fields, JNI handles and monitor references. The collector traverses references from those roots; every object it reaches is live. Cycles of unreachable objects are still collected because reachability, not reference counting, decides.\\n\\nA reference that remains reachable for longer than intended is a **memory leak** in Java. Static caches, thread-local values and listeners are common causes. The collector cannot reclaim an object simply because the application no longer needs it.\\n\\nReference types give limited control: SoftReference, WeakReference and PhantomReference can be cleared under memory pressure or when their referent becomes unreachable. They are tools for caches, not a substitute for fixing retention.",
        ),
        question(
          "q-roots",
          "roots",
          "Which of these is a GC root?",
          {
            stack: "A reference in a live thread's stack frame",
            heap: ["An object referenced by another object", "full-gc"],
            unreachable: "An unreachable object",
          },
          "stack",
          "Traversal starts from roots; other objects are found through references.",
        ),
      ],
    },
    {
      id: "algorithms",
      title: "Mark, sweep and compact",
      simpler: "First paint every object still in use. Then clear the unpainted space and, if it is scattered, slide the survivors together.",
      blocks: [
        text(
          "algorithms-text",
          "Marking walks the object graph and records live objects. Sweeping reclaims the space occupied by dead ones. Compaction moves survivors together so allocation can resume from a contiguous free area and fragmentation disappears.\\n\\nMoving objects while application threads run is hard: the collector must update every reference to a moved object. Collectors differ in how much of this work happens while the application is paused. Stop-the-world phases are simpler but create pauses; concurrent phases reduce pauses but need more complex barriers and more CPU.\\n\\nGenerational collection exploits the observation that most objects die young. Collecting a small young generation frequently is cheaper than scanning the whole heap often; survivors are promoted when they live long enough.",
        ),
        question(
          "q-algorithms",
          "algorithms",
          "What does compaction do?",
          {
            slide: "Moves survivors together to remove fragmentation",
            delete: ["Deletes unreachable classes", "full-gc"],
            grow: "Grows the heap automatically",
          },
          "slide",
          "References must be updated when objects move.",
        ),
      ],
    },
    {
      id: "g1",
      title: "G1",
      simpler: "G1 cuts the heap into many small regions and cleans the regions with the most rubbish first, aiming to stay under a pause budget.",
      blocks: [
        text(
          "g1-text",
          "G1 became the default collector in Java 9. It divides the heap into equal-sized regions and tracks how much of each region is live. Young-only collections evacuate young regions. When occupancy crosses a threshold, G1 starts concurrent marking and later performs mixed collections that also reclaim selected old regions.\\n\\n`-XX:MaxGCPauseMillis=200` expresses a pause target, not a guarantee. G1 adapts young generation size and the number of regions collected to approach it. Making the target unrealistically small can reduce throughput.\\n\\nVery large objects that do not fit in a region are allocated as humongous regions and can cause problems. G1 is a good default for server applications that need reasonable pauses without careful tuning.",
        ),
        {
          id: "g1-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "A starting point, not a universal recipe",
          source: `java -XX:+UseG1GC \\\n     -XX:MaxGCPauseMillis=200 \\\n     -Xlog:gc*,safepoint:file=gc.log:time,uptime,level,tags \\\n     -jar app.jar`,
        },
        question(
          "q-g1",
          "g1",
          "What does MaxGCPauseMillis express?",
          {
            target: "A pause time goal G1 adapts toward",
            limit: ["A hard limit the JVM never exceeds", "xmx-fix"],
            heap: "The maximum heap size",
          },
          "target",
          "It is a goal, and meeting it can cost throughput.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "zgc",
      title: "ZGC",
      simpler: "ZGC does most of the moving while the application keeps running, so pauses stay tiny even with a large heap.",
      blocks: [
        text(
          "zgc-text",
          "ZGC uses coloured pointers and load barriers to relocate objects concurrently with application threads. Pauses are typically in the sub-millisecond range even on large heaps. Generational ZGC, final in Java 21 (JEP 439), keeps separate young and old generations so it can collect short-lived objects cheaply.\\n\\nThe cost is extra CPU for concurrent threads, memory for barriers and metadata, and the need for headroom so allocation does not outpace reclamation. Enable it with `-XX:+UseZGC -XX:+ZGenerational` on Java 21; newer JDKs make generational mode the default.\\n\\nChoose ZGC when tail latency matters more than raw throughput and the machine has spare CPU and memory. Measure with the actual allocation rate; sub-millisecond pauses do not help if allocation stalls dominate.",
        ),
        compare(
          "zgc-compare",
          `-XX:+UseG1GC -XX:MaxGCPauseMillis=200`,
          `-XX:+UseZGC -XX:+ZGenerational`,
          "G1 targets moderate pauses with good throughput; ZGC trades more CPU for much shorter pauses.",
        ),
        question(
          "q-zgc",
          "zgc",
          "Which JDK finalised generational ZGC?",
          {
            twentyone: "Java 21",
            seventeen: ["Java 17", "zgc-free"],
            eleven: "Java 11",
          },
          "twentyone",
          "JEP 439 made it a product feature in Java 21.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "logs",
      title: "GC logs",
      simpler: "A GC log is a timeline of pause times, heap use and reclaimed space. It tells you whether the collector or the application created the problem.",
      blocks: [
        text(
          "logs-text",
          "Unified logging uses `-Xlog:gc*:file=gc.log:time,uptime,level,tags`. Each line shows a phase, its duration and heap occupancy before and after. Tools such as GCViewer or GCeasy plot pauses and reclaimed memory over time.\\n\\nLook for trends: a rising post-collection occupancy suggests retention; frequent young collections with little reclaimed suggests short-lived allocation churn; long mixed or remark phases point at old-generation work. Correlate spikes with deployment or traffic changes.\\n\\nJFR's GC events provide the same story alongside allocation and CPU samples in one recording. Logs are cheap enough to keep in production with a reasonable rotation policy.",
        ),
        realCase(
          "logs-case",
          "The pauses that started after a release",
          "A service began showing 300 ms pauses after a dependency upgrade.",
          "The team raised the heap size, but pauses grew longer.",
          "Logs showed a new cache holding every response object, so live set grew with traffic.",
          "Bound the cache and remove the retention; heap tuning was addressing a symptom.",
        ),
        question(
          "q-logs",
          "logs",
          "What does a rising occupancy after every full collection suggest?",
          {
            retention: "Live objects are being retained",
            tuning: ["The pause target is too low", "xmx-fix"],
            young: "Young objects are dying quickly",
          },
          "retention",
          "The collector cannot reclaim objects that are still reachable.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "tuning",
      title: "Tuning in order",
      simpler: "First stop making unnecessary rubbish. Then pick a collector for the latency you need. Only then adjust flags, one at a time.",
      blocks: [
        text(
          "tuning-text",
          "Start with allocation: avoid building short-lived objects in hot loops, use primitive collections where they fit, and bound caches. A lower allocation rate reduces GC work more reliably than any flag.\\n\\nNext choose a collector. Serial GC suits tiny heaps; Parallel GC favours throughput; G1 is the balanced default; ZGC suits latency-sensitive services with spare resources.\\n\\nThen set a heap size that fits the live set with headroom, and adjust at most one flag at a time while measuring. A change that improves average latency may worsen tail latency. Record the baseline and the reason for each setting so the next engineer can undo it safely.",
        ),
        question(
          "q-tuning",
          "tuning",
          "Which tuning step usually helps most first?",
          {
            allocation: "Reducing unnecessary allocation and retention",
            flags: ["Adding more GC flags", "xmx-fix"],
            heap: "Doubling the maximum heap",
          },
          "allocation",
          "Less rubbish means less collection work for any collector.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "G1 as the balanced default for server heaps",
      "ZGC when tail latency matters and CPU headroom exists",
      "GC logs or JFR before any tuning",
      "a bounded cache and lower allocation rate before more flags",
    ],
    avoid: [
      "calling System.gc() as a routine strategy",
      "raising -Xmx to hide retention",
      "expecting a hard pause guarantee from MaxGCPauseMillis",
      "changing several flags at once without a baseline",
    ],
  },

  explain: {
    prompt: "Explain reachability, mark-compact collection, how G1 and ZGC differ, and how GC logs guide tuning.",
    modelAnswer:
      "The collector finds live objects by traversing references from roots such as thread stacks and static fields; unreachable objects are reclaimed even if they form cycles. Marking records live objects, sweeping reclaims dead space, and compaction moves survivors to remove fragmentation. G1, the default since Java 9, divides the heap into regions and evacuates the most profitable ones toward a MaxGCPauseMillis goal, using concurrent marking for old regions. Generational ZGC, final in Java 21, relocates objects concurrently with load barriers for very short pauses, at the cost of extra CPU and memory headroom. Unified logging with -Xlog:gc* shows pauses, occupancy and reclaimed space. A rising post-collection occupancy means retention, so fix caches and allocation before changing heap size or flags.",
  },

  reviewQuestions: [
    reviewQuestion("r-root", "roots", "Which object is definitely garbage?", { unreachable: "One unreachable from all roots", cached: ["One in a static cache", "full-gc"], current: "A local variable in a running method" }, "unreachable", "Reachability from roots decides liveness."),
    reviewQuestion("r-default", "g1", "Which collector is the default from Java 9?", { g1: "G1", zgc: ["ZGC", "zgc-free"], serial: "Serial GC" }, "g1", "G1 balanced throughput and pauses."),
    reviewQuestion("r-zgc", "zgc", "What is the main cost of ZGC's short pauses?", { cpu: "Extra concurrent CPU and memory headroom", stop: ["Longer stop-the-world phases", "zgc-free"], heap: "No heap requirement" }, "cpu", "Concurrent relocation still needs resources."),
    reviewQuestion("r-log", "logs", "Which flag enables unified GC logging?", { xlog: "-Xlog:gc*", gc: ["-Xmx", "xmx-fix"], verbose: "-verbose:class" }, "xlog", "The output can be analysed as a timeline."),
  ],

  summary: [
    "Reachability from GC roots decides which objects are live",
    "Mark, sweep and compact are the basic collection steps",
    "G1 is the default and targets a pause goal with regions",
    "Generational ZGC is final in Java 21 and relocates concurrently",
    "GC logs reveal pauses, occupancy and retention",
    "Reduce allocation and fix retention before tuning flags",
  ],

  sources: [
    { label: "Oracle: G1 Garbage Collector", url: "https://docs.oracle.com/en/java/javase/21/gctuning/g1-garbage-collector.html" },
    { label: "Oracle: ZGC", url: "https://docs.oracle.com/en/java/javase/21/gctuning/z-garbage-collector.html" },
    { label: "Oracle: Enable Logging with the JVM Unified Logging Framework", url: "https://docs.oracle.com/en/java/javase/21/gctuning/jvm-unified-logging-framework.html" },
    { label: "JEP 439: Generational ZGC", url: "https://openjdk.org/jeps/439" },
  ],
};
