// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-asyncio-basics",
  title: "asyncio: the event loop, coroutines and tasks",
  mystery: "A script awaited asyncio.sleep(1) ten times 'in parallel' and took 10 seconds. The author swore the calls were concurrent. What was actually sequential about them?",
  minutes: 35,
  lang: "python",
  requires: ["py-concurrency-models", "py-iterators-generators"],

  shortAnswer:
    "async def makes a coroutine function; calling it returns a coroutine that does nothing until awaited or scheduled. The event loop runs ready tasks on one thread, switching at every await — concurrency for I/O without threads.",

  ideas: [
    { id: "coroutine-lazy", text: "Calling an async def returns a coroutine object — the body doesn't run until awaited/scheduled" },
    { id: "await-yields", text: "await suspends the coroutine and returns control to the event loop until the awaited operation completes" },
    { id: "loop-schedules", text: "asyncio.run() creates the event loop, schedules the main coroutine, and runs until it finishes" },
    { id: "coroutine-task-future", text: "Coroutine = the async def call; Task = scheduled coroutine on the loop; Future = low-level result placeholder" },
    { id: "single-thread", text: "Everything runs on one thread — concurrency comes from interleaving at await points, not parallelism" },
    { id: "blocking-kills", text: "A blocking call (time.sleep, sync requests) inside a coroutine freezes the whole loop" },
  ],

  misconceptions: [
    {
      id: "async-call-runs",
      belief: "Calling an async function starts it running",
      correction: "It returns a coroutine object — inert until awaited or wrapped in a Task. 'async def f(): ...' then 'f()' alone does nothing (and warns 'coroutine never awaited').",
    },
    {
      id: "asyncio-parallel",
      belief: "asyncio runs code in parallel on multiple cores",
      correction: "One thread, one loop — coroutines interleave at await points. It's concurrent, not parallel; CPU work still serializes.",
    },
    {
      id: "await-everything",
      belief: "await can wrap any function call",
      correction: "await only works on awaitables (coroutines, Tasks, Futures). time.sleep(1) isn't awaitable — it blocks the whole loop; use asyncio.sleep instead.",
    },
  ],

  sections: [
    {
      id: "coroutine-basics",
      title: "async def and await",
      simpler:
        "async def marks a function that can pause. Calling it gives you a coroutine — a frozen computation. await runs it until it pauses or finishes, letting the event loop do other work meanwhile.",
      blocks: [
        {
          id: "asy-1",
          type: "text",
          body: `The mechanics:\n\n\`\`\`python\nasync def fetch(url):\n    data = await client.get(url)   # pause here\n    return data\n\nasync def main():\n    result = await fetch("https://x")  # run fetch until done\n\`\`\`\n\n- \`async def\` defines a **coroutine function**; calling it returns a **coroutine object** — nothing runs yet\n- \`await expr\` — expr must be awaitable; suspends THIS coroutine until expr completes, returning its result\n- \`asyncio.run(main())\` — creates the event loop, schedules main(), runs until it returns\n\nA coroutine is like a generator that can also receive values — the event loop drives it. Calling \`fetch(url)\` without await produces 'RuntimeWarning: coroutine was never awaited'.`,
        },
        {
          id: "asy-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio\n\nasync def task(name, delay):\n    print(f"{name} start")\n    await asyncio.sleep(delay)      # yields control to the loop\n    print(f"{name} done")\n    return name\n\nasync def main():\n    await task("a", 0.1)\n    await task("b", 0.1)\n\nasyncio.run(main())\n# a start / a done / b start / b done — SEQUENTIAL\n# await waits for each to finish before the next line`,
        },
        {
          id: "asy-seq",
          type: "compare",
          wrong: `async def main():\n    await fetch(u1)   # 1s\n    await fetch(u2)   # 1s — total 2s`,
          right: `async def main():\n    r1, r2 = await asyncio.gather(fetch(u1), fetch(u2))\n    # both fetches interleave — total ~1s`,
          why: "await blocks THIS coroutine until done. Sequential awaits serialize; gather schedules them concurrently on the loop.",
        },
        {
          id: "q-coroutine-lazy",
          type: "question",
          ideaId: "coroutine-lazy",
          kind: "predict",
          prompt: "async def f(): print('hi')\n\nf() — what prints?",
          options: [
            { id: "nothing", text: "Nothing — coroutine created but never awaited" },
            { id: "hi", text: "hi" },
            { id: "warn", text: "hi plus RuntimeWarning" },
          ],
          answerId: "nothing",
          why: "f() returns a coroutine object; the body runs only when awaited or scheduled as a Task. (GC may later warn 'never awaited'.)",
          difficulty: 1,
        },
        {
          id: "q-await",
          type: "question",
          ideaId: "await-yields",
          kind: "choice",
          prompt: "What does await actually do?",
          options: [
            { id: "suspend", text: "Suspends the coroutine and returns control to the event loop" },
            { id: "thread", text: "Spawns a thread" },
            { id: "wait", text: "Blocks the whole program" },
          ],
          answerId: "suspend",
          why: "await yields to the loop — other ready tasks run while this one waits for its awaitable.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "objects",
      title: "Coroutine vs Task vs Future",
      simpler:
        "Coroutine is the async function's paused computation. A Task is a coroutine scheduled on the loop (starts running soon). A Future is the low-level 'result will arrive' placeholder that Tasks are built on.",
      blocks: [
        {
          id: "obj-1",
          type: "text",
          body: `The three objects, bottom to top:\n\n- **Coroutine** — what \`coro()\` returns; inert until driven\n- **Future** — a placeholder for a result that will exist later; you can await it\n- **Task** — a Future that WRAPS a coroutine and schedules it on the loop; created by \`asyncio.create_task(coro())\` or \`ensure_future\`\n\nYou almost always work with coroutines and Tasks:\n\n\`\`\`python\nasync def main():\n    t = asyncio.create_task(fetch(u))   # starts 'soon' — runs when loop gets control\n    ... do other work ...\n    data = await t                      # get its result\n\`\`\`\n\ncreate_task schedules immediately (concurrent); bare coroutine + await runs inline when reached. Task has \`.cancel()\`, \`.get_name()\`, \`.done()\`.`,
        },
        {
          id: "obj-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio\n\nasync def worker(n):\n    await asyncio.sleep(0.05 * n)\n    return n * 10\n\nasync def main():\n    t1 = asyncio.create_task(worker(1))\n    t2 = asyncio.create_task(worker(2))\n    print(await t1, await t2)   # both run concurrently\n\nasyncio.run(main())`,
        },
        {
          id: "obj-future",
          type: "text",
          body: `Futures matter when you need to await something that ISN'T a coroutine:\n\n- \`asyncio.Future()\` — set its result manually from callback-style code (bridging callbacks into async)\n- \`loop.run_in_executor()\` returns a Future wrapping a thread-pool call\n- Task IS-A Future — every Task is awaitable\n\nRule: coroutines for async defs, Tasks to schedule them concurrently, Futures only when interfacing with non-coroutine async sources. You rarely construct Future directly.`,
        },
        {
          id: "q-task-vs-coro",
          type: "question",
          ideaId: "coroutine-task-future",
          kind: "choice",
          prompt: "To run fetch(u1) and fetch(u2) concurrently inside main():",
          options: [
            { id: "tasks", text: "create_task both, then await them" },
            { id: "await", text: "await them one after another" },
            { id: "call", text: "Just call them" },
          ],
          answerId: "tasks",
          why: "Bare coroutines awaited sequentially serialize; Tasks schedule on the loop so they interleave.",
          difficulty: 2,
        },
        {
          id: "q-future",
          type: "question",
          ideaId: "coroutine-task-future",
          kind: "choice",
          prompt: "A Task is best described as:",
          options: [
            { id: "sched", text: "A coroutine scheduled on the event loop (and a Future)" },
            { id: "thread", text: "A thread" },
            { id: "coro", text: "The same thing as a coroutine" },
          ],
          answerId: "sched",
          why: "Task wraps a coroutine and drives it on the loop — it IS a Future subclass that schedules work.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "loop-blocking",
      title: "The event loop and its enemies",
      simpler:
        "One thread runs everything — so anything that blocks (sync I/O, CPU work, time.sleep) freezes ALL coroutines, not just itself. The loop only switches at await points.",
      blocks: [
        {
          id: "loop-1",
          type: "text",
          body: `The event loop is a scheduler on ONE thread: it keeps a queue of ready Tasks, runs each until it hits an await, then moves to the next. Consequences:\n\n- **Cooperative**: coroutines yield only at await — a coroutine that never awaits runs to completion and starves others\n- **Blocking calls freeze everything**: \`time.sleep(5)\`, synchronous \`requests.get\`, heavy CPU — the loop can't switch during them\n- **Fixes**: \`asyncio.sleep\` for delays, async libraries (httpx, aiofiles, asyncpg) for I/O, \`run_in_executor\` / \`asyncio.to_thread\` for blocking calls or CPU work\n\nDiagnose a 'hung' async program: if all tasks stall together, something is blocking the loop thread.`,
        },
        {
          id: "loop-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio, time\n\nasync def bad():\n    time.sleep(1)          # BLOCKS the whole loop!\n    await asyncio.sleep(0)\n\nasync def good():\n    await asyncio.sleep(1)  # yields — loop stays responsive\n\nasync def main():\n    await asyncio.gather(bad(), good(), heartbeat())\n\nasync def heartbeat():\n    while True:\n        print("tick")\n        await asyncio.sleep(0.2)\n# during bad()'s time.sleep, heartbeat freezes too`,
        },
        {
          id: "loop-fix",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio\n\nasync def main():\n    # run blocking/CPU work off the loop thread\n    result = await asyncio.to_thread(cpu_bound_fn, arg)\n    # or: loop.run_in_executor(None, cpu_bound_fn, arg)\n    return result`,
        },
        {
          id: "q-blocking",
          type: "question",
          ideaId: "blocking-kills",
          kind: "find-bug",
          prompt: "AI used time.sleep(2) inside a coroutine handling 100 connections. What happens?",
          options: [
            { id: "freeze", text: "All 100 connections freeze for 2s — the loop can't switch" },
            { id: "one", text: "Only that coroutine pauses" },
            { id: "parallel", text: "It runs in parallel" },
          ],
          answerId: "freeze",
          why: "time.sleep blocks the thread — the single loop thread can't run any other task meanwhile. asyncio.sleep yields instead.",
          difficulty: 2,
        },
        {
          id: "q-to-thread",
          type: "question",
          ideaId: "blocking-kills",
          kind: "choice",
          prompt: "You must call a sync library with no async version inside a coroutine. Options?",
          options: [
            { id: "executor", text: "asyncio.to_thread() or run_in_executor" },
            { id: "await", text: "await the sync function" },
            { id: "ignore", text: "Call it directly — it's fine" },
          ],
          answerId: "executor",
          why: "Offload blocking work to a thread so the loop stays responsive — await asyncio.to_thread(fn, args).",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "asyncio.run() as the entry point for async programs",
      "create_task to run coroutines concurrently on the loop",
      "await asyncio.sleep / async I/O libraries — never time.sleep or sync requests in coroutines",
      "asyncio.to_thread / run_in_executor for blocking calls and CPU work",
      "Understand coroutine vs Task vs Future before reaching for gather/TaskGroup",
    ],
    avoid: [
      "Calling async functions without await — creates dead coroutines",
      "Blocking I/O inside coroutines — freezes every task",
      "Expecting parallelism — asyncio is concurrent, not parallel",
      "Mixing sync and async carelessly — pick async libraries or bridge explicitly",
    ],
  },

  explain: {
    prompt: "Explain what calling an async def returns, what await does, the coroutine/Task/Future hierarchy, and why blocking calls freeze the loop.",
    modelAnswer:
      "async def defines a coroutine function; calling it returns an inert coroutine object that only runs when awaited or scheduled — never on its own. await suspends the current coroutine and yields control to the event loop until the awaited coroutine/Task/Future completes. A Task is a coroutine scheduled on the loop (a Future subclass); create_task starts it 'soon' so multiple tasks interleave. The event loop is a single-threaded scheduler running ready tasks until each hits an await — so any blocking call (time.sleep, sync HTTP, CPU work) freezes ALL coroutines, not just its own. Use asyncio.sleep, async libraries, or asyncio.to_thread/run_in_executor to keep the loop responsive. asyncio gives concurrency (interleaving), never parallelism.",
  },

  reviewQuestions: [
    {
      id: "r-coro-lazy",
      ideaId: "coroutine-lazy",
      kind: "choice",
      prompt: "coro = fetch(url) inside async def, then 'await other()' — fetch never runs because:",
      options: [
        { id: "inert", text: "coro is an unawaited coroutine object — it must be awaited or tasked" },
        { id: "order", text: "It runs after other()" },
        { id: "auto", text: "It runs automatically" },
      ],
      answerId: "inert",
      why: "Coroutines are inert until driven — creating without awaiting/scheduling does nothing.",
      difficulty: 2,
    },
    {
      id: "r-await",
      ideaId: "await-yields",
      kind: "choice",
      prompt: "await coro() inside a coroutine:",
      options: [
        { id: "yield", text: "Runs coro() until it finishes or hits its own await, yielding to the loop meanwhile" },
        { id: "block", text: "Blocks the thread until done" },
        { id: "thread", text: "Runs it on a new thread" },
      ],
      answerId: "yield",
      why: "await drives the coroutine on the same loop — control returns to the scheduler at each inner await.",
      difficulty: 1,
    },
    {
      id: "r-task",
      ideaId: "coroutine-task-future",
      kind: "choice",
      prompt: "asyncio.create_task(coro()) does what that bare coro() doesn't?",
      options: [
        { id: "schedule", text: "Schedules it on the loop so it runs concurrently with other tasks" },
        { id: "await", text: "Awaits it immediately" },
        { id: "thread", text: "Runs it on a thread" },
      ],
      answerId: "schedule",
      why: "create_task wraps the coroutine in a Task and queues it — it starts at the next loop opportunity, concurrently.",
      difficulty: 2,
    },
    {
      id: "r-block",
      ideaId: "blocking-kills",
      kind: "choice",
      prompt: "A sync requests.get() inside a coroutine will:",
      options: [
        { id: "freeze", text: "Block the event loop thread — all tasks stall" },
        { id: "fine", text: "Run fine — it's just I/O" },
        { id: "warn", text: "Warn but continue" },
      ],
      answerId: "freeze",
      why: "Sync I/O doesn't yield to the loop — use httpx.AsyncClient or run_in_executor.",
      difficulty: 1,
    },
  ],

  summary: [
    "async def → coroutine function; calling it returns an inert coroutine",
    "await suspends and yields to the event loop; only awaitables allowed",
    "Task = scheduled coroutine (a Future); create_task for concurrency",
    "One thread, cooperative scheduling at await points — concurrent not parallel",
    "Blocking calls freeze the whole loop — use asyncio.sleep/async libs/to_thread",
  ],

  sources: [
    { label: "Python docs: asyncio — asynchronous I/O", url: "https://docs.python.org/3/library/asyncio.html" },
    { label: "Python docs: Coroutine objects", url: "https://docs.python.org/3/library/types.html#coroutine-objects" },
    { label: "Real Python: Async IO in Python", url: "https://realpython.com/async-io-python/" },
    { label: "Python docs: asyncio.create_task", url: "https://docs.python.org/3/library/asyncio-task.html#asyncio.create_task" },
  ],
};
