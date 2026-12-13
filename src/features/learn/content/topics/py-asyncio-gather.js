// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-asyncio-gather",
  title: "Running coroutines together: gather and TaskGroup",
  mystery: "A crawler awaited each of 500 pages one after another — 8 minutes. Wrapping the same calls in gather() cut it to 9 seconds. Same code, same awaits — what did gather actually change?",
  minutes: 30,
  lang: "python",
  requires: ["py-asyncio-basics"],

  shortAnswer:
    "asyncio.gather schedules multiple awaitables concurrently and returns their results in order. asyncio.TaskGroup (3.11+) is the structured-concurrency version: it awaits all tasks, cancels siblings on first failure, and raises ExceptionGroup if any failed.",

  ideas: [
    { id: "gather-schedules", text: "gather wraps awaitables into Tasks immediately — they interleave on the loop instead of running one-at-a-time" },
    { id: "gather-order", text: "gather returns results in ARGUMENT order, not completion order" },
    { id: "gather-return-exceptions", text: "return_exceptions=True collects failures as results instead of cancelling everything" },
    { id: "taskgroup-structured", text: "TaskGroup is structured concurrency: all tasks finish or are cancelled together; no orphaned tasks" },
    { id: "taskgroup-cancel", text: "First exception cancels all sibling tasks and raises ExceptionGroup (except* to handle)" },
    { id: "choose", text: "gather for fire-and-collect results; TaskGroup when you want guaranteed cleanup and error grouping" },
  ],

  misconceptions: [
    {
      id: "gather-is-parallel",
      belief: "gather makes coroutines run in parallel on multiple cores",
      correction: "gather schedules them on the SAME loop/thread — they interleave at awaits. Concurrent, not parallel; CPU work still serializes.",
    },
    {
      id: "gather-results-completion-order",
      belief: "gather returns results in the order tasks finish",
      correction: "Results come back in the order you PASSED the awaitables — fastest-first doesn't reorder the output list.",
    },
    {
      id: "taskgroup-no-errors",
      belief: "TaskGroup swallows task exceptions",
      correction: "Opposite — TaskGroup is strict: any task failure cancels ALL siblings and raises ExceptionGroup. You must handle it (except* or try/except).",
    },
  ],

  sections: [
    {
      id: "gather",
      title: "asyncio.gather: fan out, collect in order",
      simpler:
        "Pass several awaitables to gather and they're all scheduled at once — results come back as a list in the same order you gave them, no matter which finished first.",
      blocks: [
        {
          id: "gat-1",
          type: "text",
          body: `\`await asyncio.gather(a, b, c)\` schedules all three concurrently and returns \`[ra, rb, rc]\` in argument order:\n\n\`\`\`python\nasync def main():\n    results = await asyncio.gather(\n        fetch("/users"),\n        fetch("/orders"),\n        fetch("/products"),\n    )\n    users, orders, products = results\n\`\`\`\n\n- Accepts coroutines, Tasks, Futures — mixed\n- Results ordered by argument position, NOT completion time\n- If any awaitable raises (and return_exceptions=False, the default), gather propagates the FIRST exception — other tasks keep running in background unless cancelled\n- \`return_exceptions=True\` — failures become exception objects in the result list instead of raising; you inspect each\n- \`asyncio.as_completed\` — iterate results AS THEY FINISH (unordered) when you want earliest-first processing`,
        },
        {
          id: "gat-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio\n\nasync def fetch(name, delay):\n    await asyncio.sleep(delay)\n    return name\n\nasync def main():\n    # 'slow' finishes LAST but result order follows arguments\n    out = await asyncio.gather(\n        fetch("slow", 0.3),\n        fetch("fast", 0.05),\n    )\n    print(out)   # prints: ['slow', 'fast'] — arg order, not finish order\n\nasyncio.run(main())`,
        },
        {
          id: "gat-exc",
          type: "code",
          lang: "python",
          runnable: false,
          source: `async def main():\n    results = await asyncio.gather(\n        fetch("/ok"),\n        fetch("/fail"),\n        return_exceptions=True,      # don't blow up on one failure\n    )\n    for r in results:\n        if isinstance(r, Exception):\n            print("failed:", r)\n        else:\n            print("got:", r)`,
        },
        {
          id: "q-gather-order",
          type: "question",
          ideaId: "gather-order",
          kind: "predict",
          prompt: "gather(slow_task, fast_task) — which result comes first in the list?",
          options: [
            { id: "arg", text: "slow_task's result — argument order" },
            { id: "fast", text: "fast_task's result — finished first" },
            { id: "none", text: "None — order is random" },
          ],
          answerId: "arg",
          why: "gather preserves argument order regardless of completion order — positional mapping is the contract.",
          difficulty: 2,
        },
        {
          id: "q-gather-exc",
          type: "question",
          ideaId: "gather-return-exceptions",
          kind: "choice",
          prompt: "One of three gathered coroutines raises. Default behavior?",
          options: [
            { id: "first", text: "gather raises that exception; other tasks keep running in background" },
            { id: "all-cancel", text: "All tasks cancelled automatically" },
            { id: "collect", text: "Failures collected silently" },
          ],
          answerId: "first",
          why: "Default propagates the first exception but doesn't cancel siblings — leaked background tasks are a classic gather gotcha.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "taskgroup",
      title: "asyncio.TaskGroup: structured concurrency",
      simpler:
        "TaskGroup is gather done safely: create tasks inside the block, and the group guarantees ALL finish — or ALL get cancelled if one fails, raising one ExceptionGroup you can handle.",
      blocks: [
        {
          id: "tg-1",
          type: "text",
          body: `Python 3.11+'s \`asyncio.TaskGroup\` is the modern way to run concurrent tasks — **structured concurrency**:\n\n\`\`\`python\nasync with asyncio.TaskGroup() as tg:\n    t1 = tg.create_task(fetch(u1))\n    t2 = tg.create_task(fetch(u2))\n# on exit: all tasks done (or cancelled on failure)\n\`\`\`\n\nGuarantees gather lacks:\n\n- **No orphaned tasks** — exiting the block awaits/cancels everything; tasks can't outlive the group\n- **Failure cancels siblings** — first exception cancels all other tasks, then raises \`ExceptionGroup\` containing every failure\n- **except* handling** — \`except* ValueError\` catches matching exceptions inside the group; the rest still propagate\n\nResults: \`t1.result()\` after the block (Task objects expose .result()/.exception()).`,
        },
        {
          id: "tg-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio\n\nasync def main():\n    try:\n        async with asyncio.TaskGroup() as tg:\n            a = tg.create_task(work(1))\n            b = tg.create_task(work(2))\n    except* ValueError as eg:\n        print("value errors:", eg.exceptions)\n\n    print(a.result(), b.result())`,
        },
        {
          id: "tg-vs-gather",
          type: "compare",
          wrong: `results = await asyncio.gather(t1, t2)\n# t1 raises -> gather raises, t2 KEEPS RUNNING detached\n# (unless you cancel it yourself — easy to leak)`,
          right: `async with asyncio.TaskGroup() as tg:\n    t1 = tg.create_task(a())\n    t2 = tg.create_task(b())\n# b() fails -> t1 auto-cancelled, ExceptionGroup raised`,
          why: "gather leaves siblings running on failure; TaskGroup cancels them — no leaked tasks, errors grouped.",
        },
        {
          id: "q-taskgroup-cancel",
          type: "question",
          ideaId: "taskgroup-cancel",
          kind: "choice",
          prompt: "Inside a TaskGroup, task A raises ValueError. What happens to task B?",
          options: [
            { id: "cancel", text: "B is cancelled; an ExceptionGroup is raised after all settle" },
            { id: "continue", text: "B keeps running; only A's error propagates" },
            { id: "wait", text: "B finishes first, then the error" },
          ],
          answerId: "cancel",
          why: "Structured concurrency: failure cancels siblings — the group never leaves half-finished work running.",
          difficulty: 2,
        },
        {
          id: "q-except-star",
          type: "question",
          ideaId: "taskgroup-structured",
          kind: "choice",
          prompt: "To catch only ValueErrors from a TaskGroup while letting others propagate:",
          options: [
            { id: "star", text: "except* ValueError" },
            { id: "plain", text: "except ValueError" },
            { id: "filter", text: "Filter the ExceptionGroup manually" },
          ],
          answerId: "star",
          why: "except* matches exception TYPES inside a group — unmatched exceptions re-raise as a remaining group.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "patterns",
      title: "Patterns: bounded concurrency and error handling",
      simpler:
        "Gathering 10,000 tasks at once can exhaust memory/connections — bound it with a semaphore. And decide upfront: return_exceptions for partial results, or TaskGroup for all-or-cancelled semantics.",
      blocks: [
        {
          id: "pat-1",
          type: "text",
          body: `Real-world patterns:\n\n**Bounded concurrency** — a semaphore caps how many run at once:\n\n\`\`\`python\nsem = asyncio.Semaphore(20)\n\nasync def bounded_fetch(url):\n    async with sem:               # at most 20 in flight\n        return await fetch(url)\n\nawait asyncio.gather(*(bounded_fetch(u) for u in urls))\n\`\`\`\n\n**as_completed** — process results as they arrive:\n\n\`\`\`python\nfor coro in asyncio.as_completed(tasks):\n    result = await coro          # whichever finished next\n\`\`\`\n\n**Timeouts** — \`asyncio.wait_for(coro, timeout)\` or 3.11+ \`asyncio.timeout()\` context manager.\n\n**Error policy** — gather+return_exceptions for 'collect what works'; TaskGroup for 'all-or-nothing with cleanup'.`,
        },
        {
          id: "pat-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio\n\nasync def fetch_all(urls, limit=20):\n    sem = asyncio.Semaphore(limit)\n    async def one(u):\n        async with sem:\n            async with asyncio.timeout(10):\n                return await http_get(u)\n    return await asyncio.gather(*(one(u) for u in urls),\n                                 return_exceptions=True)`,
        },
        {
          id: "pat-case",
          type: "realCase",
          title: "The crawler that got rate-limited into ban",
          situation: "A scraper gathered 500 page fetches at once — the target site returned 429s and banned the IP.",
          problem: "Unbounded concurrency = self-DDoS.",
          cause: "gather schedules ALL coroutines immediately; politeness requires a cap.",
          fix: "asyncio.Semaphore(5) + per-request timeout + exponential backoff on 429. Concurrency is a budget, not a default.",
        },
        {
          id: "q-semaphore",
          type: "question",
          ideaId: "gather-schedules",
          kind: "choice",
          prompt: "Why bound concurrency with a semaphore?",
          options: [
            { id: "resources", text: "To cap simultaneous connections/memory — unbounded gather can exhaust them" },
            { id: "speed", text: "It makes tasks faster" },
            { id: "order", text: "It sorts results" },
          ],
          answerId: "resources",
          why: "Each in-flight task holds resources (sockets, buffers); a semaphore limits how many run concurrently.",
          difficulty: 2,
        },
        {
          id: "q-as-completed",
          type: "question",
          ideaId: "gather-order",
          kind: "choice",
          prompt: "You want to process each result the moment it finishes (not wait for all). Use:",
          options: [
            { id: "ascomp", text: "asyncio.as_completed(tasks)" },
            { id: "gather", text: "asyncio.gather" },
            { id: "wait", text: "time.sleep polling" },
          ],
          answerId: "ascomp",
          why: "as_completed yields awaitables in completion order — stream results as they land.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "gather for 'run these concurrently, give me all results in order'",
      "return_exceptions=True when partial failure is acceptable",
      "TaskGroup (3.11+) for structured concurrency — guaranteed cleanup, grouped errors",
      "Semaphore to bound simultaneous connections/memory",
      "as_completed for streaming results in finish order",
    ],
    avoid: [
      "gathering thousands unbounded — cap with Semaphore",
      "Relying on gather to cancel siblings on failure — it doesn't",
      "TaskGroup when you need independent failure isolation without cancellation",
      "Mixing gather and manual task management carelessly — pick one pattern",
    ],
  },

  explain: {
    prompt: "Explain gather's ordering and error semantics, how TaskGroup differs, and when to bound concurrency.",
    modelAnswer:
      "asyncio.gather schedules awaitables as Tasks immediately so they interleave on the loop; results return as a list in ARGUMENT order regardless of completion order. By default the first exception propagates but sibling tasks keep running (a leak risk); return_exceptions=True collects failures as values instead. asyncio.TaskGroup (3.11+) provides structured concurrency: tasks created inside the async with block are all awaited on exit, a failure cancels every sibling, and errors surface as ExceptionGroup — handle with except* or try/except. Choose gather for simple fan-out-collect, TaskGroup for guaranteed cleanup and grouped errors. Always bound concurrency with asyncio.Semaphore when fan-out could exhaust connections or memory, add timeouts, and use as_completed when you want results in finish order.",
  },

  reviewQuestions: [
    {
      id: "r-gather-order",
      ideaId: "gather-order",
      kind: "choice",
      prompt: "gather(t_slow, t_fast) result list order is:",
      options: [
        { id: "args", text: "Argument order — [slow_result, fast_result]" },
        { id: "finish", text: "Completion order — [fast, slow]" },
        { id: "random", text: "Random" },
      ],
      answerId: "args",
      why: "gather maps results positionally to the awaitables you passed.",
      difficulty: 1,
    },
    {
      id: "r-gather-leak",
      ideaId: "gather-return-exceptions",
      kind: "choice",
      prompt: "gather(a, b) where a raises — what happens to b?",
      options: [
        { id: "runs", text: "b keeps running detached — gather doesn't cancel it" },
        { id: "cancel", text: "b is cancelled" },
        { id: "wait", text: "b finishes first" },
      ],
      answerId: "runs",
      why: "Default gather propagates the exception but leaves siblings running — a classic leak.",
      difficulty: 3,
    },
    {
      id: "r-taskgroup",
      ideaId: "taskgroup-cancel",
      kind: "choice",
      prompt: "TaskGroup's key guarantee over gather:",
      options: [
        { id: "cancel", text: "Failure cancels all siblings — no orphaned tasks" },
        { id: "faster", text: "It's faster" },
        { id: "order", text: "Results come unordered" },
      ],
      answerId: "cancel",
      why: "Structured concurrency: the group owns its tasks' lifecycles — all finish or all cancel.",
      difficulty: 2,
    },
    {
      id: "r-semaphore",
      ideaId: "gather-schedules",
      kind: "choice",
      prompt: "asyncio.Semaphore(10) around fetches limits:",
      options: [
        { id: "inflight", text: "At most 10 fetches running concurrently" },
        { id: "total", text: "Total fetches to 10" },
        { id: "time", text: "Fetch duration to 10s" },
      ],
      answerId: "inflight",
      why: "Semaphore counts concurrent holders — each fetch acquires before running, releasing after.",
      difficulty: 2,
    },
  ],

  summary: [
    "gather schedules awaitables concurrently; results in argument order",
    "Default gather propagates first exception but leaks running siblings",
    "return_exceptions=True collects failures as values",
    "TaskGroup = structured concurrency: all-or-cancelled, ExceptionGroup errors",
    "Semaphore bounds in-flight work; as_completed streams finish-order results",
  ],

  sources: [
    { label: "Python docs: asyncio.gather", url: "https://docs.python.org/3/library/asyncio-task.html#asyncio.gather" },
    { label: "Python docs: asyncio.TaskGroup", url: "https://docs.python.org/3/library/asyncio-task.html#asyncio.TaskGroup" },
    { label: "PEP 654 — Exception Groups and except*", url: "https://peps.python.org/pep-0654/" },
    { label: "Real Python: Async IO in Python — gather patterns", url: "https://realpython.com/async-io-python/" },
  ],
};
