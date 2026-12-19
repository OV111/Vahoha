// Same shape as py-decorators.js (learn_topics). Java examples are not run in the lesson.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "java-threads-sync",
  title: "Threads, visibility and locks",
  mystery: "Two threads increment a shared counter ten thousand times each. The result is usually less than twenty thousand. Every increment is a single line of code. What is missing?",
  minutes: 35,
  lang: "java",
  requires: ["java-jvm-basics", "how-computers-work"],

  shortAnswer:
    "Thread safety needs both mutual exclusion and visibility. synchronized uses an intrinsic monitor and gives a happens-before edge when a lock is released. volatile gives visibility but no atomicity for compound operations. ReentrantLock adds tryLock and conditions, atomics use compare-and-set, and deadlocks come from acquiring locks in different orders.",

  ideas: [
    { id: "race", text: "A race occurs when threads read and write shared mutable state without coordination; ++ is read, add, write" },
    { id: "synchronized", text: "synchronized uses a monitor: one thread at a time, and unlocking happens-before the next lock gives visibility" },
    { id: "volatile", text: "volatile guarantees visibility and ordering of reads and writes, but not atomicity for compound operations" },
    { id: "locks", text: "ReentrantLock adds tryLock, interruptible locking and conditions; unlock must run in finally" },
    { id: "atomics", text: "AtomicInteger and AtomicReference use compare-and-set, avoiding a lock for a single value" },
    { id: "deadlock", text: "Deadlock needs mutual exclusion, held locks, no preemption and a cycle; consistent lock order prevents it" },
  ],

  misconceptions: [
    {
      id: "volatile-atomic",
      belief: "volatile makes count++ atomic",
      correction: "It makes each read and write visible, but ++ is three operations. Two threads can still read the same value and both write value+1.",
    },
    {
      id: "sync-static",
      belief: "A synchronized static method locks the same object as a synchronized instance method",
      correction: "A static method locks the Class object; an instance method locks this. They are different monitors.",
    },
    {
      id: "threadlocal-fix",
      belief: "Making a field volatile is enough to share a mutable object safely between threads",
      correction: "Volatile protects the reference. The object's own fields still need coordination or immutability.",
    },
  ],

  sections: [
    {
      id: "race",
      title: "Why a simple increment loses updates",
      simpler:
        "Two people each add one to a shared total, but both read 4 before either writes 5. The second write overwrites the first, so the total went up by one, not two.",
      blocks: [
        text(
          "race-text",
          "A data race happens when at least two threads access the same mutable value concurrently and at least one writes, without coordination. `count++` is not one operation: it reads count, computes count + 1 and writes the result back. Two threads can interleave between those steps.\n\nThere is a second problem besides lost updates: **visibility**. A thread may keep a value in a register or cache, so another thread's write is not visible until a synchronization action forces it out. The Java Memory Model defines which actions create that guarantee.\n\nThread safety is therefore about both mutual exclusion, so steps do not interleave, and visibility, so a write can be seen. Tools such as ThreadSanitizer-style race detectors and stress tests help find races; a passing test proves little because interleavings vary.",
        ),
        {
          id: "race-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "Three safe ways to fix a shared counter",
          source: `class Counter {
    private int value;

    synchronized void increment() { value++; }  // mutual exclusion

    // Alternative: private final AtomicInteger n = new AtomicInteger();
    // void increment() { n.incrementAndGet(); }
}

// volatile int value; is NOT enough for value++`,
        },
        question(
          "q-race",
          "race",
          "Why can two increments of a shared int lose one update?",
          {
            steps: "The read, add and write steps can interleave",
            speed: ["Threads are too slow", "volatile-atomic"],
            cache: "int values are stored in a cache",
          },
          "steps",
          "The compound operation must be made atomic.",
        ),
      ],
    },
    {
      id: "synchronized",
      title: "synchronized and happens-before",
      simpler:
        "A synchronized block is a room with one key. When you leave, everything you changed is posted on the notice board before the next person enters with the key.",
      blocks: [
        text(
          "sync-text",
          "Every object has an intrinsic lock, also called a monitor. A `synchronized` block or method lets one thread hold that lock at a time. A thread that reaches a synchronized block while another holds the lock waits until it is released.\n\nThe guarantee is more than exclusion. Unlocking a monitor **happens-before** a later lock of the same monitor. Everything the first thread did before unlocking is visible to the thread that locks next. This is the visibility rule that makes a synchronized counter correct.\n\nThe lock is reentrant: a thread that already holds it can enter another synchronized block on the same object. A synchronized instance method locks `this`; a static method locks the Class object. Holding a lock for a long time serialises callers, so keep the critical section small.",
        ),
        compare(
          "sync-compare",
          `private int value;
void increment() { value++; }   // race`,
          `private int value;
synchronized void increment() { value++; }
// exclusion + happens-before visibility`,
          "The synchronized version is atomic and publishes the write to the next locker.",
        ),
        question(
          "q-sync",
          "synchronized",
          "Which extra guarantee does synchronized give besides mutual exclusion?",
          {
            before: "A happens-before edge from unlock to the next lock",
            speed: ["Faster execution", "sync-static"],
            fairness: "A guaranteed order of waiting threads",
          },
          "before",
          "That edge is what makes writes visible to the next thread.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "volatile",
      title: "volatile flags",
      simpler:
        "A volatile field is a notice pinned to the wall: everyone sees the latest version immediately. It does not stop two people editing the notice at the same time.",
      blocks: [
        text(
          "volatile-text",
          "Reading a `volatile` field always sees the most recent write, and reads and writes of volatile fields have ordering effects. Writing a volatile also publishes earlier writes by the same thread, which is how a safe publication flag works.\n\nVolatile does not make a sequence of operations atomic. `volatile int count; count++;` still loses updates. Use it for a status flag that one thread writes and others read, or publish an immutable object through a volatile reference.\n\nFor a mutable object, volatile protects only the reference. The object's fields need their own guarantees: make it immutable, or protect the fields with a lock. A volatile array does not make its elements volatile.",
        ),
        realCase(
          "volatile-case",
          "The flag that never stopped the worker",
          "A worker loop checked a plain boolean `running`. Another thread set it to false, but the loop kept going.",
          "Shutdown hung until the process was killed, and jobs ran twice after a restart.",
          "Without volatile or another synchronization action, the worker was allowed to keep using a cached value.",
          "Declare running volatile, or interrupt the worker thread and check the interrupt status in the loop.",
        ),
        question(
          "q-volatile",
          "volatile",
          "Which use of volatile is correct?",
          {
            flag: "A stop flag written by one thread and read by others",
            counter: ["A counter incremented by many threads", "volatile-atomic"],
            list: "Making an ArrayList's elements thread-safe",
          },
          "flag",
          "A single writer and volatile readers get visibility without a lock.",
        ),
      ],
    },
    {
      id: "locks",
      title: "ReentrantLock and conditions",
      simpler:
        "A ReentrantLock is a door with extra controls: you can try the handle instead of waiting, change your mind while waiting, and attach a bell for specific notifications.",
      blocks: [
        text(
          "lock-text",
          "`ReentrantLock` implements the same basic exclusion as synchronized but adds `tryLock()`, `lockInterruptibly()` and a fairness option. `tryLock` returns false immediately, or after a timeout, when the lock is held. `lockInterruptibly` lets a waiting thread respond to interruption.\n\nA lock must be released in a `finally` block, or an exception inside the critical section would leave it held forever. Forgetting that is the main reason synchronized is preferred for simple cases.\n\nA `Condition` from `newCondition()` replaces `wait`, `notify` and `notifyAll` for that lock. `await` releases the lock and waits; `signal` wakes one waiter. Always await in a loop that rechecks the predicate, because wakeups can be spurious and state can change before the waiter runs.",
        ),
        {
          id: "lock-code",
          type: "code",
          lang: "java",
          runnable: false,
          caption: "tryLock with a bounded wait and a finally release",
          source: `import java.util.concurrent.locks.ReentrantLock;

ReentrantLock lock = new ReentrantLock();
if (lock.tryLock(200, java.util.concurrent.TimeUnit.MILLISECONDS)) {
    try {
        shared.update();
    } finally {
        lock.unlock();   // must run on every exit path
    }
} else {
    System.out.println("busy, skip this update");
}`,
        },
        question(
          "q-lock",
          "locks",
          "Why must unlock be in a finally block?",
          {
            release: "So an exception inside the critical section cannot leave the lock held",
            speed: ["Finally is faster", "sync-static"],
            order: "Locks must be released in acquisition order",
          },
          "release",
          "A leaked lock blocks every other thread permanently.",
        ),
      ],
    },
    {
      id: "atomics",
      title: "Atomic variables",
      simpler:
        "An atomic variable is a shared notebook with a rule: write your change only if nobody else changed the page since you read it. If they did, read again and retry.",
      blocks: [
        text(
          "atomic-text",
          "`AtomicInteger`, `AtomicLong` and `AtomicReference` use compare-and-set, a CPU instruction that updates a value only if it still equals the expected old value. `incrementAndGet` and `updateAndGet` wrap that in a retry loop.\n\nAtomics avoid a lock for a single value. They are non-blocking: one thread being slow does not stop the others from making progress. Under heavy contention, retries can waste CPU, and `LongAdder` is often better when the only operation is summing increments.\n\nSeveral atomics do not compose into one atomic transaction. Updating two independent AtomicIntegers still allows another thread to observe an intermediate state. Use a lock or an immutable object when a group of fields must change together.",
        ),
        question(
          "q-atomic",
          "atomics",
          "What does compare-and-set guarantee?",
          {
            conditional: "The write happens only if the value is still the expected one",
            lock: ["The thread holds a lock while waiting", "volatile-atomic"],
            group: "Several fields change together atomically",
          },
          "conditional",
          "Callers retry when another thread changed the value first.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "deadlock",
      title: "Deadlock",
      simpler:
        "Two people each hold one key and wait for the other's key. Neither will put theirs down, so neither moves.",
      blocks: [
        text(
          "deadlock-text",
          "Deadlock needs four conditions: mutual exclusion, a thread holding a lock while requesting another, no way to take the held lock away, and a circular wait. Removing any one of them prevents it.\n\nThe simplest defence is a global lock order: number the locks and always acquire them from lowest to highest. `tryLock` with a timeout can also break a cycle by backing out and retrying. Keep critical sections short so the window for a cycle is small.\n\nA thread dump shows the cycle. `jcmd <pid> Thread.print`, `jstack <pid>`, or the Threads tab in JFR prints each thread's state and which monitor it is waiting for. The JVM also detects monitor deadlocks and reports 'Found one Java-level deadlock' directly in the dump.",
        ),
        realCase(
          "deadlock-case",
          "The transfer that froze the service",
          "A transfer method locked the source account, then the destination. Two concurrent transfers moved money in opposite directions between the same accounts.",
          "Both threads waited forever, and the request pool filled until the service stopped responding.",
          "Each thread held one account lock while waiting for the other, forming a cycle.",
          "Acquire both locks in a fixed order based on account id, or use tryLock with a timeout and retry from the beginning.",
        ),
        question(
          "q-deadlock",
          "deadlock",
          "Which change prevents the classic two-lock deadlock?",
          {
            order: "Always acquire the two locks in the same order",
            volatile: ["Make both locks volatile", "volatile-atomic"],
            long: "Hold the first lock longer",
          },
          "order",
          "A consistent order removes the circular wait.",
          { difficulty: 2 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "synchronized for simple critical sections",
      "volatile for a flag with one writer and many readers",
      "atomics for a single value updated by many threads",
      "a fixed lock order whenever two locks are held at once",
    ],
    avoid: [
      "volatile for compound operations like increment",
      "holding a lock while doing I/O",
      "forgetting to release a ReentrantLock in finally",
    ],
  },

  explain: {
    prompt: "Explain the difference between visibility and atomicity, how synchronized and volatile help, and how to prevent deadlock.",
    modelAnswer:
      "A data race means concurrent access to mutable state without coordination. count++ loses updates because read, add and write can interleave, and a thread may also keep a stale cached value. synchronized gives one thread at a time on the object's monitor and a happens-before edge from unlock to the next lock, which supplies both exclusion and visibility. volatile supplies visibility and ordering but not atomicity, so it is right for a flag, not a counter. ReentrantLock adds tryLock, interruption and conditions, but unlock must be in finally. AtomicInteger uses compare-and-set with a retry loop for a single value; atomics do not make a group of fields transactional. Deadlock needs a circular wait, so acquiring multiple locks in one fixed global order prevents it, and a thread dump shows which monitor each thread holds.",
  },

  reviewQuestions: [
    reviewQuestion("r-volatile", "volatile", "Which property does volatile NOT provide?", { atomic: "Atomicity of compound operations", visible: ["Visibility of writes", "volatile-atomic"], order: "Ordering of accesses" }, "atomic", "count++ needs a lock or an atomic class."),
    reviewQuestion("r-happens", "synchronized", "What is the happens-before edge in synchronized code?", { unlock: "Unlock happens-before the next lock", lock: ["Lock happens-before unlock", "sync-static"], none: "There is no edge" }, "unlock", "That is how writes become visible."),
    reviewQuestion("r-lock", "locks", "Where should unlock be placed?", { finally: "In a finally block", catch: ["Only in a catch block", "sync-static"], end: "At the last line of the try" }, "finally", "Exceptions must not leave the lock held."),
    reviewQuestion("r-dead", "deadlock", "Which tool reveals a deadlock?", { jcmd: "jcmd Thread.print or jstack", gc: ["jcmd GC.heap_dump", "volatile-atomic"], javac: "javac -Xlint" }, "jcmd", "A thread dump shows held and awaited monitors."),
  ],

  summary: [
    "Thread safety needs both atomicity and visibility",
    "synchronized gives exclusion and a happens-before edge",
    "volatile gives visibility, not atomicity of compound operations",
    "ReentrantLock adds tryLock and conditions; always unlock in finally",
    "Atomics use compare-and-set for a single value",
    "A consistent lock order prevents circular waits",
  ],

  sources: [
    { label: "Oracle: Synchronization", url: "https://docs.oracle.com/javase/tutorial/essential/concurrency/sync.html" },
    { label: "Oracle: Volatile Variables", url: "https://docs.oracle.com/javase/tutorial/essential/concurrency/atomic.html" },
    { label: "Oracle: Lock Objects", url: "https://docs.oracle.com/javase/tutorial/essential/concurrency/newlocks.html" },
    { label: "Oracle: Atomic Variables", url: "https://docs.oracle.com/javase/tutorial/essential/concurrency/atomicvars.html" },
  ],
};
