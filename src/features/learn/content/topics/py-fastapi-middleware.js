// Same shape as js-closures.js (learn_topics). Python code is shown, not run.
export default {
  topicId: "py-fastapi-middleware",
  title: "Middleware and the request lifecycle",
  mystery:
    "The API answered 500, but the browser reported a CORS error instead. The CORS middleware was installed and worked on every 4xx. The one response that never passed through it was the one that mattered. Where does middleware sit in the stack?",
  minutes: 30,
  lang: "python",
  requires: ["py-fastapi-routing-di", "cors", "api-errors"],

  shortAnswer:
    "Middleware wraps every request and response, so logging, request ids, CORS and rate limits live there once. It runs in the reverse of the order it was added: the last added is outermost. Exception handling has limits at that layer, because the server's own error handler sits outside user middleware. Use a dependency for anything that belongs to one route.",

  ideas: [
    { id: "cross-cutting", text: "Middleware handles what every request needs: logging, request ids, timing, CORS and limits" },
    { id: "order", text: "Middleware runs in the reverse of the add order; the last added sees the request first and the response last" },
    { id: "errors-bypass", text: "Some failures are handled outside user middleware, so their response misses headers added there" },
    { id: "dependency-vs-middleware", text: "A dependency knows the route and its parameters; middleware sees the raw request and every route" },
    { id: "pure-asgi", text: "BaseHTTPMiddleware is convenient but buffers and can lose context; pure ASGI middleware controls the stream" },
    { id: "cors", text: "CORS is middleware: it answers the preflight and adds the headers the browser checks" },
  ],

  misconceptions: [
    {
      id: "middleware-after",
      belief: "Middleware runs after the route handler, like a decorator on the response",
      correction:
        "Middleware wraps the handler. Code before call_next runs on the way in, and code after it runs on the way out with the response in hand.",
    },
    {
      id: "auth-middleware",
      belief: "Authentication belongs in middleware because every endpoint needs it",
      correction:
        "Most endpoints do not need it, and middleware cannot see the route's dependencies. A dependency declares auth on the routes that need it and can be overridden in tests.",
    },
    {
      id: "cors-server",
      belief: "CORS is something the client checks in a JSON response",
      correction:
        "CORS is a set of response headers. The browser reads them and blocks the page; the server decides who is allowed before the real request.",
    },
  ],

  sections: [
    {
      id: "lifecycle",
      title: "Wrapping one request",
      simpler:
        "A middleware function runs before the route, waits for it, then gets the response and can change it. Code written before call_next is the way in; code after is the way out.",
      blocks: [
        {
          id: "life-1",
          type: "text",
          body: `\`@app.middleware("http")\` registers a function that wraps the rest of the stack:

\`\`\`python
@app.middleware("http")
async def trace(request: Request, call_next):
    request.state.request_id = str(uuid4())   # on the way in
    response = await call_next(request)       # the route runs here
    response.headers["X-Request-ID"] = ...    # on the way out
    return response
\`\`\`

\`call_next\` sends the request to the next middleware or the route and returns the response. Nothing is sent to the client until your function returns, so the headers you add are part of the response.

Use it for concerns that apply to every request: a request id, timing, a log line, a security header. Keep the body short and never block. A middleware that awaits a remote service adds that latency to every route, including the health check.`,
        },
        {
          id: "life-pic",
          type: "picture",
          diagram: "http-message",
          alt: "A request with a method line, headers and a body, and a response with a status line, headers and a body.",
        },
        {
          id: "life-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import time
from uuid import uuid4

from fastapi import FastAPI, Request

app = FastAPI()

@app.middleware("http")
async def trace(request: Request, call_next):
    request.state.request_id = str(uuid4())
    start = time.perf_counter()

    response = await call_next(request)

    elapsed = (time.perf_counter() - start) * 1000
    response.headers["X-Request-ID"] = request.state.request_id
    response.headers["X-Duration-Ms"] = f"{elapsed:.1f}"
    return response`,
        },
        {
          id: "q-lifecycle",
          type: "question",
          ideaId: "cross-cutting",
          kind: "choice",
          prompt: "Where should a request id be added to every response?",
          options: [
            { id: "middleware", text: "In middleware, before and after call_next" },
            { id: "handler", text: "At the end of every route handler" },
            { id: "client", text: "In the client, from a header it invents" },
          ],
          answerId: "middleware",
          why: "One middleware covers every route, including errors, without editing each handler.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "order",
      title: "The order is the reverse of the add order",
      simpler:
        "The middleware added last is the outermost layer. It sees the request first, passes it inward, and sees the response last.",
      blocks: [
        {
          id: "order-1",
          type: "text",
          body: `\`add_middleware\` puts each new layer on the outside:

\`\`\`python
app.add_middleware(A)
app.add_middleware(B)   # B is outermost
\`\`\`

A request goes **B → A → route**, and the response comes back **A → B**. A logging middleware added last therefore writes one line before the route and one after every inner layer finished.

Two consequences:

- A timing middleware added last measures the whole stack; added first, it measures only the route.
- CORS added last covers the responses produced by the layers inside it — but not responses produced outside the user stack.

Starlette's stack has \`ServerErrorMiddleware\` at the outermost edge, then your middleware, then \`ExceptionMiddleware\` near the route. An unhandled exception escapes the inner handlers and is turned into a 500 by the outer server middleware. That 500 never passes your CORS or logging layers.`,
        },
        {
          id: "order-case",
          type: "realCase",
          title: "The 500 the browser called a CORS error",
          situation: "A frontend called an API on another origin. CORS worked for 200 and 404 responses, and the team trusted it.",
          problem: "A bug raised an unhandled exception. The browser console showed a CORS error, the real 500 never appeared, and the frontend team looked in the wrong place for a day.",
          cause: "The unhandled exception was converted to 500 by the server's outer error middleware, outside the user middleware stack. That response had no Access-Control-Allow-Origin header, so the browser hid it.",
          fix: "The route now raises HTTPException for expected failures and a handler converts unexpected ones into a logged 500 inside the stack. The team also added the header at the proxy as a second line of defence.",
        },
        {
          id: "q-order",
          type: "question",
          ideaId: "order",
          kind: "choice",
          prompt: "A is added, then B. What order does a request travel?",
          options: [
            { id: "ba", text: "B, then A, then the route" },
            { id: "ab", text: "A, then B, then the route", misconceptionId: "middleware-after" },
            { id: "random", text: "The order is not defined" },
          ],
          answerId: "ba",
          why: "Each add_middleware call wraps the existing stack, so the last one added is outermost and runs first.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "errors",
      title: "Handlers are not middleware",
      simpler:
        "Exception handlers turn an exception into a response near the route. Middleware wraps the whole exchange from further out, which changes what each one can see.",
      blocks: [
        {
          id: "err-1",
          type: "text",
          body: `An exception handler is registered for a class:

\`\`\`python
@app.exception_handler(NotFound)
async def not_found(request: Request, exc: NotFound) -> JSONResponse:
    return JSONResponse(status_code=404, content={"detail": exc.message})
\`\`\`

The most specific class wins. \`HTTPException\` has a default handler, so expected 4xx responses keep their shape unless you replace it.

Middleware and handlers answer different questions:

- A **handler** knows the exception type and turns it into the API's error shape.
- **Middleware** sees the request before any handler and the response after all of them. It can add a request id or catch a failure that escaped, but it does not know the route's dependencies.

Catch what you can name. A blanket \`except Exception\` in middleware hides bugs and logs less than the server's own 500 handler. Prefer a named handler plus the server's fallback.`,
        },
        {
          id: "err-pic",
          type: "picture",
          diagram: "error-shape",
          alt: "An error is split: the code, message and request id go to the client; the stack trace and cause go to the logs under the same request id.",
        },
        {
          id: "q-errors",
          type: "question",
          ideaId: "errors-bypass",
          kind: "choice",
          prompt: "Why can a 500 produced by the server's outer error middleware miss a header added by your CORS middleware?",
          options: [
            { id: "outside", text: "The outer handler builds the response outside your middleware, so your code never sees it" },
            { id: "cache", text: "CORS headers are removed from 5xx responses by the browser" },
            { id: "order", text: "CORS only works on GET requests" },
          ],
          answerId: "outside",
          why: "Middleware only wraps what runs inside it. A response created further out never passes through the inner layers.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "cors",
      title: "CORS is a middleware decision",
      simpler:
        "The preflight has to be answered before any route runs, so CORS belongs in middleware. FastAPI ships CORSMiddleware; you supply the exact origins.",
      blocks: [
        {
          id: "cors-1",
          type: "text",
          body: `The \`cors\` topic explains the rules the browser enforces. The job here is where they live:

\`\`\`python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://app.example.com"],
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
    allow_credentials=True,
    max_age=600,
)
\`\`\`

Two details belong to the middleware layer:

- The preflight reaches the middleware **before routing**. A route's auth dependency never runs for an \`OPTIONS\` request, so a preflight cannot require a token.
- The middleware must be outside the routes to add its headers to their responses. A response built further out, such as the server's own 500, misses them.

Keep the API's own authentication on the routes. CORS only restrains browsers.`,
        },
        {
          id: "cors-pic",
          type: "picture",
          diagram: "cors-preflight",
          alt: "The browser sends OPTIONS first. If the server allows the origin, method and headers, the real request follows.",
        },
        {
          id: "cors-term",
          type: "terminal",
          title: "Ask the API for permission",
          steps: [
            "uv run uvicorn app.main:app --port 8000",
            'curl -i -X OPTIONS http://127.0.0.1:8000/items -H "Origin: https://app.example.com" -H "Access-Control-Request-Method: POST"',
          ],
          command:
            'curl -i -X OPTIONS http://127.0.0.1:8000/items -H "Origin: https://app.example.com" -H "Access-Control-Request-Method: POST"',
          windows:
            "PowerShell maps curl to Invoke-WebRequest. Run curl.exe with the same flags, or use Git Bash.",
          expect:
            "HTTP/1.1 200 OK with access-control-allow-origin: https://app.example.com and access-control-allow-methods listing POST. An origin that is not in the list gets no allow-origin header, and the browser blocks the real request.",
        },
        {
          id: "q-cors",
          type: "question",
          ideaId: "cors",
          kind: "choice",
          prompt: "A route's auth dependency requires a bearer token. The browser sends a preflight `OPTIONS` to it with no Authorization header. What happens?",
          options: [
            { id: "middleware", text: "CORSMiddleware answers it before routing, so the dependency never runs" },
            { id: "401", text: "The dependency returns 401 and the browser shows a CORS error", misconceptionId: "cors-server" },
            { id: "route", text: "The route runs with no user attached" },
          ],
          answerId: "middleware",
          why: "The preflight is handled by middleware ahead of the router. An auth check in front of CORS would block every cross-origin request before the real call.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "pure",
      title: "BaseHTTPMiddleware and its limits",
      simpler:
        "BaseHTTPMiddleware is the easy way to write a middleware, but it wraps the response in its own stream. For streaming endpoints and context variables, a pure ASGI middleware is more predictable.",
      blocks: [
        {
          id: "pure-1",
          type: "text",
          body: `\`@app.middleware("http")\` and \`BaseHTTPMiddleware\` are convenient: you get a \`Request\` and a \`Response\`. The cost is an extra layer around the response body. It buffers and re-streams, and that has caused real problems with:

- server-sent events, which look delayed or arrive in one burst
- \`contextvars\` set inside the middleware not being visible where expected
- background tasks scheduled after the response
- exceptions and cancellation behaving differently from a plain app

A pure ASGI middleware is a class with \`__init__(self, app)\` and \`async __call__(self, scope, receive, send)\`. It sees events, not a finished response, so it can add a header when \`http.response.start\` passes and leave the body stream alone.

Use \`BaseHTTPMiddleware\` for simple logging. Reach for pure ASGI when the body streams, when a context variable must survive, or when the middleware sits in a hot path.`,
        },
        {
          id: "pure-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Timing:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_header(message):
            if message["type"] == "http.response.start":
                message["headers"].append((b"x-middleware", b"pure-asgi"))
            await send(message)

        await self.app(scope, receive, send_with_header)

app.add_middleware(Timing)`,
        },
        {
          id: "pure-case",
          type: "realCase",
          title: "The stream that arrived all at once",
          situation: "A FastAPI route streamed progress with server-sent events. A logging middleware added with @app.middleware(\"http\") read the response to add a header.",
          problem: "Clients received nothing for 30 seconds, then every event at once. The route worked when the middleware was removed.",
          cause: "BaseHTTPMiddleware buffers the response stream to inspect it, so the live events were held until the handler finished.",
          fix: "The middleware became a pure ASGI class that adds a header on http.response.start and passes the body events through untouched.",
        },
        {
          id: "q-pure",
          type: "question",
          ideaId: "pure-asgi",
          kind: "choice",
          prompt: "A route streams server-sent events and a middleware reads the whole response to add a header. What is the risk?",
          options: [
            { id: "buffer", text: "The middleware buffers the stream, so events arrive late or in a burst" },
            { id: "header", text: "The header replaces the events" },
            { id: "none", text: "No risk: middleware cannot see streaming responses" },
          ],
          answerId: "buffer",
          why: "BaseHTTPMiddleware wraps the body in its own stream. A pure ASGI middleware can change the start event and leave the body alone.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "where",
      title: "Middleware or dependency?",
      simpler:
        "If every request needs it, middleware is the right layer. If only some routes need it, or it needs the route's arguments, use a dependency.",
      blocks: [
        {
          id: "where-compare",
          type: "compare",
          wrong: `@app.middleware("http")
async def require_admin(request: Request, call_next):
    if request.url.path.startswith("/admin") and not is_admin(request):
        return JSONResponse(status_code=403, content={"detail": "Forbidden"})
    return await call_next(request)`,
          right: `def require_admin(user: CurrentUser) -> None:
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Forbidden")

@app.get("/admin/users", dependencies=[Depends(require_admin)])
async def admin_users() -> list[dict]:
    ...`,
          why: "The middleware has to parse paths by hand and runs on every route. The dependency states the rule on the routes that need it and shows up in the docs.",
        },
        {
          id: "where-1",
          type: "text",
          body: `Choose by scope:

- **Middleware** — every request, including 404s and docs: a request id, access log, security headers, CORS, a global limit.
- **Dependency** — some routes, or logic that needs the path, query or body: the current user, a role check, a database session, pagination.

A middleware cannot easily read the matched route, its parameters or its dependencies. Rebuilding that knowledge from the raw path duplicates the router and drifts.

A dependency also appears in the OpenAPI schema and can be overridden with \`app.dependency_overrides\`. A middleware has no such seam, so tests must drive it through real requests.

Both run for every request only if the middleware is registered globally. Prefer the narrow tool.`,
        },
        {
          id: "q-where",
          type: "question",
          ideaId: "dependency-vs-middleware",
          kind: "choice",
          prompt: "An admin check applies to eight routes out of forty. Where does it belong?",
          options: [
            { id: "dep", text: "A dependency on those eight routes" },
            { id: "middleware", text: "Global middleware that inspects the path", misconceptionId: "auth-middleware" },
            { id: "client", text: "The frontend, before calling the API" },
          ],
          answerId: "dep",
          why: "A dependency applies where declared, sees the route's parameters and can be overridden in tests. Path parsing in middleware duplicates the router.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Middleware for request ids, access logs, timing and security headers",
      "CORSMiddleware for a browser frontend on another origin",
      "Exception handlers for named domain errors",
      "Dependencies for auth, roles, sessions and pagination",
      "Pure ASGI middleware around streaming responses",
    ],
    avoid: [
      "Path parsing inside middleware to imitate routing",
      "A blanket except Exception that hides the real 500",
      "BaseHTTPMiddleware in front of server-sent events",
      "Relying on CORS as authentication",
    ],
  },

  explain: {
    prompt:
      "How does FastAPI middleware wrap a request, how does the add order change behaviour, and when should the same concern be a dependency instead?",
    modelAnswer:
      "Middleware is a function or class around the whole request. Code before call_next runs on the way in, the route and inner layers run inside it, and code after call_next sees the response before it is sent. The last middleware added is the outermost, so it sees the request first and the response last; a timing layer added last measures the whole stack. Some failures never reach user middleware: an unhandled exception is turned into a 500 by the server's outer error middleware, so a CORS or logging header added inside can be missing. Exception handlers near the route keep expected failures in the API's shape. Middleware fits what every request needs, such as request ids and CORS; a dependency fits rules that apply to some routes or need path parameters, and it can be overridden in tests. BaseHTTPMiddleware buffers the response, so pure ASGI middleware is safer for streaming.",
  },

  reviewQuestions: [
    {
      id: "r-order",
      ideaId: "order",
      kind: "choice",
      prompt: "Two middlewares are added: request-id first, timing second. Which one wraps the other?",
      options: [
        { id: "timing", text: "Timing wraps request-id, so timing runs first" },
        { id: "id", text: "Request-id wraps timing, because it was added first" },
        { id: "same", text: "They run concurrently" },
      ],
      answerId: "timing",
      why: "The last add_middleware call is the outermost layer and sees the request first.",
      difficulty: 2,
    },
    {
      id: "r-cors",
      ideaId: "cors",
      kind: "choice",
      prompt: "Which CORS setting combination is invalid?",
      options: [
        { id: "wild", text: "allow_credentials=True with allow_origins=[\"*\"]" },
        { id: "methods", text: "allow_methods=[\"GET\", \"POST\"]" },
        { id: "headers", text: "allow_headers=[\"Authorization\"]" },
      ],
      answerId: "wild",
      why: "Cookies and a wildcard origin cannot be combined; the browser rejects the response. List exact origins with credentials.",
      difficulty: 1,
    },
    {
      id: "r-scope",
      ideaId: "dependency-vs-middleware",
      kind: "choice",
      prompt: "Which concern fits a dependency better than middleware?",
      options: [
        { id: "role", text: "A role check on some routes" },
        { id: "id", text: "A request id on every response" },
        { id: "cors", text: "CORS preflight" },
      ],
      answerId: "role",
      why: "Role checks apply to specific routes and benefit from route parameters and test overrides.",
      difficulty: 1,
    },
  ],

  summary: [
    "Middleware wraps the request and the response, once for every route",
    "The last added middleware is outermost and sees the request first",
    "The server's outer error handler can bypass user middleware",
    "CORS is middleware that answers the preflight before the route",
    "BaseHTTPMiddleware buffers streams; pure ASGI keeps them live",
    "Use dependencies for rules that belong to specific routes",
  ],

  sources: [
    { label: "FastAPI: Middleware", url: "https://fastapi.tiangolo.com/tutorial/middleware/" },
    { label: "FastAPI: CORS", url: "https://fastapi.tiangolo.com/tutorial/cors/" },
    { label: "Starlette: Middleware", url: "https://www.starlette.io/middleware/" },
    { label: "Starlette: Exceptions", url: "https://www.starlette.io/exceptions/" },
    { label: "MDN: CORS", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS" },
  ],
};
