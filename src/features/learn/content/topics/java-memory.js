// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-memory",
  title: "Heap, stack, metaspace and object layout",
  mystery: "A service has 1 GB of free heap and still throws OutOfMemoryError. A thread dump shows thousands of threads. Where did the memory go?",
  minutes: 30,
  lang: "java",
  requires: ["java-jvm-basics", "how-computers-work"],

  shortAnswer:
    "The JVM uses several memory areas. The heap holds objects; each thread has its own stack of frames holding local variables and partial results. Metaspace holds class metadata in native memory. An object has a header, fields and alignment padding. Class loading goes through loading, linking and initialization with a delegating loader hierarchy. OutOfMemoryError names the region that ran out, so read the message before tuning anything.",

  ideas: [
    { id: "heap", text: "The heap holds objects and arrays, is shared by all threads and is the region the garbage collector reclaims" },
    { id: "stack", text: "Each thread has a stack of frames with local variables and references; deep recursion causes StackOverflowError" },
    { id: "metaspace", text: "Metaspace stores class metadata in native memory, growing beyond a configurable limit rather than living in the heap" },
    { id: "layout", text: "An object has a header with mark word and class pointer, then fields and alignment padding; compressed references reduce pointer size" },
    { id: "classloading", text: "Loading, linking (verify, prepare, resolve) and initialization turn a class file into a usable class through a delegating loader" },
    { id: "oom", text: "OutOfMemoryError names the exhausted region: heap, metaspace, native thread stacks or direct buffers need different fixes" },
  ],

  misconceptions: [
    {
      id: "stack-objects",
      belief: "All local variables are stored on the stack, including objects",
      correction: "Locals hold primitives or references on the stack; the objects themselves live on the heap.",
    },
    {
      id: "permgen",
      belief: "Class metadata lives in the heap in a PermGen area",
      correction: "PermGen was removed in Java 8. Metaspace stores class metadata in native memory.",
    },
    {
      id: "heap-only",
      belief: "OutOfMemoryError always means the heap is too small",
      correction: "The message identifies the region. Metaspace, thread stacks, direct buffers and array sizes can each be the cause.",
    },
  ],

  sections: [
    {
      id: "heap",
      title: "The heap",
      simpler: "The heap is the shared shelf where objects live. The garbage collector clears away objects nobody can reach any more.",
      blocks: [
        text(
          "heap-text",
          "Every object and array is allocated on the heap. It is shared between threads and managed by the garbage collector, so allocation is cheap and reclamation is automatic. Heap size starts small and grows toward -Xmx as needed.\\n\\nThe heap is divided into generations because most objects die young. The young generation holds new objects; survivors are promoted to the old generation. Different collectors organise this space differently, but the observation behind it is the same.\\n\\nA large heap is not always better: bigger heaps can mean longer pauses and more memory pressure on the container. Size it from measured allocation rate and live-set size, not from the machine's total RAM.",
        ),
        question(
          "q-heap",
          "heap",
          "What lives on the heap?",
          {
            objects: "Objects and arrays",
            locals: ["Local primitive variables", "stack-objects"],
            metadata: "Class metadata",
          },
          "objects",
          "Stack frames hold primitives and references to heap objects.",
        ),
      ],
    },
    {
      id: "stack",
      title: "Thread stacks",
      simpler: "Each worker has its own notepad of current method calls. Make the calls too deep and the notepad runs out of pages.",
      blocks: [
        text(
          "stack-text",
          "When a thread calls a method, the JVM pushes a frame holding local variables, parameters and the operand stack. Frames disappear when methods return. Stack size is set with `-Xss`; each thread reserves its own stack.\\n\\nUnbounded recursion exhausts the stack and throws StackOverflowError. A thread that waits in a long chain of calls still holds every frame. Thousands of threads each with a large stack can consume substantial native memory.\\n\\nStack traces are a view of these frames. Reading the top frames tells you where the thread is; the deeper frames show the path that led there.",
        ),
        realCase(
          "stack-case",
          "The service that could not create another thread",
          "A service raised -Xss to 2 MB and created a new platform thread per request.",
          "It threw OutOfMemoryError: unable to create new native thread at a few thousand requests.",
          "Each thread reserved 2 MB of native memory for its stack.",
          "Use a bounded pool, cut stack size to a sane default, or switch blocking work to virtual threads.",
        ),
        question(
          "q-stack",
          "stack",
          "Which error signals an exhausted thread stack?",
          {
            overflow: "StackOverflowError",
            heap: ["OutOfMemoryError: Java heap space", "heap-only"],
            meta: "OutOfMemoryError: Metaspace",
          },
          "overflow",
          "It usually points to unbounded recursion.",
        ),
      ],
    },
    {
      id: "metaspace",
      title: "Metaspace",
      simpler: "Class metadata used to live in a fixed area inside the heap. Now it lives in native memory, with a limit you can still set.",
      blocks: [
        text(
          "metaspace-text",
          "Metaspace stores class definitions, method metadata, constant pools and other class-related structures. It lives in native memory, so it is not counted in -Xmx. `-XX:MaxMetaspaceSize` caps it; without a cap it can grow until native memory runs out.\\n\\nA leak in metaspace usually means class loaders are being created and discarded but their classes remain reachable. Hot redeployment, generated proxies and dynamic frameworks are common sources. Dumping the class loader graph with jcmd helps find the holder.\\n\\nUse JFR or `jcmd <pid> VM.classloader_stats` to watch class counts over time. A rising curve that never flattens is a stronger signal than a single large number.",
        ),
        question(
          "q-metaspace",
          "metaspace",
          "Is metaspace counted in -Xmx?",
          {
            no: "No, it is native memory",
            yes: ["Yes, it is part of the heap", "permgen"],
            sometimes: "Only for generated classes",
          },
          "no",
          "It needs its own limit and monitoring.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "layout",
      title: "Object layout",
      simpler: "Every object carries a small label saying what it is and some bookkeeping bits. Fields follow, then padding so the next object starts neatly.",
      blocks: [
        text(
          "layout-text",
          "On HotSpot an object starts with a header: a mark word holding hash, locking and GC state, and a class pointer identifying its type. Instance fields follow, then padding to align the object to a word boundary. Arrays also store a length.\\n\\nCompressed ordinary object pointers, enabled by default on 64-bit JVMs with heaps below a threshold, store references as 32-bit offsets. Above that threshold the JVM may switch to 64-bit references, increasing memory use.\\n\\nThis is why a thousand tiny objects can cost far more than the sum of their fields, and why arrays of primitives are much denser than collections of boxed values. JOL, the Java Object Layout tool, can print the real layout for a JVM.",
        ),
        compare(
          "layout-compare",
          `List<Integer> boxed = new ArrayList<>();\n// Integer objects plus references plus header overhead`,
          `int[] dense = new int[1000];\n// one header, length and 1000 primitive slots`,
          "Boxing adds an object header and a reference per value.",
        ),
        question(
          "q-layout",
          "layout",
          "Why is an int[] denser than a List<Integer>?",
          {
            boxing: "Boxed values add object headers and references",
            heap: ["Arrays live outside the heap", "stack-objects"],
            gc: "Arrays are never garbage collected",
          },
          "boxing",
          "Primitive arrays store values inline.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "classloading",
      title: "How a class becomes usable",
      simpler: "A class file is found, checked, given storage for static fields, resolved against other classes, and only then initialised.",
      blocks: [
        text(
          "classloading-text",
          "**Loading** finds the bytes and creates a Class object. **Linking** verifies bytecode, prepares static storage with default values and resolves symbolic references. **Initialization** runs static initializers and static field assignments.\\n\\nLoaders form a hierarchy: bootstrap, platform and application, with delegation to the parent before searching locally. Custom loaders can override this for plugins or isolation. Two classes with the same name loaded by different loaders are distinct types.\\n\\nInitialization is lazy and happens on first active use. Understanding the phases explains why a static field can be null during a cycle between two classes, and why a class can fail verification before its initializer ever runs.",
        ),
        question(
          "q-classloading",
          "classloading",
          "Which phase runs static initializers?",
          {
            init: "Initialization",
            verify: ["Verification", "permgen"],
            load: "Loading",
          },
          "init",
          "Preparation sets default values; initialization runs the code.",
        ),
      ],
    },
    {
      id: "oom",
      title: "Reading OutOfMemoryError",
      simpler: "The message names the exhausted region. Treat it as a diagnosis, not a prompt to raise every memory flag.",
      blocks: [
        text(
          "oom-text",
          "`Java heap space` means live objects filled the heap; check retention with a heap dump. `Metaspace` means class metadata hit its limit; check class loader leaks. `unable to create new native thread` means thread stacks or OS thread limits were reached. `Direct buffer memory` points to off-heap buffers.\\n\\nA heap dump can be taken with `jcmd <pid> GC.heap_dump file.hprof` or automatically with `-XX:+HeapDumpOnOutOfMemoryError`. Analyse it with Eclipse MAT or JDK Mission Control and look for the dominator tree: which object retains the most memory.\\n\\nIncreasing -Xmx without finding the retention path only postpones the failure. Fix leaks first, then size the heap from measured live data.",
        ),
        question(
          "q-oom",
          "oom",
          "Which OutOfMemoryError message points to class loader leaks?",
          {
            meta: "OutOfMemoryError: Metaspace",
            heap: ["Java heap space", "heap-only"],
            buffer: "Direct buffer memory",
          },
          "meta",
          "Metaspace holds class metadata retained by loaders.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "a bounded thread pool or virtual threads for many blocking tasks",
      "primitive collections for large numeric datasets",
      "MaxMetaspaceSize and class loader monitoring for plugin systems",
      "a heap dump before changing heap flags",
    ],
    avoid: [
      "raising -Xmx as the first response to any memory error",
      "treating class metadata as part of the heap",
      "huge -Xss with one platform thread per request",
      "assuming local primitives hold objects",
    ],
  },

  explain: {
    prompt: "Describe the JVM's heap, stack and metaspace, object layout, class loading phases and how to read OutOfMemoryError.",
    modelAnswer:
      "Objects and arrays live on the shared heap, which the garbage collector reclaims. Each thread has its own stack of frames holding primitives and references; deep recursion gives StackOverflowError, and many threads with large stacks consume native memory. Metaspace holds class metadata in native memory and is not part of -Xmx. An object has a header with mark word and class pointer, followed by fields and padding; compressed references keep pointers small, and boxed numbers cost much more than primitive array slots. A class is loaded, linked through verification, preparation and resolution, then initialized. OutOfMemoryError names the region: heap space, metaspace, native threads or direct buffers, each with a different fix. Take a dump and find the retention path before raising limits.",
  },

  reviewQuestions: [
    reviewQuestion("r-heap", "heap", "Which region does the garbage collector reclaim?", { heap: "The heap", stack: ["The stack", "stack-objects"], meta: "Metaspace" }, "heap", "Stack frames disappear on method return."),
    reviewQuestion("r-meta", "metaspace", "Where does class metadata live in modern JVMs?", { native: "Native metaspace", perm: ["PermGen in the heap", "permgen"], stack: "Thread stacks" }, "native", "PermGen was removed in Java 8."),
    reviewQuestion("r-load", "classloading", "Which phase assigns default values to static fields?", { prepare: "Preparation", init: ["Initialization", "permgen"], verify: "Verification" }, "prepare", "Initialization later runs the static initializers."),
    reviewQuestion("r-oom", "oom", "Which flag automatically dumps the heap on failure?", { dump: "-XX:+HeapDumpOnOutOfMemoryError", xmx: ["-Xmx", "heap-only"], ss: "-Xss" }, "dump", "The dump shows what retained the live objects."),
  ],

  summary: [
    "Objects live on the shared heap; stack frames hold primitives and references",
    "Each thread has its own stack; deep recursion causes StackOverflowError",
    "Metaspace holds class metadata in native memory",
    "Objects have a header, fields and alignment padding",
    "Classes are loaded, linked and initialized in that order",
    "OutOfMemoryError names the region that ran out",
  ],

  sources: [
    { label: "Oracle: JVM Specification, Runtime Areas", url: "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html" },
    { label: "Oracle: JVM Specification, Loading and Initialization", url: "https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html" },
    { label: "OpenJDK: HotSpot Glossary", url: "https://openjdk.org/groups/hotspot/docs/HotSpotGlossary.html" },
    { label: "JOL: Java Object Layout", url: "https://github.com/openjdk/jol" },
  ],
};
