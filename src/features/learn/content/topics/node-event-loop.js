// Same shape as js-event-loop.js (learn_topics). The browser topic covers the
// queues; this one covers who does the waiting on a server: libuv.
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "node-event-loop",
  title: "Node's event loop and libuv",
  mystery: "The server's CPU sat at 2%, yet every request timed out. Deleting three lines of code fixed it. What were those lines doing?",
  minutes: 30,
  lang: "js",
  requires: ["js-event-loop", "js-promises"],

  shortAnswer:
    "Node runs your JavaScript on one thread. When code waits on I/O, libuv hands the wait to the operating system or its small thread pool, and the callback runs later on the main thread when the stack is empty. That is how one process serves thousands of connections. But CPU work still blocks the loop, and the pool is only four threads, so heavy fs, DNS or crypto calls can stall every request.",

  ideas: [
    { id: "one-thread", text: "Your JavaScript runs on one thread; Node serves many requests by not waiting" },
    { id: "libuv-waits", text: "libuv hands file, DNS and some crypto work to a thread pool; sockets are waited on by the OS" },
    { id: "callback-back", text: "When the work finishes, its callback is queued and runs on the main thread, not on a pool thread" },
    { id: "cpu-blocks", text: "CPU-heavy code still blocks every request; only waiting is offloaded" },
    { id: "pool-limit", text: "The libuv thread pool defaults to 4 threads, so parallel fs calls queue behind each other" },
  ],

  misconceptions: [
    {
      id: "node-multithreaded",
      belief: "Node is multi-threaded, so a slow function can't block the server",
      correction: "Your JavaScript runs on one thread. Only libuv's helpers run elsewhere, and only while they wait on I/O. A slow loop in your code freezes every request.",
    },
    {
      id: "async-parallel",
      belief: "async/await runs your functions in parallel",
      correction: "Async functions interleave on the same thread. Each one pauses at await, and its continuation is a callback that runs one at a time when the stack is empty.",
    },
    {
      id: "pool-unlimited",
      belief: "File operations always run in parallel",
      correction: "libuv's pool has a fixed size, 4 threads by default. Dozens of fs calls at once mostly wait in line.",
    },
    {
      id: "nonblocking-all",
      belief: "Non-blocking I/O means nothing can ever block the server",
      correction: "It only covers waiting. Parsing, hashing and looping are CPU work on the main thread, and they block everything until they finish.",
    },
  ],

  sections: [
    {
      id: "one-thread",
      title: "One thread, many requests",
      simpler:
        "A receptionist never stands in line. She writes down your request, passes it to the back office and serves the next person. When the back office finishes, she calls you.",
      blocks: [
        text(
          "one-thread-1",
          `Node runs your JavaScript on **one thread**. The event loop you know from the browser is the same one; what changes on a server is how much I/O there is. Every request waits on the disk, the network or a database.

If Node waited the way a plain program does — stop everything until the read finishes — one slow disk would freeze every request. Instead, Node hands the wait to **libuv** and keeps serving. Thousands of connections can be open at once because the server is busy waiting, not busy computing.`,
        ),
        {
          id: "one-thread-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The slow request does not hold up the fast one",
          source: `function request(id, waitMs) {
  console.log("start", id);
  setTimeout(() => console.log("finish", id), waitMs);
}

request(1, 60); // stands in for a slow file read
request(2, 10); // a quick lookup
console.log("handlers returned");`,
          output: ["start 1", "start 2", "handlers returned", "finish 2", "finish 1"],
        },
        question(
          "q-one-thread",
          "one-thread",
          "Why can one Node process serve thousands of concurrent connections?",
          {
            threads: "It spawns a thread for every open connection",
            waiting: "Requests spend their time waiting on I/O, and Node does not sit still while it waits",
            cpu: "It splits each request's CPU work across cores",
          },
          "waiting",
          "Your code runs on one thread, but the waiting is handed off, so the thread keeps serving other requests.",
        ),
        question(
          "q-interleave",
          "one-thread",
          "Two requests arrive at the same time. When does the second one's handler run?",
          {
            after: "Only after the first request has fully finished, including its I/O",
            next: "Right away: the first handler pauses at its first await, and the second handler starts",
            parallel: "At the same time, on two threads",
          },
          "next",
          "await frees the thread. The second handler runs while the first is still waiting.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "libuv",
      title: "libuv does the waiting",
      simpler:
        "You don't wait at the bank counter; you take a number and the teller calls you. libuv is the number dispenser for slow work.",
      blocks: [
        text(
          "libuv-1",
          `**libuv** is the C library under Node that owns all the slow operations. It has three tricks:

- **The thread pool** (default **4 threads**, set with \`UV_THREADPOOL_SIZE\`) runs file system calls, \`dns.lookup\`, some crypto and zlib work.
- **The OS** already knows how to wait on thousands of network sockets at once, so connections don't need a thread each.
- **The event loop** collects the results and runs your callbacks, one at a time, on the main thread.

Your code never runs on a pool thread. The pool only does the waiting; the answer comes back to your thread.`,
        ),
        {
          id: "libuv-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "The same read, blocking and non-blocking",
          source: `import { readFile } from "node:fs/promises";

// Non-blocking: the wait goes to libuv, your thread stays free.
const data = await readFile("./report.json", "utf8");

// Blocking: the whole process stops until the disk answers.
// import { readFileSync } from "node:fs";
// const data = readFileSync("./report.json", "utf8");`,
        },
        {
          id: "libuv-pool-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Six jobs, a pool of four: the last two wait in line",
          source: `const POOL = 4;
let active = 0;
const pending = [];

function submit(id) {
  active++;
  console.log("start", id, "- active:", active);
  setTimeout(() => {
    active--;
    const next = pending.shift();
    if (next !== undefined) submit(next);
  }, 10);
}

for (let i = 1; i <= 6; i++) (active < POOL ? submit(i) : pending.push(i));
setTimeout(() => console.log("all done"), 100);`,
          output: [
            "start 1 - active: 1",
            "start 2 - active: 2",
            "start 3 - active: 3",
            "start 4 - active: 4",
            "start 5 - active: 4",
            "start 6 - active: 4",
            "all done",
          ],
        },
        question(
          "q-which",
          "libuv-waits",
          "Which of these does NOT go through a libuv thread-pool thread?",
          {
            socket: "An open HTTP connection waiting for the next request",
            file: "fs.readFile on a large file",
            dns: "dns.lookup of a hostname",
          },
          "socket",
          "Sockets are waited on by the OS, which handles thousands at once. The pool is for fs, dns.lookup and some crypto.",
          { difficulty: 2 },
        ),
        question(
          "q-pool",
          "pool-limit",
          "The pool has 4 threads and 20 fs.readFile calls arrive at once. What happens?",
          {
            parallel: "All 20 read at the same time",
            queue: "4 run at a time and the rest wait in line",
            serial: "Only one runs at a time, the others are dropped",
          },
          "queue",
          "The pool is a fixed size. Extra work queues instead of running in parallel.",
        ),
      ],
    },
    {
      id: "back",
      title: "How the answer gets back",
      simpler:
        "The kitchen finishes your dish, but the waiter only picks it up when the counter is clear. Finished work waits its turn like everything else.",
      blocks: [
        text(
          "back-1",
          `When libuv finishes a task, the result does not run your callback on the spot — on some random pool thread. It is **queued**, and your JavaScript picks it up on the main thread when the stack is empty, through the same event loop as everything else.

That detail matters. Your callback shares the thread with every other request, so anything slow inside it blocks them all. The loop runs roughly in phases — timers, then pending I/O, then \`setImmediate\`, then close callbacks — and promise microtasks plus \`process.nextTick\` run between phases.

The rule to remember: **libuv waits, your thread decides.**`,
        ),
        {
          id: "back-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A finished wait still queues behind the code that is running",
          source: `console.log("request starts");
setTimeout(() => console.log("disk answered"), 0);
for (let i = 0; i < 3; i++) console.log("still working", i);`,
          output: ["request starts", "still working 0", "still working 1", "still working 2", "disk answered"],
        },
        question(
          "q-back",
          "callback-back",
          "An fs.readFile callback is executing. Which thread is it running on?",
          {
            pool: "One of libuv's pool threads",
            main: "The main JavaScript thread, via the event loop",
            os: "An operating system thread",
          },
          "main",
          "Pool threads only do the waiting. Your callback always comes back to the one thread that runs your code.",
        ),
        question(
          "q-order",
          "callback-back",
          "A timer and a finished file read are both waiting. Which runs first is decided by...",
          {
            arrival: "Whichever finished first in real time",
            phases: "The event loop's phases, not the order they arrived",
            random: "A coin flip inside libuv",
          },
          "phases",
          "Callbacks run in the loop's order — timers, pending I/O, setImmediate — not strictly in arrival order.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "blocks",
      title: "What still blocks everything",
      simpler:
        "The receptionist can juggle a hundred calls, but if you ask her to personally carry a piano upstairs, every call waits.",
      blocks: [
        text(
          "blocks-1",
          `Non-blocking I/O covers **waiting**, not **computing**. These all run on the main thread and freeze every request until they finish:

- \`JSON.parse\` on a huge request body
- \`crypto\` calls like \`pbkdf2Sync\` or \`bcrypt.hashSync\`
- A tight loop over a big array, or a regex that backtracks badly
- \`fs.readFileSync\` and friends — the sync fs API blocks the loop just like a busy loop

The fix is to move the work: \`worker_threads\` for CPU-heavy JS, the async fs/crypto APIs for I/O, or a queue and a separate process for the really heavy jobs.`,
        ),
        compare(
          "blocks-compare",
          `app.post("/upload", (req, res) => {
  const raw = fs.readFileSync(req.file.path); // every request waits here
  const hash = crypto.pbkdf2Sync(raw, salt, 100000, 64); // and here
  res.json({ ok: true });
});`,
          `app.post("/upload", async (req, res) => {
  const raw = await fs.promises.readFile(req.file.path);
  const hash = await crypto.pbkdf2(raw, salt, 100000, 64, "sha512",
    (err, key) => res.json({ ok: !err }));
});`,
          "On the left, the sync calls hold the one thread, so all other requests stall. On the right, the waits go to libuv and the thread stays free.",
        ),
        realCase(
          "blocks-case",
          "The report that melted the API",
          "A reporting endpoint parsed a 40 MB JSON export and ran a synchronous hash over it for every request. Under normal traffic it was fine.",
          "During month-end, a few users opened reports at once and every endpoint — including the health check — started timing out. The process showed low CPU but made no progress.",
          "JSON.parse and the sync hash are CPU work on the main thread. Each report blocked the loop for seconds, and every queued request waited behind it.",
          "The export moved to a worker thread with a concurrency limit, and the health check was moved to a tiny separate listener so it could never be starved again.",
        ),
        question(
          "q-cpu",
          "cpu-blocks",
          "Which of these blocks the event loop for every request?",
          {
            parse: "JSON.parse of a 200 MB buffer",
            read: "await fs.promises.readFile of the same buffer",
            socket: "An idle keep-alive socket",
          },
          "parse",
          "Parsing is CPU work on your thread. The async read waits in libuv and never blocks.",
        ),
        question(
          "q-sync-fs",
          "cpu-blocks",
          "fs.readFileSync is 'just a file read'. Why is it dangerous in a request handler?",
          {
            disk: "It is slower than the async version but otherwise the same",
            blocks: "It runs on the main thread and holds it until the disk answers, stalling every other request",
            pool: "It uses all four pool threads at once",
          },
          "blocks",
          "Sync fs never reaches libuv's waiting machinery — it blocks your only thread.",
          { difficulty: 1 },
        ),
      ],
    },
    {
      id: "scale",
      title: "When one process is not enough",
      simpler:
        "One receptionist with a phone tree can handle a lot, but when the lobby is full you open a second desk — or you hire someone just for the piano moving.",
      blocks: [
        text(
          "scale-1",
          `Two limits show up before CPU does:

- **The pool is 4 threads.** Dozens of parallel fs reads, DNS lookups or \`sharp\` image jobs queue behind each other, and unrelated requests that need the pool stall too. Raising \`UV_THREADPOOL_SIZE\` helps a little but trades memory for it.
- **CPU work has no pool.** \`worker_threads\` run JS on real threads with their own event loop; \`child_process\` runs a separate program. Both keep the main loop free.

Beyond that, \`cluster\` or running several containers spreads requests over processes — but only after the single-process bottlenecks are gone.`,
        ),
        {
          id: "scale-case",
          type: "realCase",
          title: "The uploads that starved the API",
          situation: "An avatar service resized every uploaded image with sharp and stored the result. sharp's work runs on libuv's thread pool.",
          problem: "During a marketing campaign, bursts of uploads made the whole API unresponsive — even endpoints that touched no files. Health checks failed and the orchestrator restarted pods that were actually healthy.",
          cause: "Each resize held one of the 4 pool threads for hundreds of milliseconds. Queued behind them were the fs reads and dns.lookup calls every other request needed, so the whole API waited on image work.",
          fix: "Image jobs moved to a bounded queue processed by a few worker processes. The API's own fs and DNS work kept the pool, and uploads returned 202 with a job id instead of blocking a request.",
        },
        question(
          "q-scale",
          "pool-limit",
          "A burst of image-resize jobs made unrelated API calls slow. The images did not use much main-thread CPU. What is the likely cause?",
          {
            cpu: "The main thread was busy resizing",
            pool: "The resizes held all 4 libuv pool threads, so fs and DNS work queued behind them",
            memory: "The images used too much memory",
          },
          "pool",
          "Work on the pool competes with every other pool task, even work that looks unrelated.",
          { difficulty: 2 },
        ),
        question(
          "q-worker",
          "cpu-blocks",
          "You need to hash ten thousand passwords with a CPU-heavy algorithm. Where should it run?",
          {
            main: "In the request handlers, with async/await",
            worker: "In worker threads or a queue worker, so the API's event loop stays free",
            sync: "With the *Sync crypto functions, they are faster",
          },
          "worker",
          "async/await only helps with waiting. CPU-heavy work belongs off the main thread.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Explaining why a single Node process handles many concurrent connections",
      "Choosing between async and sync fs/crypto APIs in request handlers",
      "Diagnosing stalls that appear only under load, like pool exhaustion",
      "Deciding when CPU-heavy work needs worker threads or a queue",
    ],
    avoid: [
      "Treating 'async' as parallel execution — it still runs on one thread",
      "Assuming the thread pool is unlimited or that sockets use it",
      "Expecting non-blocking I/O to help with CPU-bound work",
    ],
  },

  explain: {
    prompt: "A teammate says 'Node is single-threaded, so it can't handle real traffic.' Explain how Node serves thousands of concurrent requests, and what can still block it.",
    modelAnswer:
      "Node runs your JavaScript on one thread, but it rarely waits. When your code hits I/O — a file read, a DNS lookup, a socket — libuv hands the wait to the OS or its thread pool, and your callback comes back to the main thread through the event loop when the stack is empty. That is why one process can hold thousands of connections: the thread is busy serving, not sitting on the disk. Two things still block it. First, CPU work — JSON.parse on a huge body, sync crypto, a tight loop — runs on your only thread and freezes every request. Second, the libuv pool is only 4 threads, so bursts of fs or image work can starve unrelated requests. For those you use async APIs, worker threads, or a queue — not more async/await, which only helps with waiting.",
  },

  reviewQuestions: [
    reviewQuestion("r-one-thread", "one-thread", "What runs on Node's main JavaScript thread?", { pool: "libuv's pool threads", main: "All of your JavaScript, one thing at a time", os: "Only the event loop itself" }, "main", "Pool threads only wait on I/O. Your code always runs on the single main thread."),
    reviewQuestion("r-pool-size", "pool-limit", "What is the default size of libuv's thread pool?", { four: "4 threads", hundred: "100 threads", one: "1 thread" }, "four", "It is 4 by default, changeable with UV_THREADPOOL_SIZE."),
    reviewQuestion("r-callback", "callback-back", "Where does an fs.readFile callback run?", { pool: "On the pool thread that did the read", main: "On the main thread, queued through the event loop", sync: "Immediately, inside the readFile call" }, "main", "The pool only waits; the result comes back to your thread."),
    reviewQuestion("r-block", "cpu-blocks", "Which blocks the event loop?", { await: "await fs.promises.readFile", parse: "A long JSON.parse of a huge body", socket: "An idle open socket" }, "parse", "Parsing is CPU work on your thread. The async read and idle sockets never block."),
    reviewQuestion("r-socket", "libuv-waits", "How does Node wait on thousands of open sockets without a thread each?", { os: "The operating system watches them all and reports which are ready", pool: "Each socket gets a libuv pool thread", poll: "It polls each socket in turn with readFileSync" }, "os", "OS-level async I/O handles sockets; the 4-thread pool is for fs, DNS and some crypto."),
    reviewQuestion("r-async-parallel", "cpu-blocks", "Is async/await parallel execution?", { yes: "Yes, awaited functions run at the same time", no: "No, it interleaves waiting on one thread; CPU work still runs one piece at a time", threads: "Only inside worker threads" }, "no", "await frees the thread during waits, but every callback still runs alone on it."),
  ],

  summary: [
    "Node runs your JavaScript on one thread; it serves many requests by not waiting",
    "libuv hands fs, DNS and some crypto waits to the OS or a 4-thread pool",
    "Finished work comes back as a callback on the main thread, through the event loop",
    "Sockets are waited on by the OS, not the pool",
    "CPU-heavy code still blocks every request; move it to workers or a queue",
    "Pool exhaustion can stall unrelated requests that need fs or DNS",
  ],

  sources: [
    { label: "Node.js — The event loop, timers, and nextTick", url: "https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick" },
    { label: "Node.js — Don't block the event loop", url: "https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop" },
    { label: "libuv — Design overview", url: "https://docs.libuv.org/en/v1.x/design.html" },
    { label: "Node.js — fs docs", url: "https://nodejs.org/api/fs.html" },
    { label: "Node.js — worker_threads", url: "https://nodejs.org/api/worker_threads.html" },
  ],
};
