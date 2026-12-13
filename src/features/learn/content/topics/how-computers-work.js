// Same shape as js-fetch.js (learn_topics). Foundations 01: what happens when code runs.
// Examples are plain JS so they run in the page; the terminal block is done on the learner's machine.
export default {
  topicId: "how-computers-work",
  title: "How computers work",
  mystery: "A recursive function handles 100 items fine and crashes on a million with \"Maximum call stack size exceeded\". A plain loop does the same job without a problem. Why?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "The CPU runs simple instructions, one after another, on data in memory. Some memory is tiny and fast, some is huge and slow, so where your data lives decides how fast your code is. The operating system runs each program as a process. Every function call takes a frame on the call stack, which is small, and objects live on the heap until nothing points to them.",

  ideas: [
    { id: "cpu-loop", text: "The CPU fetches and runs simple instructions one after another; variables and functions are built on top of that" },
    { id: "memory-speed", text: "Registers, cache, RAM, disk and network differ in speed by thousands of times, so where data lives decides how fast code runs" },
    { id: "process-thread", text: "A process owns its memory; threads inside it share that memory, which is why they can overwrite each other's work" },
    { id: "call-stack", text: "Each function call pushes a frame on the call stack, which has a fixed size; very deep recursion overflows it" },
    { id: "heap-gc", text: "Objects live on the heap, and the garbage collector frees only objects that nothing references anymore" },
  ],

  misconceptions: [
    {
      id: "gc-no-leaks",
      belief: "A language with a garbage collector can't leak memory",
      correction: "The collector frees only what nothing references. An object you keep in a cache, a list or a listener stays alive forever, and memory grows.",
    },
    {
      id: "threads-own-copy",
      belief: "Each thread gets its own copy of the program's variables",
      correction: "Threads in one process share the same memory. Two threads that change the same variable can overwrite each other's work.",
    },
    {
      id: "memory-same-speed",
      belief: "All memory is about equally fast, so it doesn't matter where data comes from",
      correction: "Reading from RAM is about 100 times slower than from the CPU cache, and a network call is about a million times slower. Where data lives often matters more than the code around it.",
    },
  ],

  sections: [
    {
      id: "cpu",
      title: "The CPU runs one small step at a time",
      simpler:
        "Think of a cook with a recipe card. Each line says one tiny thing: take an egg, crack it, stir. The cook does exactly one line, then the next. The CPU is that cook, and it reads billions of lines per second.",
      blocks: [
        {
          id: "cpu-1",
          type: "text",
          body: `Your code doesn't run as you wrote it. A compiler or an interpreter turns it into **machine instructions**: tiny steps like "load this number", "add these two", "jump back to step 4 if it isn't zero".

The **CPU** runs them in a loop that never stops:

1. **Fetch** the next instruction from memory.
2. **Decode** it: what does it ask for?
3. **Execute** it, then move on to the next one.

It keeps a few values in **registers**, tiny slots inside the CPU itself. Everything else waits in memory. A modern CPU does this billions of times per second, and it has several **cores**, so several of these loops run at once.

Variables, functions, objects and loops are all built from these steps. Here is a toy CPU in a few lines of JavaScript.`,
        },
        {
          id: "cpu-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A toy CPU: a program counter, registers and four kinds of instruction",
          source: `const program = [
  ["set", "a", 0],
  ["set", "n", 3],
  ["add", "a", "n"],   // a = a + n
  ["dec", "n"],        // n = n - 1
  ["jumpIfNot0", "n", 2],
  ["print", "a"],
];

const registers = {};
let pc = 0;    // which instruction runs next
let steps = 0;

while (pc < program.length) {
  const [op, x, y] = program[pc];
  pc++;
  steps++;
  if (op === "set") registers[x] = y;
  if (op === "add") registers[x] += registers[y];
  if (op === "dec") registers[x] -= 1;
  if (op === "jumpIfNot0" && registers[x] !== 0) pc = y;
  if (op === "print") console.log(x, "=", registers[x]);
}
console.log("instructions run:", steps);`,
          output: ["a = 6", "instructions run: 12"],
        },
        {
          id: "q-cpu",
          type: "question",
          ideaId: "cpu-loop",
          kind: "choice",
          prompt: "In the toy CPU, the program has 6 instructions but runs 12. Where do the extra ones come from?",
          options: [
            { id: "jump", text: "The jump sends the program counter back, so the add, dec and jump run again" },
            { id: "parallel", text: "The CPU runs every instruction twice to check the result" },
            { id: "print", text: "console.log counts as extra instructions" },
          ],
          answerId: "jump",
          why: "A loop is just a jump back to an earlier instruction. The three loop instructions run 3 times each: 2 + 9 + 1 = 12.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "memory",
      title: "Where data lives decides how fast it is",
      simpler:
        "Your desk, your bookshelf, the library across town and a library in another country all hold books. Grabbing one from the desk takes a second; the one abroad takes weeks. Computers have the same layers, and good code keeps what it needs on the desk.",
      blocks: [
        {
          id: "memory-1",
          type: "text",
          body: `Memory comes in layers. Each layer down is bigger and cheaper, and much slower:

| Where | Rough time to read | If 1 ns were 1 second |
| --- | --- | --- |
| Register | ~0.3 ns | a blink |
| CPU cache | 1–10 ns | a few seconds |
| RAM | ~100 ns | almost 2 minutes |
| SSD | ~100 µs | over a day |
| Network (another server) | 1–100 ms | weeks to years |

The CPU waits while data arrives. So the same loop can be fast or slow depending on **where its data comes from**, and a single database call costs more than millions of additions.

That is why caches exist at every level, why reading a file once is better than on every request, and why one query that returns 100 rows beats 100 queries that return one row each.`,
        },
        { id: "memory-pic", type: "picture", diagram: "memory-hierarchy", alt: "Registers, CPU cache, RAM, SSD and network, each layer bigger and slower than the one above" },
        {
          id: "memory-case",
          type: "realCase",
          title: "The settings file read on every request",
          situation: "An API read its feature flags from a JSON file on disk. To be safe, it read the file again for every request.",
          problem: "Under load, response times went from 5 ms to 80 ms, and the disk was busy all the time.",
          cause: "Every request waited for the disk. Reading the same small file thousands of times per second cost far more than the work the request actually did.",
          fix: "The server reads the file once at start and keeps it in memory, and reloads it only when the file changes. Response times went back to 5 ms.",
        },
        {
          id: "q-memory",
          type: "question",
          ideaId: "memory-speed",
          kind: "choice",
          prompt: "A page makes 200 small database queries, each over the network, and each takes 2 ms. The JavaScript around them takes 1 ms in total. What should you fix first?",
          options: [
            { id: "queries", text: "The number of queries: 200 network round trips cost about 400 ms" },
            { id: "js", text: "The JavaScript: make the loops faster", misconceptionId: "memory-same-speed" },
            { id: "cpu", text: "Buy a faster CPU" },
          ],
          answerId: "queries",
          why: "The network is thousands of times slower than the CPU. Fewer round trips (one query for all rows) saves far more than faster code.",
          difficulty: 1,
        },
        {
          id: "q-cache",
          type: "question",
          ideaId: "memory-speed",
          kind: "choice",
          prompt: "Why does keeping a small, often-read value in memory make a server faster than reading it from disk each time?",
          options: [
            { id: "ram", text: "RAM answers in about 100 ns, an SSD in about 100 µs: roughly a thousand times faster" },
            { id: "same", text: "It doesn't: disks and RAM are about equally fast today", misconceptionId: "memory-same-speed" },
            { id: "smaller", text: "Values in memory take less space" },
          ],
          answerId: "ram",
          why: "Even a fast SSD is about a thousand times slower than RAM, and the gap adds up on every request.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "processes",
      title: "Processes and threads",
      simpler:
        "A process is a flat with its own walls and its own fridge. Threads are the people living in the flat. They share the fridge, so if two of them take the last egg at the same moment, someone is surprised.",
      blocks: [
        {
          id: "processes-1",
          type: "text",
          body: `When you start a program, the **operating system** (Windows, macOS, Linux) creates a **process** for it. A process gets:

- its own **memory**, which other processes can't read,
- an id, the **PID**,
- at least one **thread**: a path of execution that runs the instructions.

The OS switches the CPU cores between all running threads many times per second, which is why dozens of programs seem to run at once.

A process can have several threads. They **share the process's memory**. That makes them fast to work together, and dangerous: if two threads change the same value at the same time, one change can be lost. This is called a **race condition**.`,
        },
        {
          id: "processes-terminal",
          type: "terminal",
          title: "See the processes running on your machine",
          steps: [
            "Open a terminal.",
            "Run the command below. It lists running processes with their PID, CPU and memory use, and updates every few seconds.",
            "Count how many processes there are, compared to the apps you opened yourself.",
            "Press q to quit.",
          ],
          command: "top",
          windows: "Open Task Manager (Ctrl+Shift+Esc) and look at the Details tab, or run tasklist in PowerShell.",
          expect: "Far more processes than apps you opened, often a few hundred. Each has its own PID and memory figure. Most belong to the operating system and background services.",
        },
        {
          id: "race-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Two workers add 1,000 each to a shared counter, but take turns in the middle of each step",
          source: `let counter = 0;

function* worker() {
  for (let i = 0; i < 1000; i++) {
    const seen = counter;   // read
    yield;                  // the other worker gets a turn here
    counter = seen + 1;     // write, based on an old read
  }
}

const a = worker();
const b = worker();
let doneA = false;
let doneB = false;
while (!doneA || !doneB) {
  if (!doneA) doneA = a.next().done;
  if (!doneB) doneB = b.next().done;
}
console.log("expected 2000, got", counter);`,
          output: ["expected 2000, got 1000"],
        },
        {
          id: "q-thread",
          type: "question",
          ideaId: "process-thread",
          kind: "choice",
          prompt: "In the example, why does the counter end at 1000 and not 2000?",
          options: [
            { id: "lost", text: "Both workers read the same value, then both write it plus one, so every second update is lost" },
            { id: "copy", text: "Each worker has its own copy of counter", misconceptionId: "threads-own-copy" },
            { id: "slow", text: "The loop stops early because it is too slow" },
          ],
          answerId: "lost",
          why: "They share one counter. A read followed by a write, with someone else's write in between, throws that other write away.",
          difficulty: 2,
        },
        {
          id: "q-process",
          type: "question",
          ideaId: "process-thread",
          kind: "choice",
          prompt: "Your Node server crashes and restarts. What happens to the data it kept in a variable?",
          options: [
            { id: "gone", text: "It's gone: the memory belonged to the old process" },
            { id: "kept", text: "The new process gets the same memory back" },
            { id: "disk", text: "The OS saves it to disk automatically" },
          ],
          answerId: "gone",
          why: "A process's memory lives only as long as the process. Anything that must survive a restart goes to a disk or a database.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "stack",
      title: "The call stack",
      simpler:
        "Each time a function calls another, it puts a note on a pile: \"come back here when you're done\". Finishing a function takes the top note off. The pile can only get so tall; a function that calls itself a million times knocks it over.",
      blocks: [
        {
          id: "stack-1",
          type: "text",
          body: `When a function is called, the program pushes a **frame** onto the **call stack**. The frame holds the function's local variables and where to go back to when it returns. When the function returns, its frame is popped.

The stack is **small and fixed in size**, often around 1 MB. A loop uses one frame no matter how many times it repeats. A recursive function uses one frame **per call**, all at the same time, until the deepest one returns.

That is the answer to the mystery: a million nested calls need a million frames, the stack runs out, and you get a **stack overflow** (\`RangeError: Maximum call stack size exceeded\` in JavaScript). The loop doing the same job needs one frame.

The error's stack trace is this same stack, printed: the most recent call first, then who called it, down to where it started.`,
        },
        {
          id: "stack-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same sum as a loop and as recursion",
          source: `function sumLoop(n) {
  let total = 0;
  for (let i = 1; i <= n; i++) total += i;
  return total;
}

function sumRecursive(n) {
  return n === 0 ? 0 : n + sumRecursive(n - 1);
}

console.log("loop:", sumLoop(1000000));
try {
  console.log("recursion:", sumRecursive(1000000));
} catch (error) {
  console.log("recursion:", error.name);
}`,
          output: ["loop: 500000500000", "recursion: RangeError"],
        },
        {
          id: "stack-case",
          type: "realCase",
          title: "The comment thread that crashed the page",
          situation: "A forum rendered replies with a recursive function: each reply rendered its own replies.",
          problem: "One very long reply chain, a few thousand levels deep, crashed the page for everyone who opened it.",
          cause: "Each level of replies added a frame to the call stack. The chain was deeper than the stack could hold.",
          fix: "The renderer walks the tree with a loop and its own list of replies still to visit, and the site caps how deep replies can nest.",
        },
        {
          id: "q-stack",
          type: "question",
          ideaId: "call-stack",
          kind: "predict",
          prompt: "What happens when this runs?",
          code: `function countDown(n) {
  if (n === 0) return "done";
  return countDown(n - 1);
}
console.log(countDown(10));
console.log(countDown(1000000));`,
          options: [
            { id: "overflow", text: "\"done\", then a RangeError: the second call needs a million frames at once" },
            { id: "both", text: "\"done\" twice" },
            { id: "slow", text: "\"done\", then it runs for a long time and prints \"done\"" },
          ],
          answerId: "overflow",
          why: "Every call waits for the next one to return, so all frames exist at once. Ten fit easily; a million don't.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "heap",
      title: "The heap and the garbage collector",
      simpler:
        "The heap is a storeroom. You put boxes in, and a cleaner throws out every box that no label points to anymore. If you keep a label on every box \"just in case\", the cleaner can't throw anything away, and the room fills up.",
      blocks: [
        {
          id: "heap-1",
          type: "text",
          body: `Objects, arrays and long strings don't fit in a stack frame, and they often outlive the call that made them. They go on the **heap**, a large area of memory. The frame keeps only a **reference**: where the object is.

In JavaScript, Python, Java and Go, a **garbage collector** frees heap memory for you. From time to time it finds every object that can still be **reached** from your variables and frees all the others.

The trap is the word *reached*. The collector never frees something you still point to. A cache that only grows, a list you push to and never trim, an event listener you never remove: each keeps its objects alive. Memory climbs slowly until the process runs out. That is a **memory leak**, and garbage collection doesn't prevent it.`,
        },
        {
          id: "heap-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A cache that only grows, and one with a limit",
          source: `const cache = new Map();
function handleRequest(id) {
  const result = { id, data: "x".repeat(100) };
  cache.set(id, result); // kept "for later", never removed
  return result;
}
for (let id = 0; id < 10000; id++) handleRequest(id);
console.log("objects the collector can't free:", cache.size);

const recent = new Map();
function remember(id, value, max = 100) {
  recent.set(id, value);
  if (recent.size > max) recent.delete(recent.keys().next().value); // drop the oldest
}
for (let id = 0; id < 10000; id++) remember(id, { id });
console.log("bounded cache:", recent.size);`,
          output: ["objects the collector can't free: 10000", "bounded cache: 100"],
        },
        {
          id: "heap-case",
          type: "realCase",
          title: "The server that needed a restart every night",
          situation: "A Node API kept the result of every report it built in a Map, so a second request for the same report would be instant.",
          problem: "Memory grew all day. Every night the process ran out of memory and crashed.",
          cause: "Nothing ever removed old reports from the Map. The garbage collector worked correctly: every report was still referenced, so none could be freed.",
          fix: "The cache got a size limit and a time limit. Memory now stays flat, and old reports are rebuilt when someone asks again.",
        },
        {
          id: "q-leak",
          type: "question",
          ideaId: "heap-gc",
          kind: "choice",
          prompt: "Your Node server's memory grows slowly all day. Node has a garbage collector. How is that possible?",
          options: [
            { id: "referenced", text: "Something still references the old objects, like a cache or a list that only grows, so they can't be freed" },
            { id: "gc-off", text: "It isn't possible: the garbage collector would free them", misconceptionId: "gc-no-leaks" },
            { id: "stack", text: "The call stack is too small" },
          ],
          answerId: "referenced",
          why: "The collector frees only unreachable objects. Anything you still point to stays, however old it is.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Explain why a request is slow: count the disk and network trips before touching the code",
      "Turn deep recursion into a loop when the input size has no limit",
      "Give every cache a size or time limit",
      "Keep data that must survive a restart in a database, not in a variable",
    ],
    avoid: [
      "Optimising loops before you know where the time goes",
      "Assuming a garbage collector means memory can't leak",
      "Sharing a variable between threads or workers without a lock or a queue",
    ],
  },

  explain: {
    prompt: "A friend's recursive function crashes on a large input with \"Maximum call stack size exceeded\", and their server's memory grows all day. Explain what the CPU, the call stack and the heap are, and what is going on in both cases.",
    modelAnswer:
      "The CPU runs small instructions one after another on data in memory, and memory is layered: registers and cache are tiny and fast, RAM is slower, disk and network far slower. The program runs as a process with its own memory, and its threads share it. Each function call pushes a frame on the call stack, which has a fixed size. The recursive function makes one nested call per item, so a large input needs more frames than the stack has, and it overflows; a loop uses one frame. Objects live on the heap, and the garbage collector frees only objects nothing references. If the server keeps adding to a cache or a list and never removes anything, those objects stay reachable, so memory grows until the process runs out.",
  },

  reviewQuestions: [
    {
      id: "r-stack",
      ideaId: "call-stack",
      kind: "choice",
      prompt: "Why does a loop over a million items not overflow the stack, while a recursion a million deep does?",
      options: [
        { id: "frames", text: "The loop uses one frame; the recursion keeps a million frames alive at once" },
        { id: "faster", text: "Loops are faster, so the stack has time to empty" },
        { id: "heap", text: "Loops run on the heap" },
      ],
      answerId: "frames",
      why: "Every nested call waits for the one below it to return, so all frames exist together.",
      difficulty: 1,
    },
    {
      id: "r-memory",
      ideaId: "memory-speed",
      kind: "choice",
      prompt: "Roughly how much slower is a call to another server than reading from RAM?",
      options: [
        { id: "x10", text: "About 10 times" },
        { id: "x10000", text: "About ten thousand times or more" },
        { id: "same", text: "About the same", misconceptionId: "memory-same-speed" },
      ],
      answerId: "x10000",
      why: "RAM answers in about 100 ns; a network round trip takes at least a millisecond, often far more.",
      difficulty: 1,
    },
    {
      id: "r-gc",
      ideaId: "heap-gc",
      kind: "choice",
      prompt: "Which object can the garbage collector free?",
      options: [
        { id: "unreached", text: "An object that no variable, list or closure refers to anymore" },
        { id: "old", text: "Any object older than a few minutes", misconceptionId: "gc-no-leaks" },
        { id: "cached", text: "An object stored in a module-level Map" },
      ],
      answerId: "unreached",
      why: "Reachability is the only rule. Age doesn't matter, and a module-level Map keeps everything in it reachable.",
      difficulty: 1,
    },
    {
      id: "r-thread",
      ideaId: "process-thread",
      kind: "choice",
      prompt: "What do two threads in the same process share?",
      options: [
        { id: "memory", text: "The process's memory, including its variables" },
        { id: "nothing", text: "Nothing: each thread has its own copy", misconceptionId: "threads-own-copy" },
        { id: "stack", text: "One call stack" },
      ],
      answerId: "memory",
      why: "Threads share the heap and global data. Each has its own call stack.",
      difficulty: 1,
    },
    {
      id: "r-cpu",
      ideaId: "cpu-loop",
      kind: "choice",
      prompt: "What is a loop, at the level of the CPU?",
      options: [
        { id: "jump", text: "A jump back to an earlier instruction while a condition holds" },
        { id: "special", text: "A special instruction that repeats the whole program" },
        { id: "thread", text: "A new thread for each pass" },
      ],
      answerId: "jump",
      why: "The CPU only steps forward or jumps. Every loop and if becomes a conditional jump.",
      difficulty: 1,
    },
  ],

  summary: [
    "The CPU fetches, decodes and runs simple instructions, billions per second; loops and ifs are jumps",
    "Memory is layered: cache, RAM, disk and network each cost far more time than the one above",
    "Each program runs as a process with its own memory; its threads share that memory and can race",
    "Every call pushes a frame on a small, fixed call stack; very deep recursion overflows it",
    "Objects live on the heap; the garbage collector frees only what nothing references, so growing caches leak",
  ],

  sources: [
    { label: "MDN: Memory management in JavaScript", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Memory_management" },
    { label: "MDN: Call stack", url: "https://developer.mozilla.org/en-US/docs/Glossary/Call_stack" },
    { label: "Latency numbers every programmer should know", url: "https://gist.github.com/jboner/2841832" },
  ],
};
