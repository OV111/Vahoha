// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-asyncio-io",
  title: "Async I/O in practice: httpx and timeouts",
  mystery: "A scraper used requests inside asyncio.gather — 200 'concurrent' fetches ran one at a time anyway. The event loop was fine; the library wasn't. What property must an HTTP client have to be async?",
  minutes: 30,
  lang: "python",
  requires: ["py-asyncio-gather"],

  shortAnswer:
    "Async I/O needs async-native libraries: httpx.AsyncClient (or aiohttp) performs requests without blocking the loop — sync requests/urllib freeze it. Timeouts use asyncio.timeout() (3.11+) or asyncio.wait_for; per-request timeouts go on the client or the call.",

  ideas: [
    { id: "async-client", text: "httpx.AsyncClient is the async HTTP client — use `async with` so connections close properly" },
    { id: "sync-blocks", text: "requests/urllib are synchronous — calling them in a coroutine blocks the entire event loop" },
    { id: "client-reuse", text: "Reuse one AsyncClient per program — it pools connections; creating per-request defeats the point" },
    { id: "async-timeout", text: "asyncio.timeout(seconds) context manager cancels the block on expiry (3.11+)" },
    { id: "wait-for", text: "asyncio.wait_for(coro, t) wraps a single awaitable with a timeout — older idiom" },
    { id: "timeout-error", text: "Timeouts raise TimeoutError (asyncio.timeout) or asyncio.TimeoutError — catch deliberately" },
  ],

  misconceptions: [
    {
      id: "requests-in-async",
      belief: "requests works inside async code — it's just I/O",
      correction: "requests is synchronous/blocking — it freezes the whole event loop for the request duration. gather of 200 requests calls = 200 serial waits. Use httpx.AsyncClient.",
    },
    {
      id: "client-per-request",
      belief: "Create a new AsyncClient for each request",
      correction: "Each client opens its own connection pool — per-request clients lose keep-alive reuse and leak connections. One client per program (or dependency-injected).",
    },
    {
      id: "timeout-is-optional",
      belief: "Network calls will just return eventually",
      correction: "Without timeouts a hung peer stalls your coroutine forever — and with gather, can stall siblings. Always bound waits.",
    },
  ],

  sections: [
    {
      id: "httpx",
      title: "httpx.AsyncClient: async HTTP done right",
      simpler:
        "httpx is the requests-style library with an async twin: AsyncClient performs requests without blocking the loop, pools connections across calls, and is used with `async with` for cleanup.",
      blocks: [
        {
          id: "hx-1",
          type: "text",
          body: `Install \`httpx\` (uv add httpx). The pattern:\n\n\`\`\`python\nimport httpx\n\nasync with httpx.AsyncClient(timeout=10) as client:\n    r = await client.get("https://api.example.com/users")\n    data = r.json()\n\`\`\`\n\n- \`async with\` — enters/exits properly, closing the connection pool\n- \`await client.get/post/...\` — non-blocking; other tasks run during the wait\n- One client reused across requests — connection pooling (keep-alive) makes repeated calls fast\n- Per-request override: \`client.get(url, timeout=5)\`\n- \`client.stream()\` for large responses without loading all into memory\n\nThe trap: \`httpx.Client\` (sync) or \`requests\` inside a coroutine blocks the loop — same as time.sleep. Match the client to the context.`,
        },
        {
          id: "hx-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio, httpx\n\nasync def fetch_all(urls):\n    async with httpx.AsyncClient(timeout=10) as client:\n        tasks = [client.get(u) for u in urls]\n        responses = await asyncio.gather(*tasks)\n    return [r.json() for r in responses]\n\n# 50 urls fetched concurrently on ONE thread`,
        },
        {
          id: "hx-compare",
          type: "compare",
          wrong: `import requests, asyncio\n\nasync def fetch(u):\n    return requests.get(u).json()   # sync — blocks the loop!`,
          right: `import httpx\n\nasync def fetch(client, u):\n    r = await client.get(u)        # yields — loop stays live\n    return r.json()`,
          why: "requests.get blocks the thread for the whole request — gather can't interleave. httpx.AsyncClient awaits instead.",
        },
        {
          id: "q-async-client",
          type: "question",
          ideaId: "async-client",
          kind: "choice",
          prompt: "Why `async with httpx.AsyncClient()` instead of plain construction?",
          options: [
            { id: "cleanup", text: "It closes the connection pool on exit — no leaked connections" },
            { id: "required", text: "It's required syntax" },
            { id: "speed", text: "It's faster" },
          ],
          answerId: "cleanup",
          why: "AsyncClient is a context manager — __aexit__ closes the pool. Skipping it leaks sockets.",
          difficulty: 2,
        },
        {
          id: "q-reuse",
          type: "question",
          ideaId: "client-reuse",
          kind: "find-bug",
          prompt: "AI creates httpx.AsyncClient() inside fetch() called 1000 times. Problem?",
          options: [
            { id: "pool", text: "1000 connection pools — no keep-alive reuse, connection churn" },
            { id: "fine", text: "Nothing — it's just verbose" },
            { id: "leak", text: "SyntaxError" },
          ],
          answerId: "pool",
          why: "The client's value is its shared pool — per-call clients defeat keep-alive and can exhaust file descriptors.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "timeouts",
      title: "Timeouts: asyncio.timeout and wait_for",
      simpler:
        "A network call can hang forever — timeouts bound the wait. asyncio.timeout() (3.11+) wraps a block and cancels it on expiry; wait_for wraps a single awaitable. Both raise TimeoutError you can catch.",
      blocks: [
        {
          id: "to-1",
          type: "text",
          body: `Two timeout tools:\n\n**asyncio.timeout (3.11+, preferred)** — context manager around any block:\n\n\`\`\`python\nasync def fetch_with_deadline(client, url):\n    try:\n        async with asyncio.timeout(5):\n            return await client.get(url)\n    except TimeoutError:\n        return None\n\`\`\`\n\n**asyncio.wait_for(coro, timeout)** — wraps ONE awaitable, older idiom:\n\n\`\`\`python\ntry:\n    data = await asyncio.wait_for(fetch(url), timeout=5)\nexcept asyncio.TimeoutError:   # alias of TimeoutError in 3.11+\n    data = None\n\`\`\`\n\nOn expiry the inner coroutine is CANCELLED (CancelledError injected at its current await) — cleanup in finally blocks still runs. For libraries: httpx accepts per-request \`timeout=httpx.Timeout(5.0, connect=2.0)\` — finer control (connect vs read vs total).`,
        },
        {
          id: "to-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio, httpx\n\nasync def get_or_none(client, url):\n    try:\n        async with asyncio.timeout(3):\n            r = await client.get(url)\n            return r.status_code\n    except TimeoutError:\n        return None\n\nasync with httpx.AsyncClient() as client:\n    print(await get_or_none(client, "https://slow.example.com"))\n# prints: None after 3s instead of hanging forever`,
        },
        {
          id: "to-nuance",
          type: "text",
          body: `Timeout subtleties:\n\n- \`asyncio.timeout\` cancels at the CURRENT await point inside the block — code between awaits still runs\n- Cancellation raises \`CancelledError\` inside the coroutine; \`asyncio.timeout\` converts it to \`TimeoutError\` at the boundary IF the timeout caused it\n- Nested timeouts: the INNERMOST active timeout wins for cancellation\n- wait_for on a Task cancels the task on timeout; on a bare coroutine it wraps it\n- Don't catch bare \`Exception\` around timeouts — \`TimeoutError\`/\`asyncio.TimeoutError\` is the precise type`,
        },
        {
          id: "q-timeout-type",
          type: "question",
          ideaId: "timeout-error",
          kind: "choice",
          prompt: "asyncio.timeout(5) expires. What does the code after the block see?",
          options: [
            { id: "timeouterr", text: "TimeoutError (builtin, 3.11+)" },
            { id: "cancelled", text: "CancelledError propagates uncaught" },
            { id: "none", text: "None returned silently" },
          ],
          answerId: "timeouterr",
          why: "asyncio.timeout converts the cancellation into TimeoutError at the context boundary — catch TimeoutError (== asyncio.TimeoutError in 3.11+).",
          difficulty: 2,
        },
        {
          id: "q-waitfor",
          type: "question",
          ideaId: "wait-for",
          kind: "choice",
          prompt: "asyncio.wait_for(coro, 5) times out. What happens to coro?",
          options: [
            { id: "cancel", text: "It's cancelled — CancelledError injected at its current await" },
            { id: "detach", text: "Keeps running in background" },
            { id: "pause", text: "Paused until awaited again" },
          ],
          answerId: "cancel",
          why: "wait_for cancels the awaitable on timeout — cleanup via finally/async with still runs during cancellation.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "practice",
      title: "Putting it together: a resilient async fetcher",
      simpler:
        "The production pattern: one AsyncClient, gather for fan-out, semaphore for bounds, timeout per request, return_exceptions or TaskGroup for errors. Each piece solves a specific failure mode.",
      blocks: [
        {
          id: "pr-1",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import asyncio, httpx\n\nasync def fetch_limited(client, sem, url):\n    async with sem:                      # bound concurrency\n        try:\n            async with asyncio.timeout(8):\n                r = await client.get(url)\n                return r.status_code\n        except TimeoutError:\n            return "timeout"\n        except httpx.HTTPError as e:\n            return f"error: {e}"\n\nasync def crawl(urls, limit=10):\n    sem = asyncio.Semaphore(limit)\n    async with httpx.AsyncClient() as client:\n        return await asyncio.gather(\n            *(fetch_limited(client, sem, u) for u in urls),\n            return_exceptions=True,\n        )`,
        },
        {
          id: "pr-anatomy",
          type: "text",
          body: `Every piece earns its place:\n\n- \`AsyncClient\` — non-blocking HTTP + connection reuse\n- \`Semaphore(limit)\` — cap in-flight requests (server politeness, fd limits)\n- \`asyncio.timeout(8)\` — per-request deadline; hung peers can't stall the batch\n- \`return_exceptions=True\` — one bad URL doesn't nuke 999 good results\n- \`except\` INSIDE the task — classify errors per-URL rather than all-or-nothing\n\nVariations: swap gather for TaskGroup when partial failure should cancel siblings; add retry with backoff around the timeout block; stream large bodies with \`client.stream()\`.`,
        },
        {
          id: "pr-case",
          type: "realCase",
          title: "The health-check that hung the deploy",
          situation: "A deploy script awaited 30 service health checks with no timeout. One dead service hung the whole deploy for 45 minutes until someone killed it.",
          problem: "No deadline = unbounded wait; one bad peer stalls everything.",
          cause: "asyncio.gather without per-task timeouts — the first awaitable that never completes blocks the gather forever.",
          fix: "asyncio.timeout(10) per check + return_exceptions=True + report which services timed out. Deploys now fail fast with a clear list.",
        },
        {
          id: "q-pattern",
          type: "question",
          ideaId: "async-timeout",
          kind: "choice",
          prompt: "In the resilient fetcher, why is the try/except INSIDE fetch_limited rather than around gather?",
          options: [
            { id: "per-url", text: "So each URL's failure is classified independently — others still return" },
            { id: "style", text: "It's just cleaner" },
            { id: "required", text: "gather requires it" },
          ],
          answerId: "per-url",
          why: "Per-task error handling gives per-URL results; a gather-level catch would lose which URL failed how.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "httpx.AsyncClient with `async with` for all async HTTP",
      "One client per program/request-scope — reuse the connection pool",
      "asyncio.timeout() per operation that can hang",
      "asyncio.to_thread for sync libraries with no async version",
      "Semaphore + timeout + return_exceptions for batch fetchers",
    ],
    avoid: [
      "requests/urllib/httpx.Client (sync) inside coroutines — blocks the loop",
      "New AsyncClient per request — loses pooling, churns connections",
      "Network calls with no timeout — one hung peer stalls the batch",
      "gather without error policy — exceptions leak or kill siblings silently",
    ],
  },

  explain: {
    prompt: "Explain why sync HTTP libraries break asyncio, how AsyncClient pooling works, and the two timeout mechanisms.",
    modelAnswer:
      "requests and other synchronous HTTP clients block the calling thread for the entire request — inside a coroutine that freezes the single event-loop thread, so 'concurrent' gathers serialize into sequential waits. httpx.AsyncClient performs requests without blocking (await yields to the loop) and maintains a connection pool — reuse ONE client across requests via `async with` so keep-alive connections are shared and closed on exit. For timeouts, asyncio.timeout(seconds) (3.11+) is a context manager that cancels the enclosed block on expiry and raises TimeoutError; asyncio.wait_for(coro, t) wraps a single awaitable (older idiom). Cancellation injects CancelledError at the current await — finally blocks still run. Production fetchers combine: shared AsyncClient + Semaphore for bounded concurrency + per-request timeout + per-task error handling.",
  },

  reviewQuestions: [
    {
      id: "r-sync-blocks",
      ideaId: "sync-blocks",
      kind: "choice",
      prompt: "requests.get() inside async def fetch() gathered 100× causes:",
      options: [
        { id: "serialize", text: "Serial requests — each blocks the whole loop" },
        { id: "parallel", text: "Parallel requests" },
        { id: "warn", text: "Just a warning" },
      ],
      answerId: "serialize",
      why: "Sync I/O doesn't yield — the loop can't interleave; each call blocks everything.",
      difficulty: 1,
    },
    {
      id: "r-client-pool",
      ideaId: "client-reuse",
      kind: "choice",
      prompt: "The main benefit of reusing one AsyncClient:",
      options: [
        { id: "pool", text: "Connection pooling — keep-alive reuse across requests" },
        { id: "memory", text: "Less memory only" },
        { id: "required", text: "It's mandatory" },
      ],
      answerId: "pool",
      why: "The client owns the pool — one client = shared keep-alive connections = faster repeat calls.",
      difficulty: 2,
    },
    {
      id: "r-timeout",
      ideaId: "async-timeout",
      kind: "choice",
      prompt: "asyncio.timeout(5) around a block that awaits — on expiry it:",
      options: [
        { id: "cancel", text: "Cancels the inner await and raises TimeoutError" },
        { id: "return", text: "Returns None" },
        { id: "retry", text: "Retries the block" },
      ],
      answerId: "cancel",
      why: "The timeout cancels at the current await; the context converts it to TimeoutError.",
      difficulty: 2,
    },
    {
      id: "r-waitfor",
      ideaId: "wait-for",
      kind: "choice",
      prompt: "asyncio.wait_for vs asyncio.timeout — modern preference?",
      options: [
        { id: "timeout", text: "asyncio.timeout — it wraps blocks, not just single awaitables" },
        { id: "waitfor", text: "wait_for — it's newer" },
        { id: "same", text: "Identical" },
      ],
      answerId: "timeout",
      why: "timeout (3.11+) is a context manager covering arbitrary blocks; wait_for wraps one awaitable.",
      difficulty: 2,
    },
  ],

  summary: [
    "Sync HTTP libs (requests, urllib) block the loop — use httpx.AsyncClient",
    "One AsyncClient per scope — connection pooling needs reuse",
    "asyncio.timeout() for blocks; wait_for for single awaitables (older)",
    "Timeouts raise TimeoutError — catch it, don't catch bare Exception",
    "Bound fan-out with Semaphore; per-task try/except for per-URL results",
  ],

  sources: [
    { label: "httpx documentation — AsyncClient", url: "https://www.python-httpx.org/async/" },
    { label: "Python docs: asyncio.timeout", url: "https://docs.python.org/3/library/asyncio-task.html#asyncio.timeout" },
    { label: "Python docs: asyncio.wait_for", url: "https://docs.python.org/3/library/asyncio-task.html#asyncio.wait_for" },
    { label: "Real Python: Async IO in Python", url: "https://realpython.com/async-io-python/" },
  ],
};
