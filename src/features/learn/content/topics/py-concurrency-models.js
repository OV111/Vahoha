// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-concurrency-models",
  title: "Concurrency models: threads, the GIL, asyncio, processes",
  mystery: "A script spawned 8 threads to fetch 8 URLs and ran at the same speed as one thread. The CPU wasn't the bottleneck — Python itself was. What single lock made parallelism impossible?",
  minutes: 35,
  lang: "python",
  requires: ["py-iterators-generators"],

  shortAnswer:
    "CPython's GIL lets only one thread execute Python bytecode at a time, so threads don't speed up CPU-bound work — but they DO help with I/O waits. asyncio gives concurrency without threads for I/O-bound code. multiprocessing bypasses the GIL with separate interpreters for CPU-bound work.",

  ideas: [
    { id: "gil-one-at-a-time", text: "The Global Interpreter Lock allows only one thread to run Python bytecode at once per process" },
    { id: "gil-io-release", text: "The GIL is released during blocking I/O — threads still help network/disk waits" },
    { id: "gil-cpu-bound", text: "CPU-bound Python threads don't parallelize — the GIL serializes bytecode execution" },
    { id: "asyncio-single-thread", text: "asyncio runs many coroutines on ONE thread, switching at await points — no GIL issue for I/O" },
    { id: "multiprocessing-gil", text: "multiprocessing spawns separate interpreters — true parallelism, separate memory" },
    { id: "model-choice", text: "Pick by bottleneck: I/O → asyncio or threads; CPU → multiprocessing or free-threaded build" },
  ],

  misconceptions: [
    {
      id: "threads-parallel-python",
      belief: "Python threads run code in parallel like in other languages",
      correction: "CPython's GIL serializes bytecode — threads overlap only during I/O waits. For CPU work they can even be slower than sequential.",
    },
    {
      id: "gil-is-bug",
      belief: "The GIL is a design flaw that makes Python slow",
      correction: "It's a memory-management simplification (refcounting without locks) that also makes the single-threaded case fast. Workarounds exist: asyncio for I/O, multiprocessing/free-threading for CPU.",
    },
    {
      id: "asyncio-is-threads",
      belief: "asyncio is just a nicer threads API",
      correction: "asyncio is cooperative single-threaded concurrency — coroutines yield at await. No parallelism, no preemption; it scales I/O massively cheaper than threads.",
    },
  ],

  sections: [
    {
      id: "gil",
      title: "The GIL: one bytecode at a time",
      simpler:
        "The Global Interpreter Lock is a mutex inside CPython: only one thread may execute Python bytecode at once. It exists partly because refcounting (Python's memory management) isn't thread-safe.",
      blocks: [
        {
          id: "gil-1",
          type: "text",
          body: `CPython (the standard Python) has a **Global Interpreter Lock**: at most one thread runs Python bytecode per process at any instant. Consequences:\n\n- **CPU-bound threads**: no speedup — bytecode execution is serialized; threading can even hurt via context-switch overhead\n- **I/O-bound threads**: real speedup — the GIL is released while waiting on network, disk, sleep; other threads run meanwhile\n- **C extensions** can release the GIL explicitly (NumPy does) — that's why numpy 'threads' scale\n\nThe GIL doesn't affect: single-threaded code (zero cost in the common case), asyncio (one thread anyway), multiprocessing (separate interpreters, separate GILs).`,
        },
        {
          id: "gil-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import threading, time\n\ndef burn():\n    x = 0\n    for i in range(10_000_000):\n        x += i*i\n\nt = time.monotonic()\nburn()\nprint("1 thread:", time.monotonic() - t)\n\nts = [threading.Thread(target=burn) for _ in range(4)]\nt = time.monotonic()\nfor th in ts: th.start()\nfor th in ts: th.join()\nprint("4 threads:", time.monotonic() - t)\n# 4 threads ≈ same total as 1 thread × 4 — GIL serializes the work`,
        },
        {
          id: "gil-io",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import threading, urllib.request, time\n\ndef fetch(url):\n    return urllib.request.urlopen(url, timeout=10).status\n\nurls = ["https://example.com"] * 8\nt = time.monotonic()\nfor u in urls: fetch(u)          # serial: ~8 × latency\nprint("serial:", time.monotonic() - t)\n\nts = [threading.Thread(target=fetch, args=(u,)) for u in urls]\nt = time.monotonic()\nfor th in ts: th.start()\nfor th in ts: th.join()\nprint("threaded:", time.monotonic() - t)\n# much faster — GIL released during each urlopen wait`,
        },
        {
          id: "q-gil-cpu",
          type: "question",
          ideaId: "gil-cpu-bound",
          kind: "choice",
          prompt: "4 threads crunching pure-Python number crunching will be:",
          options: [
            { id: "same", text: "About as fast as 1 thread — GIL serializes bytecode" },
            { id: "four", text: "4× faster" },
            { id: "half", text: "Half as fast" },
          ],
          answerId: "same",
          why: "Only one thread executes bytecode at a time; the others wait on the GIL. Threads don't parallelize CPU-bound Python.",
          difficulty: 1,
        },
        {
          id: "q-gil-io",
          type: "question",
          ideaId: "gil-io-release",
          kind: "choice",
          prompt: "Why DO threads speed up fetching 100 URLs?",
          options: [
            { id: "release", text: "The GIL is released during blocking I/O waits" },
            { id: "parallel", text: "Threads run bytecode in parallel" },
            { id: "magic", text: "urllib releases the GIL" },
          ],
          answerId: "release",
          why: "While one thread blocks on the socket, others run — the wait time overlaps instead of serializing.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "model-choice",
      title: "Choosing the concurrency model",
      simpler:
        "Match the tool to the bottleneck: many small I/O waits → asyncio; threads for simpler I/O or C-extension waits; CPU-bound Python → multiprocessing (or the free-threaded build); avoid threads for CPU.",
      blocks: [
        {
          id: "mod-1",
          type: "text",
          body: `Decision guide:\n\n| Bottleneck | Tool | Why |\n|---|---|---|\n| Many concurrent I/O (APIs, DB) | **asyncio** | One thread, thousands of coroutines, cheapest |\n| Moderate I/O, simple code | **threading** | GIL released on I/O; easier mental model than async |\n| CPU-bound Python | **multiprocessing** | Separate interpreters = true parallelism |\n| CPU-bound numeric | **NumPy/C ext** | Releases GIL internally, or use multiprocessing |\n| Mixed | **ProcessPool + asyncio** | Split CPU to processes, I/O stays async |\n\nasyncio caveat: it only helps if the code actually awaits — a coroutine doing 10s of pure computation blocks the whole loop. And 'concurrent' ≠ 'parallel': asyncio interleaves on one core.`,
        },
        {
          id: "mod-mp",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from multiprocessing import Pool\n\ndef heavy(n):\n    return sum(i*i for i in range(n))\n\nif __name__ == "__main__":\n    with Pool(4) as p:              # 4 separate interpreters\n        print(p.map(heavy, [10**7]*4))\n# ~4× faster than threads — separate GILs, real cores`,
        },
        {
          id: "mod-free",
          type: "text",
          body: `**Free-threaded Python (3.13+, PEP 703)**: an experimental build without the GIL — threads CAN run bytecode in parallel. Still marked experimental; performance on single-threaded code is somewhat lower, and not all C extensions are thread-safe yet. Watch it, don't bet production on it yet.\n\n**subinterpreters** (PEP 734, 3.14+): multiple interpreters in one process — parallelism with less memory than multiprocessing, each with its own GIL. The middle path between threads and processes.`,
        },
        {
          id: "mod-case",
          type: "realCase",
          title: "The 'async' rewrite that changed nothing",
          situation: "A data pipeline was 'asyncified' with asyncio — wall time identical.",
          problem: "Hours of async/await ceremony bought zero speedup.",
          cause: "The bottleneck was CPU-bound parsing in pure Python. asyncio doesn't parallelize — one thread still did all the bytecode.",
          fix: "Moved parsing to multiprocessing.Pool; kept asyncio only for the I/O fetch stage. Right tool per stage.",
        },
        {
          id: "q-model",
          type: "question",
          ideaId: "model-choice",
          kind: "choice",
          prompt: "1000 concurrent DB queries, each waiting on the server. Best model?",
          options: [
            { id: "asyncio", text: "asyncio — thousands of coroutines on one thread" },
            { id: "threads", text: "1000 threads" },
            { id: "processes", text: "multiprocessing" },
          ],
          answerId: "asyncio",
          why: "I/O-bound concurrency at scale is asyncio's sweet spot — cheap coroutines, no thread overhead, no GIL issue.",
          difficulty: 2,
        },
        {
          id: "q-cpu-model",
          type: "question",
          ideaId: "multiprocessing-gil",
          kind: "choice",
          prompt: "CPU-bound pure-Python number crunching across 8 cores needs:",
          options: [
            { id: "mp", text: "multiprocessing (or free-threaded build)" },
            { id: "threads", text: "8 threads" },
            { id: "asyncio", text: "asyncio tasks" },
          ],
          answerId: "mp",
          why: "Threads and asyncio share one GIL — only separate interpreters (or the no-GIL build) parallelize bytecode.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "gil-caveats",
      title: "Threads, locks and when the GIL bites differently",
      simpler:
        "Threads still need locks for shared state — the GIL makes individual bytecodes atomic-ish but not your logic. And C extensions that release the GIL (NumPy, regex on big strings) are why 'Python is slow' has exceptions.",
      blocks: [
        {
          id: "cav-1",
          type: "text",
          body: `The GIL does NOT make your program thread-safe:\n\n\`\`\`python\ncounter = 0\ndef bump():\n    global counter\n    for _ in range(100000):\n        counter += 1        # read-add-write: NOT atomic\n\`\`\`\n\nTwo threads can interleave between the read and write — classic lost update. You still need \`threading.Lock\` for compound operations. (Single bytecodes like \`x = y\` are effectively atomic under the GIL; \`counter += 1\` is several.)\n\nAlso: the GIL is per-interpreter — embedding Python or running subinterpreters changes the picture. And PyPy/Jython don't have this exact GIL (different trade-offs).`,
        },
        {
          id: "cav-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import threading\ncounter = 0\nlock = threading.Lock()\n\ndef bump():\n    global counter\n    for _ in range(100000):\n        with lock:\n            counter += 1   # atomic under the lock\n\nthreads = [threading.Thread(target=bump) for _ in range(4)]\nfor t in threads: t.start()\nfor t in threads: t.join()\nprint(counter)   # 400000 — correct with the lock`,
        },
        {
          id: "cav-note",
          type: "text",
          body: `Rule of thumb for Python concurrency:\n\n- **I/O-bound** → asyncio (preferred) or threads\n- **CPU-bound** → multiprocessing, or move the hot loop into a C/Rust extension that releases the GIL\n- **Shared state** → locks for threads; queues/pipes for processes; immutability wherever possible\n- **Don't threads for CPU** — it feels parallel but the GIL says no\n\nThe 'Python is slow at concurrency' reputation is really 'the GIL is a trade-off' — understood, it's a feature with documented escape hatches.`,
        },
        {
          id: "q-lock",
          type: "question",
          ideaId: "gil-one-at-a-time",
          kind: "find-bug",
          prompt: "Two threads each do counter += 1 100k times. Final counter is 150k, not 200k. Why?",
          options: [
            { id: "interleave", text: "Read-modify-write interleaved — += isn't atomic" },
            { id: "gil", text: "The GIL dropped increments" },
            { id: "race", text: "Threads can't share ints" },
          ],
          answerId: "interleave",
          why: "counter += 1 is LOAD, ADD, STORE — threads interleave mid-operation. The GIL doesn't make compound ops atomic; you need a Lock.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "asyncio for high-concurrency I/O (APIs, DB, websockets)",
      "threading for moderate I/O or C-extension parallelism",
      "multiprocessing for CPU-bound pure Python",
      "Locks around any compound read-modify-write on shared state",
      "Free-threaded build experimentally for thread-parallel bytecode",
    ],
    avoid: [
      "Threads for CPU-bound Python — GIL serializes it anyway",
      "asyncio for CPU-bound work — one thread still does all bytecode",
      "Sharing mutable state across threads without locks",
      "Assuming the GIL makes code thread-safe — it doesn't",
    ],
  },

  explain: {
    prompt: "Explain the GIL's effect on threads for CPU vs I/O work, and how to choose between asyncio, threads and multiprocessing.",
    modelAnswer:
      "CPython's GIL allows only one thread to execute Python bytecode at a time per process — it exists partly because refcounting isn't thread-safe. For CPU-bound work threads give no speedup (bytecode is serialized; can even be slower); for I/O-bound work they help because the GIL is released during blocking waits. asyncio runs many coroutines cooperatively on one thread, switching at await points — ideal for thousands of concurrent I/O operations, useless for CPU-bound code since it's still one thread. multiprocessing spawns separate interpreters with separate GILs — true parallelism for CPU-bound Python at the cost of separate memory and IPC. Python 3.13's experimental free-threaded build removes the GIL entirely. Choose by bottleneck: I/O → asyncio or threads, CPU → multiprocessing/free-threading, and always lock compound operations on shared state since the GIL doesn't make logic atomic.",
  },

  reviewQuestions: [
    {
      id: "r-gil-cpu",
      ideaId: "gil-cpu-bound",
      kind: "choice",
      prompt: "Threads running pure-Python CPU work scale because:",
      options: [
        { id: "no", text: "They don't — the GIL serializes bytecode" },
        { id: "yes", text: "The GIL is released every few bytecodes" },
        { id: "partial", text: "Half the work parallelizes" },
      ],
      answerId: "no",
      why: "Bytecode execution is mutually exclusive under the GIL — threads overlap only during I/O waits.",
      difficulty: 1,
    },
    {
      id: "r-gil-io",
      ideaId: "gil-io-release",
      kind: "choice",
      prompt: "The GIL is released during:",
      options: [
        { id: "io", text: "Blocking I/O (network, disk, sleep) and some C extensions" },
        { id: "never", text: "Never" },
        { id: "always", text: "Between every bytecode" },
      ],
      answerId: "io",
      why: "Waiting on I/O doesn't need the interpreter — other threads run while one blocks.",
      difficulty: 2,
    },
    {
      id: "r-model",
      ideaId: "model-choice",
      kind: "choice",
      prompt: "Best tool for 5000 concurrent websocket connections:",
      options: [
        { id: "asyncio", text: "asyncio" },
        { id: "threads", text: "5000 threads" },
        { id: "processes", text: "multiprocessing" },
      ],
      answerId: "asyncio",
      why: "Massive I/O concurrency is asyncio's design point — cheap coroutines, one thread.",
      difficulty: 1,
    },
    {
      id: "r-lock",
      ideaId: "gil-one-at-a-time",
      kind: "choice",
      prompt: "The GIL guarantees thread safety for:",
      options: [
        { id: "nothing", text: "Nothing at the application level — compound ops still race" },
        { id: "all", text: "All operations" },
        { id: "bytecode", text: "Individual bytecodes only" },
      ],
      answerId: "nothing",
      why: "Single bytecodes are effectively atomic; your read-modify-write logic still needs locks.",
      difficulty: 2,
    },
  ],

  summary: [
    "GIL: one thread executes bytecode at a time — CPU threads don't parallelize",
    "GIL released during I/O waits — threads still help network/disk-bound work",
    "asyncio: single-threaded cooperative concurrency, ideal for massive I/O",
    "multiprocessing: separate interpreters = true CPU parallelism",
    "Free-threaded Python 3.13+ removes the GIL (experimental)",
    "The GIL doesn't make your code thread-safe — lock compound operations",
  ],

  sources: [
    { label: "Python docs: Threading — concurrency from threads", url: "https://docs.python.org/3/library/threading.html" },
    { label: "Python docs: multiprocessing — process-based parallelism", url: "https://docs.python.org/3/library/multiprocessing.html" },
    { label: "PEP 703 — Making the Global Interpreter Lock Optional", url: "https://peps.python.org/pep-0703/" },
    { label: "Real Python: An Intro to Threads and the GIL", url: "https://realpython.com/intro-to-threads-and-gil/" },
    { label: "Python docs: asyncio", url: "https://docs.python.org/3/library/asyncio.html" },
  ],
};
