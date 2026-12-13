// Same shape as js-closures.js (learn_topics). The page has no Python runtime,
// so every code block is runnable: false and commands use terminal blocks.
export default {
  topicId: "py-fastapi-routing-di",
  title: "Path operations and dependency injection",
  mystery:
    "A new /users/me endpoint returned 422 for every logged-in user. The handler was correct and the token was valid. A route declared above it had already taken the request. What decides which route wins, and who owns a request's database session?",
  minutes: 35,
  lang: "python",
  requires: ["py-annotations", "http-methods", "py-asyncio-basics"],

  shortAnswer:
    "FastAPI reads the function signature: a name in the path is a path parameter, an argument with a default is a query parameter, and a Pydantic model is the body. Routes match in declaration order, so put /users/me before /users/{user_id}. Depends() gives each request its own session or user and closes it after the response; lifespan opens shared pools once per process.",

  ideas: [
    { id: "signature", text: "The signature is the contract: path names, defaults and model types decide where each value comes from" },
    { id: "route-order", text: "Routes match in declaration order, so a literal path must come before a path parameter that would swallow it" },
    { id: "per-request", text: "Depends() builds per-request resources and caches a shared dependency within the request; yield adds teardown" },
    { id: "lifespan", text: "lifespan runs once at startup and once at shutdown — pools and clients live there, not in module globals" },
    { id: "blocking", text: "One event loop runs one piece of Python at a time; a blocking call inside async def stops every request in that worker" },
    { id: "expected-errors", text: "Raise HTTPException for expected failures; validation failures are 422 before your code runs" },
  ],

  misconceptions: [
    {
      id: "validation-400",
      belief: "A request with a bad body always comes back as 400",
      correction:
        "FastAPI returns 422 for Pydantic and parameter validation, with a list of field errors. Use 400 yourself only for a semantic problem the framework cannot see.",
    },
    {
      id: "global-session",
      belief: "One module-level database session is efficient and simple",
      correction:
        "A module global is shared by every request in that worker. One request can see another's uncommitted state, and a test cannot substitute it. Use a yield dependency.",
    },
    {
      id: "async-magic",
      belief: "Marking a handler async makes blocking calls non-blocking",
      correction:
        "async def only lets the loop switch tasks at an await. requests.get or time.sleep blocks the loop itself, so every request in that worker waits.",
    },
    {
      id: "depends-cache",
      belief: "Depends() calls the dependency again for every parameter that asks for it",
      correction:
        "Within one request the result is cached. Two parameters depending on get_db get the same object, which is why one request uses one session.",
    },
  ],

  sections: [
    {
      id: "signature",
      title: "The signature is the route",
      simpler:
        "The function's arguments tell FastAPI where each value comes from. A name in the path comes from the URL, an argument with a default comes from the query string, and a model argument is the JSON body.",
      blocks: [
        {
          id: "sig-1",
          type: "text",
          body: `FastAPI reads the signature and decides where each value comes from:

- A name inside the path (\`/items/{item_id}\`) is a **path parameter**. The annotation converts it: \`int\` turns \`"7"\` into \`7\`.
- An argument with a **default** is a **query parameter** (\`?q=...&limit=10\`).
- An argument typed with a **Pydantic model** is the **request body** (JSON).
- \`Header()\`, \`Cookie()\` and \`Form()\` declare the other places a value can come from.

The same annotation is used for validation, serialization and the OpenAPI schema. There is no second place to keep in sync.

A path parameter that cannot be converted never reaches your code. \`GET /items/abc\` for \`item_id: int\` returns **422** with the field and the reason. Keep the path name and the parameter name identical; a mismatch fails at import time.`,
        },
        {
          id: "sig-pic",
          type: "picture",
          diagram: "validation-edge",
          alt: "A request reaches the validation step first; bad input goes back with field errors, and only the clean value reaches the handler.",
        },
        {
          id: "sig-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class Item(BaseModel):
    name: str
    price: float
    tax: float | None = None

@app.get("/items/{item_id}")
async def read_item(item_id: int, q: str | None = None) -> dict:
    # item_id from the path, q from the query string
    return {"item_id": item_id, "q": q}

@app.post("/items", status_code=201)
async def create_item(item: Item) -> Item:
    # the JSON body is parsed into Item first
    return item`,
        },
        {
          id: "q-signature",
          type: "question",
          ideaId: "signature",
          kind: "choice",
          prompt: "A client calls `GET /items/abc` on the route above. What happens?",
          options: [
            { id: "unprocessable", text: "422 before the handler runs: item_id is not an integer" },
            { id: "not-found", text: "404, because no route matches abc", misconceptionId: "validation-400" },
            { id: "handler", text: "The handler receives item_id as the string \"abc\"" },
          ],
          answerId: "unprocessable",
          why: "The path template matches, then the annotation tries to convert. Conversion fails, so FastAPI answers 422 with the field and reason.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "routers",
      title: "Routers and the order that wins",
      simpler:
        "Group related routes in a router and mount it with a prefix. Whichever route is written first gets the first chance to match, so a catch-all path can steal the requests meant for a named one.",
      blocks: [
        {
          id: "router-1",
          type: "text",
          body: `Split a growing app with \`APIRouter\`: one file per feature, a prefix set once, and tags for the docs.

\`\`\`python
users = APIRouter(prefix="/users", tags=["users"])
app.include_router(users)
\`\`\`

Order is the trap. Routes are checked in the order they were declared. \`/users/{user_id}\` also matches \`/users/me\`, and the \`int\` conversion then fails, so the client gets a 422 that looks like their mistake. Declare \`/users/me\` first.

The same rule applies across routers: whichever router is included first is asked first. Keep specific routes above generic ones inside the router, and a router with literal paths before one with parameters.

Trailing slashes are their own trap. If the route is \`/items/\` and the client calls \`/items\`, FastAPI answers with a **307 redirect** when \`redirect_slashes\` is on (the default). 307 preserves the method, so a POST is repeated against the target. Document one form and keep it.`,
        },
        {
          id: "router-case",
          type: "realCase",
          title: "The profile endpoint that never ran",
          situation: "A team added `GET /users/{user_id}` for admins, then `GET /users/me` for the profile page in the same router.",
          problem: "Every call to `/users/me` returned 422: \"Input should be a valid integer, unable to parse string as an integer\".",
          cause: "The generic route was declared first. It matched the word `me`, tried to read it as an id, and failed before the profile route below it was reached.",
          fix: "Literal paths go above parameter paths. The team moved `/users/me` up, added a test for it, and wrote the order rule in the router's docstring.",
        },
        {
          id: "q-order",
          type: "question",
          ideaId: "route-order",
          kind: "predict",
          prompt: "In a router, `/users/{user_id}` is declared before `/users/me`. What does `GET /users/me` return?",
          options: [
            { id: "profile", text: "The profile payload: the literal route wins" },
            { id: "422", text: "422 from the generic route, before the profile route is tried" },
            { id: "404", text: "404, because the two routes conflict" },
          ],
          answerId: "422",
          why: "Declaration order decides. The first match is the parameter route, and int conversion of \"me\" fails. No conflict error is raised.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "depends",
      title: "Depends: one resource per request",
      simpler:
        "Depends asks FastAPI to call a function and hand you its result. The same dependency asked for twice in one request is built once, and a yield dependency cleans up after the response.",
      blocks: [
        {
          id: "dep-1",
          type: "text",
          body: `\`Depends()\` calls a function for you and passes the result in. Use it for anything a request needs: a database session, the current user, settings, pagination.

- The dependency may be \`async def\` or plain \`def\`. FastAPI runs a plain one in a thread pool.
- A dependency with \`yield\` runs its setup before the handler and its teardown **after the response is sent**. That is where a session is closed, even when the handler raised.
- Inside one request the result is **cached**. Two parameters that depend on \`get_db\` receive the same object. \`Depends(get_db, use_cache=False)\` opts out.
- \`Annotated[Session, Depends(get_db)]\` gives the type a short name (\`Db = ...\`) and keeps signatures readable.
- In tests, \`app.dependency_overrides[get_db] = fake_db\` replaces it without touching the route.

Do not put the session in a module-level variable. A module global is shared by every request in that worker: another request can see uncommitted state, and a test cannot substitute it.`,
        },
        {
          id: "dep-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, FastAPI

app = FastAPI()

def get_db() -> Iterator[dict]:
    conn = {"open": True}
    try:
        yield conn
    finally:
        conn["open"] = False   # runs after the response

Db = Annotated[dict, Depends(get_db)]

def current_user(db: Db) -> dict:
    return {"id": 7, "session_open": db["open"]}

User = Annotated[dict, Depends(current_user)]

@app.get("/me")
async def me(user: User, db: Db) -> dict:
    # current_user and me ask for the same get_db: one connection
    return {"user": user, "same_connection": db["open"]}`,
        },
        {
          id: "dep-case",
          type: "realCase",
          title: "The session that leaked between users",
          situation: "A small service kept one SQLAlchemy session in a module variable and used it from every handler.",
          problem: "Under load, one user sometimes received another user's draft row. Tests passed, because they ran one request at a time.",
          cause: "The Session is a unit of work with an identity map. Every request shared the same map and the same uncommitted changes.",
          fix: "A yield dependency created a session per request and closed it after the response. Tests overrode the dependency with a session bound to a rollback transaction.",
        },
        {
          id: "q-depends",
          type: "question",
          ideaId: "per-request",
          kind: "choice",
          prompt: "`me()` asks for `Db` and calls `current_user`, which also asks for `Db`. How many connections does one request open?",
          options: [
            { id: "one", text: "One: the dependency result is cached for the request" },
            { id: "two", text: "Two: one for each parameter", misconceptionId: "depends-cache" },
            { id: "zero", text: "Zero: Depends only annotates the type" },
          ],
          answerId: "one",
          why: "FastAPI caches each dependency's result within a request. Both parameters resolve to the same object unless use_cache=False is set.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "lifespan",
      title: "Lifespan: setup once, teardown once",
      simpler:
        "Some things should happen once when the process starts, not once per request. lifespan is the pair of hooks for that: open the pool, serve for a while, close the pool.",
      blocks: [
        {
          id: "life-1",
          type: "text",
          body: `Some work belongs to the process, not the request: create a connection pool, load a model, start a background task. \`lifespan\` is the hook.

The server sends a lifespan **startup** event and waits for it to finish before accepting requests. At shutdown it sends the **shutdown** event and waits for the cleanup. If startup raises, the server refuses to serve, which is what you want for a missing database.

Reach the pool through \`request.app.state.pool\` or wrap it in a dependency. Do not create it at import time: importing a module for a test or a script would open connections as a side effect.

\`--reload\` restarts the process on every change, so a slow startup slows development. Keep heavy model loading behind a setting, or use a lighter fake in development.`,
        },
        {
          id: "life-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from contextlib import asynccontextmanager

from fastapi import FastAPI

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await create_pool()   # once per process
    yield
    await app.state.pool.close()           # after the last request

app = FastAPI(lifespan=lifespan)

@app.get("/health")
async def health(request: Request) -> dict:
    return {"pool_open": request.app.state.pool is not None}`,
        },
        {
          id: "life-term",
          type: "terminal",
          title: "Install and run the app",
          steps: ['uv add fastapi "uvicorn[standard]"', "uv run uvicorn app.main:app --reload"],
          command: "uv run uvicorn app.main:app --reload",
          expect:
            "uv installs FastAPI, Starlette and Uvicorn. Uvicorn prints 'Uvicorn running on http://127.0.0.1:8000' and 'Application startup complete.' The reloader restarts the process when a file changes.",
        },
        {
          id: "q-lifespan",
          type: "question",
          ideaId: "lifespan",
          kind: "choice",
          prompt: "When does the code after `yield` inside `lifespan` run?",
          options: [
            { id: "shutdown", text: "At shutdown, after the server stops accepting requests" },
            { id: "each", text: "After every request, like a dependency's teardown" },
            { id: "import", text: "When the module is imported" },
          ],
          answerId: "shutdown",
          why: "lifespan is process-level. The startup half runs once before serving and the shutdown half runs once at the end.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "blocking",
      title: "One loop, one piece of Python at a time",
      simpler:
        "An async handler runs on a single event loop. If it calls a slow blocking function, every other request in that worker waits with it. Use an async client or move the call to a thread.",
      blocks: [
        {
          id: "block-1",
          type: "text",
          body: `\`async def\` is not a thread. The handler runs on the event loop, and one loop runs one piece of Python at a time. A blocking call — \`requests.get\`, \`time.sleep\`, a long CPU loop — stops every request handled by that worker until it returns.

- For I/O, use an async client such as \`httpx.AsyncClient\`.
- For a blocking library you cannot replace, \`await asyncio.to_thread(fn, ...)\` moves the call to a thread.
- For CPU work, use a worker process. More async does not add cores.

A plain \`def\` handler is different: FastAPI runs it in a thread pool, so blocking code there hurts less. The pool is still small, and it is not a reason to mix blocking calls into \`async def\`.`,
        },
        {
          id: "block-compare",
          type: "compare",
          wrong: `@app.get("/rates")
async def rates():
    # blocks the whole loop until the remote server answers
    return requests.get("https://api.example.com/rates", timeout=5).json()`,
          right: `@app.get("/rates")
async def rates():
    async with httpx.AsyncClient(timeout=5) as client:
        res = await client.get("https://api.example.com/rates")
        return res.json()`,
          why: "requests is synchronous: the loop cannot switch tasks while it waits. httpx.AsyncClient awaits the socket and lets other requests run.",
        },
        {
          id: "q-blocking",
          type: "question",
          ideaId: "blocking",
          kind: "choice",
          prompt: "A handler marked `async def` calls `time.sleep(2)`. Other requests on the same worker:",
          options: [
            { id: "queued", text: "Wait about two seconds, because the loop is blocked" },
            { id: "parallel", text: "Keep running: async handlers run in parallel threads", misconceptionId: "async-magic" },
            { id: "error", text: "Fail with a loop error" },
          ],
          answerId: "queued",
          why: "time.sleep blocks the thread that runs the loop. No task can switch until it returns, so every request in that worker is delayed.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "errors",
      title: "Expected failures leave through HTTPException",
      simpler:
        "When the client asks for something that is not there, raise HTTPException with a real status. Validation already happened, so your code checks business rules, not types.",
      blocks: [
        {
          id: "err-1",
          type: "text",
          body: `Expected failures are part of the API. Raise \`HTTPException\` with a status and a message the client can show:

\`\`\`python
raise HTTPException(status_code=404, detail="Item not found")
\`\`\`

The default handler returns \`{"detail": "Item not found"}\` with that status. Add headers when the client needs them, for example \`WWW-Authenticate\` on a 401.

Validation failures are different. FastAPI catches \`RequestValidationError\` and returns **422** with a list of field errors before your function runs. Your code checks business rules — is this item visible to this user — not types.

Register a handler for your own exception class when the response shape matters:

\`\`\`python
@app.exception_handler(ItemGone)
async def item_gone(request: Request, exc: ItemGone) -> JSONResponse:
    return JSONResponse(status_code=410, content={"detail": exc.message})
\`\`\`

Never return 200 with an error object. Proxies, monitoring and the client's fetch all read the status first.`,
        },
        {
          id: "err-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from fastapi import FastAPI, HTTPException

app = FastAPI()
ITEMS = {1: {"name": "pen"}}

@app.get("/items/{item_id}")
async def read_item(item_id: int) -> dict:
    if item_id not in ITEMS:
        raise HTTPException(status_code=404, detail="Item not found")
    return ITEMS[item_id]`,
        },
        {
          id: "q-errors",
          type: "question",
          ideaId: "expected-errors",
          kind: "choice",
          prompt: "The handler looks up an id and finds no row. What should it do?",
          options: [
            { id: "raise", text: "Raise HTTPException with status 404 and a clear detail" },
            { id: "none", text: "Return None: FastAPI sends null with a 200", misconceptionId: "validation-400" },
            { id: "body", text: "Return 200 with {\"error\": \"not found\"} so clients can parse it" },
          ],
          answerId: "raise",
          why: "A missing resource is a 404. Returning 200 hides the failure from clients, proxies and monitoring, and None becomes a successful null response.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Depends for a database session, current user, settings and pagination",
      "APIRouter with a prefix and tags per feature",
      "lifespan for pools, model loading and background starts",
      "HTTPException for expected 4xx failures",
      "A literal route above a parameter route of the same shape",
    ],
    avoid: [
      "A module-level session or client shared by requests",
      "Blocking calls inside an async handler",
      "Returning 200 with an error object",
      "Creating a pool at import time or per request",
    ],
  },

  explain: {
    prompt:
      "How does FastAPI decide where a handler's arguments come from, why does route order matter, and what does a yield dependency give you that a module-level object does not?",
    modelAnswer:
      "FastAPI reads the signature. A name that appears in the path is a path parameter, an argument with a default is a query parameter, and a Pydantic model is the JSON body. That same annotation drives validation, serialization and the OpenAPI schema. Routes are matched in declaration order, so /users/{user_id} will also match /users/me and fail int conversion before the literal route is reached; the literal route must come first. Depends builds a resource per request, caches it for the duration of that request, and runs teardown after the response when the dependency yields. A module-level session is shared by every request in the worker, leaks uncommitted state and cannot be replaced in tests. Process-wide resources belong in lifespan, which runs once at startup and once at shutdown.",
  },

  reviewQuestions: [
    {
      id: "r-order",
      ideaId: "route-order",
      kind: "choice",
      prompt: "Which route declaration is safe when both `/users/me` and `/users/{user_id}` exist?",
      options: [
        { id: "literal-first", text: "`/users/me` first, then `/users/{user_id}`" },
        { id: "param-first", text: "`/users/{user_id}` first: FastAPI prefers the more specific route" },
        { id: "any", text: "Order does not matter; FastAPI scores the routes" },
      ],
      answerId: "literal-first",
      why: "Matching is in declaration order, so the literal path must be reached before the parameter route.",
      difficulty: 1,
    },
    {
      id: "r-teardown",
      ideaId: "per-request",
      kind: "choice",
      prompt: "A yield dependency opens a session. When does its code after `yield` run?",
      options: [
        { id: "after", text: "After the response is sent, even if the handler raised" },
        { id: "before", text: "Before the handler returns" },
        { id: "never", text: "Only when the process exits" },
      ],
      answerId: "after",
      why: "The teardown half runs after the response, which is why it closes the session even on an error path.",
      difficulty: 2,
    },
    {
      id: "r-lifespan",
      ideaId: "lifespan",
      kind: "choice",
      prompt: "Where should a database connection pool be created?",
      options: [
        { id: "lifespan", text: "In lifespan, once per process" },
        { id: "request", text: "In every request, so it is always fresh" },
        { id: "import", text: "At module import time" },
      ],
      answerId: "lifespan",
      why: "A pool is process-wide. lifespan creates it after startup and closes it at shutdown; per-request creation wastes connections and import-time creation runs as a side effect.",
      difficulty: 1,
    },
    {
      id: "r-blocking",
      ideaId: "blocking",
      kind: "choice",
      prompt: "An async handler must call a blocking library that has no async version. The safest fix is:",
      options: [
        { id: "thread", text: "`await asyncio.to_thread(...)` around the call" },
        { id: "sleep", text: "Add `await asyncio.sleep(0)` before the call" },
        { id: "rename", text: "Rename the handler and keep it blocking" },
      ],
      answerId: "thread",
      why: "to_thread moves the blocking call off the loop. A sleep does not make a synchronous call yield.",
      difficulty: 2,
    },
  ],

  summary: [
    "The signature decides path, query and body parameters",
    "Routes match in declaration order: literal paths before parameters",
    "Depends builds and caches per-request resources, with yield teardown",
    "lifespan opens and closes process-wide resources once",
    "Blocking code in async def stalls every request in the worker",
    "Expected failures raise HTTPException; validation is 422",
  ],

  sources: [
    { label: "FastAPI: First Steps", url: "https://fastapi.tiangolo.com/tutorial/first-steps/" },
    { label: "FastAPI: Path Parameters", url: "https://fastapi.tiangolo.com/tutorial/path-params/" },
    { label: "FastAPI: Dependencies", url: "https://fastapi.tiangolo.com/tutorial/dependencies/" },
    { label: "FastAPI: Bigger Applications", url: "https://fastapi.tiangolo.com/tutorial/bigger-applications/" },
    { label: "FastAPI: Lifespan Events", url: "https://fastapi.tiangolo.com/advanced/events/" },
    { label: "FastAPI: Handling Errors", url: "https://fastapi.tiangolo.com/tutorial/handling-errors/" },
  ],
};
