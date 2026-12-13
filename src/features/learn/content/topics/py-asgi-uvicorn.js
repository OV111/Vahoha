// Same shape as js-closures.js (learn_topics). Python code is shown, not run.
export default {
  topicId: "py-asgi-uvicorn",
  title: "ASGI and the server that runs it",
  mystery:
    "A FastAPI app worked locally and died in staging behind the team's usual Gunicorn setup. Every request returned a TypeError about missing arguments. The app was fine; the server was calling it in a language it did not speak. What contract did the deploy ignore?",
  minutes: 30,
  lang: "python",
  requires: ["py-asyncio-basics", "http-basics"],

  shortAnswer:
    "ASGI is the async interface between a server and a Python app: the server calls app(scope, receive, send) for each connection, so one process can hold many open requests. Uvicorn is a server that speaks ASGI; FastAPI is the app. Workers are separate processes with separate memory, and one blocking call stalls every request in its worker.",

  ideas: [
    { id: "asgi-callable", text: "An ASGI app is an async callable taking scope, receive and send; one coroutine can await many connections" },
    { id: "wsgi-vs-asgi", text: "WSGI is a synchronous call returning bytes; ASGI is async, streams both ways and carries WebSockets" },
    { id: "lifespan-protocol", text: "The server sends lifespan.startup before traffic and lifespan.shutdown at the end; pools belong in that window" },
    { id: "server-not-app", text: "Uvicorn is the server and FastAPI is the app; workers are separate processes, so app.state is not shared" },
    { id: "blocking-loop", text: "One worker has one event loop; blocking or CPU-heavy code in a handler delays every request it serves" },
    { id: "deploy", text: "Reload is for development, proxy headers are for a proxy, and worker count follows cores and load" },
  ],

  misconceptions: [
    {
      id: "fastapi-server",
      belief: "FastAPI is the server that listens on the port",
      correction:
        "FastAPI is an ASGI application. Uvicorn (or another ASGI server) opens the socket, parses HTTP and awaits the app. Without a server, the app does nothing.",
    },
    {
      id: "shared-state",
      belief: "All workers share app.state and module globals",
      correction:
        "Each worker is a separate process with its own memory. A counter, cache or lock in Python is per worker; shared state needs Redis, the database or another external store.",
    },
    {
      id: "async-cores",
      belief: "Async means the app uses every CPU core",
      correction:
        "One event loop runs on one core. Async gives concurrency while waiting on I/O; CPU work needs more worker processes or a job queue.",
    },
  ],

  sections: [
    {
      id: "callable",
      title: "The shape of an ASGI app",
      simpler:
        "The server calls one async function for each connection and hands it three things: what was asked, a way to receive more input, and a way to send the answer.",
      blocks: [
        {
          id: "asgi-1",
          type: "text",
          body: `An ASGI application is a callable with three arguments:

\`\`\`python
async def app(scope, receive, send):
    ...
\`\`\`

- \`scope\` is a dict describing the connection: \`type\` (\`"http"\`, \`"websocket"\` or \`"lifespan"\`), path, method, headers, client address.
- \`receive\` is an awaitable that yields events from the client, such as \`http.request\` with a chunk of the body.
- \`send\` is an awaitable that takes events to the client: \`http.response.start\` with the status and headers, then one or more \`http.response.body\` chunks.

Because both directions are awaitable, the app can read a slow upload or stream a large download without holding a thread. The server can run thousands of such coroutines on one loop.

FastAPI builds this callable for you from your routes. Knowing the shape explains what middleware and the lifespan protocol are doing.`,
        },
        {
          id: "asgi-pic",
          type: "picture",
          diagram: "http-message",
          alt: "A request with a method line, headers and a body, and a response with a status line, headers and a body.",
        },
        {
          id: "asgi-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `async def app(scope, receive, send):
    assert scope["type"] == "http"

    body = b""
    while True:
        event = await receive()
        body += event.get("body", b"")
        if not event.get("more_body", False):
            break

    await send({
        "type": "http.response.start",
        "status": 200,
        "headers": [(b"content-type", b"text/plain")],
    })
    await send({
        "type": "http.response.body",
        "body": b"hello",
    })`,
        },
        {
          id: "q-asgi",
          type: "question",
          ideaId: "asgi-callable",
          kind: "choice",
          prompt: "What does an ASGI server pass to the app for each HTTP request?",
          options: [
            { id: "three", text: "scope, receive and send" },
            { id: "environ", text: "environ and start_response" },
            { id: "request", text: "A single Request object with parsed JSON" },
          ],
          answerId: "three",
          why: "scope describes the connection, receive yields input events and send takes response events. The server never hands the app a framework object.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "wsgi",
      title: "Why WSGI cannot run it",
      simpler:
        "WSGI is the older synchronous contract: one call, one returned body. ASGI is asynchronous and can stream and stay open, which is why an ASGI app needs an ASGI server.",
      blocks: [
        {
          id: "wsgi-1",
          type: "text",
          body: `WSGI is the older Python server contract:

\`\`\`python
def app(environ, start_response):
    start_response("200 OK", [("Content-Type", "text/plain")])
    return [b"hello"]
\`\`\`

The server calls the function and iterates the returned body. One request occupies one worker thread or process until the body is finished. There is no await, no server push and no WebSocket.

ASGI changes the call shape: async, three arguments, events in both directions. That buys:

- many idle connections on one thread
- streaming requests and responses
- WebSockets and server-sent events in the same app
- middleware that can inspect and change events, not just bytes

The two are not interchangeable. A WSGI server calls \`app(environ, start_response)\`; an ASGI app wants \`(scope, receive, send)\` and must be awaited. The mismatch fails on the first request.`,
        },
        {
          id: "wsgi-case",
          type: "realCase",
          title: "The Gunicorn worker that could not call FastAPI",
          situation: "A team deployed a FastAPI service with the Gunicorn command they used for every Flask app: sync workers, one process per core.",
          problem: "The service started, then every request returned 500. The log showed a TypeError about the app callable's arguments.",
          cause: "A synchronous Gunicorn worker calls app(environ, start_response). FastAPI is an ASGI app expecting scope, receive and send, and it must be awaited.",
          fix: "They ran Uvicorn, which speaks ASGI. Gunicorn can still supervise if it uses the Uvicorn worker class, but a plain sync worker can never host an ASGI app.",
        },
        {
          id: "wsgi-compare",
          type: "compare",
          wrong: `# WSGI shape: synchronous, returns bytes
def app(environ, start_response):
    start_response("200 OK", [("Content-Type", "text/plain")])
    return [b"hello"]`,
          right: `# ASGI shape: asynchronous, sends events
async def app(scope, receive, send):
    await send({"type": "http.response.start", "status": 200, "headers": []})
    await send({"type": "http.response.body", "body": b"hello"})`,
          why: "The server decides which contract to call. An ASGI app behind a WSGI server is a type error, not a slow request.",
        },
        {
          id: "q-wsgi",
          type: "question",
          ideaId: "wsgi-vs-asgi",
          kind: "choice",
          prompt: "Why can a plain WSGI server not run a FastAPI app?",
          options: [
            { id: "contract", text: "It calls a sync two-argument function; ASGI needs an awaited three-argument call" },
            { id: "version", text: "It only supports older Python versions" },
            { id: "speed", text: "It is too slow for async code" },
          ],
          answerId: "contract",
          why: "The call shapes are different. A WSGI worker passes environ and start_response; an ASGI app expects scope, receive and send.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "lifespan",
      title: "Startup and shutdown are protocol events",
      simpler:
        "Before the server accepts traffic it asks the app to start up, and before it exits it asks the app to shut down. Connection pools belong in that window.",
      blocks: [
        {
          id: "life-1",
          type: "text",
          body: `ASGI has a third scope type, \`"lifespan"\`. The server sends:

- \`lifespan.startup\` before the socket accepts traffic. The app replies \`lifespan.startup.complete\` or \`lifespan.startup.failed\`.
- \`lifespan.shutdown\` when the server is stopping. The app replies \`lifespan.shutdown.complete\`.

FastAPI wraps this in the \`lifespan\` context manager, so the code before \`yield\` maps to startup and the code after to shutdown. The server waits for each half, which is why a failed startup refuses traffic instead of half-working.

Uvicorn prints \`Application startup complete.\` after the first half. If the pool cannot connect, startup fails and the deploy is marked failed. That is the behaviour you want for a database dependency.

Remember that \`--reload\` restarts the whole process, so startup runs on every edit. Keep it fast or load heavy things lazily in development.`,
        },
        {
          id: "life-term",
          type: "terminal",
          title: "Run the app with Uvicorn",
          steps: ['uv add "uvicorn[standard]"', "uv run uvicorn app.main:app --port 8000"],
          command: "uv run uvicorn app.main:app --port 8000",
          expect:
            "Uvicorn prints 'Uvicorn running on http://127.0.0.1:8000' and 'Application startup complete.' Requests are served by the app object named app in app/main.py.",
        },
        {
          id: "q-lifespan-protocol",
          type: "question",
          ideaId: "lifespan-protocol",
          kind: "choice",
          prompt: "Which event tells the app it may open its connection pool?",
          options: [
            { id: "startup", text: "lifespan.startup, before the server accepts traffic" },
            { id: "first", text: "The first HTTP request" },
            { id: "import", text: "Importing the module" },
          ],
          answerId: "startup",
          why: "The pool should exist before the first request. A startup failure then stops the deploy instead of breaking one route at a time.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "workers",
      title: "One worker, one process, one memory",
      simpler:
        "Workers are copies of the app, not threads. Each has its own state, so a counter in one is invisible to the others. Shared data needs a shared store.",
      blocks: [
        {
          id: "workers-1",
          type: "text",
          body: `\`uvicorn app.main:app --workers 4\` starts four worker processes. Each imports the app, builds its own \`app.state\` and runs its own event loop.

That means:

- A module-level dict, counter or lock is **per worker**. Four workers see four copies.
- A rate limiter in memory allows four times the intended rate.
- A background task started at import runs four times.
- A cache is not shared, so hit rates fall as workers are added.

Use Redis, the database or another external store for anything shared. Keep \`app.state\` for process-local things such as a connection pool or a loaded model.

\`--reload\` watches files and restarts the process; it is for development only and does not combine with multiple workers. Behind a proxy, pass \`--proxy-headers\` and \`--forwarded-allow-ips\` so \`request.client\` and scheme are real. Worker count follows cores and load: more workers for CPU-bound work, fewer when every request waits on I/O.`,
        },
        {
          id: "workers-case",
          type: "realCase",
          title: "The rate limit that multiplied by four",
          situation: "A login endpoint used an in-memory counter: 100 attempts per minute per IP, stored in a module-level dict.",
          problem: "Attackers got about 400 attempts per minute. Local tests and the single-worker dev server showed exactly 100.",
          cause: "Production ran four Uvicorn workers. Each had its own dict, so each enforced its own 100.",
          fix: "The counter moved to Redis with an atomic increment and expiry. The limit is now global, and the code no longer depends on worker count.",
        },
        {
          id: "q-workers",
          type: "question",
          ideaId: "server-not-app",
          kind: "choice",
          prompt: "A counter lives in `app.state` and Uvicorn runs four workers. What does the app count?",
          options: [
            { id: "each", text: "Each worker counts its own requests; the totals are separate" },
            { id: "one", text: "One shared total, because app.state belongs to the app", misconceptionId: "shared-state" },
            { id: "error", text: "It fails: app.state is not writable with workers" },
          ],
          answerId: "each",
          why: "Workers are separate processes. app.state is memory inside one process, so it is not shared.",
          difficulty: 2,
        },
        {
          id: "q-deploy",
          type: "question",
          ideaId: "deploy",
          kind: "choice",
          prompt: "Uvicorn sits behind a reverse proxy and logs every client as the proxy's IP with scheme http. What should the run command add?",
          options: [
            { id: "proxy", text: "--proxy-headers with --forwarded-allow-ips set to the proxy" },
            { id: "reload", text: "--reload, so the headers refresh" },
            { id: "workers", text: "More workers, so the real IP appears" },
          ],
          answerId: "proxy",
          why: "The proxy sends X-Forwarded-For and X-Forwarded-Proto. Uvicorn only trusts them when proxy headers are enabled for a known proxy address.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "blocking",
      title: "One loop per worker",
      simpler:
        "Each worker has a single event loop. While it runs blocking code, no other request in that worker can move, no matter how many arrived.",
      blocks: [
        {
          id: "block-1",
          type: "text",
          body: `Async gives **concurrency**, not parallelism. One worker is one process with one event loop, and that loop runs one piece of Python at a time. The async mechanics are in \`py-asyncio-basics\`; the consequences at server level are:

- A blocked loop stalls only the requests routed to **that worker**. The others keep serving, so the symptom is a random multi-second delay for a share of users.
- A worker process uses one core. Four workers can use four cores; async alone cannot.
- CPU-heavy work blocks a loop however it is awaited. Give it its own process or a job queue outside the web process.
- Worker count follows what the code does: more workers for CPU-bound handlers, fewer when every request waits on I/O and memory is tight. A proxy or the platform spreads connections across them.`,
        },
        {
          id: "block-term",
          type: "terminal",
          title: "Start four workers",
          steps: [
            "uv add \"uvicorn[standard]\"",
            "uv run uvicorn app.main:app --workers 4 --port 8000",
          ],
          command: "uv run uvicorn app.main:app --workers 4 --port 8000",
          expect:
            "Four 'Started server process' lines, then one 'Application startup complete.' per worker. Each worker has its own event loop and its own app.state. Stop the server and each worker runs its shutdown half.",
        },
        {
          id: "q-blocking",
          type: "question",
          ideaId: "blocking-loop",
          kind: "choice",
          prompt: "One worker serves ten concurrent requests. One handler calls `time.sleep(5)` in `async def`. The other nine:",
          options: [
            { id: "wait", text: "Wait until it returns: the loop is blocked" },
            { id: "run", text: "Keep running on the other nine cores", misconceptionId: "async-cores" },
            { id: "restart", text: "Cause the worker to restart" },
          ],
          answerId: "wait",
          why: "A worker is one process with one loop. A blocking call stops the loop, so every request in that worker waits.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Uvicorn (or another ASGI server) for every FastAPI app",
      "lifespan for pools, model loading and background starts",
      "Multiple workers for CPU-bound traffic, fewer for I/O waits",
      "Redis or the database for state shared across workers",
      "asyncio.to_thread for a blocking library inside an async handler",
    ],
    avoid: [
      "A plain WSGI worker in front of an ASGI app",
      "In-memory counters or locks that must be global",
      "--reload in production",
      "Blocking calls inside async def",
    ],
  },

  explain: {
    prompt:
      "What is ASGI, how does it differ from WSGI, and what do the lifespan protocol and worker processes change about how you run a FastAPI app?",
    modelAnswer:
      "ASGI is an async server contract. The server calls the app with scope, receive and send, and the app awaits input events and sends response events back. That lets one loop hold many idle connections, stream both ways and carry WebSockets. WSGI is the older synchronous call that returns an iterable of bytes and occupies a thread per request, so a WSGI worker cannot call an ASGI app at all. The lifespan scope is a third connection type: the server sends lifespan.startup before traffic and lifespan.shutdown at exit, and FastAPI's lifespan context manager maps the code around yield to those events, which is where pools belong. Uvicorn is the server and FastAPI is the app. Workers are separate processes with separate memory and loops, so app.state is not shared and a global counter is per worker; shared state needs Redis or the database. Within a worker, blocking code stops every request on its loop.",
  },

  reviewQuestions: [
    {
      id: "r-shape",
      ideaId: "asgi-callable",
      kind: "choice",
      prompt: "Which signature is an ASGI app?",
      options: [
        { id: "three", text: "async def app(scope, receive, send)" },
        { id: "two", text: "def app(environ, start_response)" },
        { id: "one", text: "def app(request) -> Response" },
      ],
      answerId: "three",
      why: "ASGI apps are async and take scope, receive and send.",
      difficulty: 1,
    },
    {
      id: "r-startup",
      ideaId: "lifespan-protocol",
      kind: "choice",
      prompt: "A pool is created at module import. What is the practical problem?",
      options: [
        { id: "side-effect", text: "Importing the module for tests or scripts opens connections, and startup has no control over failure" },
        { id: "slow", text: "Import is always slower than startup" },
        { id: "none", text: "Nothing: import is the recommended place" },
      ],
      answerId: "side-effect",
      why: "lifespan gives one controlled setup and teardown per process. Import-time work runs as a side effect and can fail before the server can report it.",
      difficulty: 2,
    },
    {
      id: "r-workers",
      ideaId: "server-not-app",
      kind: "choice",
      prompt: "Which value must survive across workers?",
      options: [
        { id: "redis", text: "A rate-limit counter: store it in Redis" },
        { id: "pool", text: "A connection pool: keep it in app.state" },
        { id: "model", text: "A loaded model: keep it in a module global" },
      ],
      answerId: "redis",
      why: "Counters that must be global cannot live in process memory. Pools and models are process-local and belong in lifespan.",
      difficulty: 2,
    },
  ],

  summary: [
    "An ASGI app is an async callable taking scope, receive and send",
    "WSGI is synchronous and cannot host an ASGI app",
    "lifespan.startup and lifespan.shutdown bracket the process",
    "Uvicorn is the server; FastAPI is the app",
    "Workers are separate processes: no shared app.state",
    "One loop per worker: blocking code stalls every request it serves",
  ],

  sources: [
    { label: "ASGI Specification", url: "https://asgi.readthedocs.io/en/latest/" },
    { label: "Uvicorn: Deployment", url: "https://www.uvicorn.org/deployment/" },
    { label: "FastAPI: Deployment", url: "https://fastapi.tiangolo.com/deployment/" },
    { label: "FastAPI: Lifespan Events", url: "https://fastapi.tiangolo.com/advanced/events/" },
  ],
};
