// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-decorators",
  title: "Decorators: syntax, mechanics, factories, stacking",
  mystery: "@login_required sits one line above a view and suddenly it checks auth — no call site changed, no inheritance, no metaclass. What actually ran, and in what order?",
  minutes: 35,
  lang: "python",
  requires: ["py-closures", "py-function-args"],

  shortAnswer:
    "@dec above a def is sugar for f = dec(f) — the decorator receives the function and returns a replacement. functools.wraps copies __name__/__doc__ so the wrapper looks like the original. Decorator factories are decorators that take arguments: @dec(arg) returns the actual decorator. Stacked decorators apply bottom-up.",

  ideas: [
    { id: "sugar", text: "@dec\ndef f() is exactly f = dec(f) — decoration happens at def time, once" },
    { id: "wrapper-closure", text: "The decorator returns a wrapper function that closes over the original — calls go through the wrapper" },
    { id: "wraps", text: "functools.wraps(fn) copies __name__, __doc__, __module__, __dict__ onto the wrapper — without it help() and tracebacks show 'wrapper'" },
    { id: "factory-args", text: "@dec(arg) means dec(arg) returns a decorator which is then applied to f — two calls, not one" },
    { id: "stack-order", text: "Stacked decorators apply bottom-up: the closest decorator to def wraps first, its result is passed upward" },
    { id: "call-original", text: "A wrapper must call the wrapped function (usually *args, **kwargs) or the behavior is replaced, not extended" },
  ],

  misconceptions: [
    {
      id: "decorator-runs-per-call",
      belief: "The decorator body runs every time the decorated function is called",
      correction: "dec(f) runs ONCE at def time. What runs per call is the wrapper it returned. If you put logic in dec's body expecting it per-call, it already ran.",
    },
    {
      id: "wrapper-is-f",
      belief: "The decorated name still points at the original function",
      correction: "f is REBOUND to whatever dec returned — usually a different function object. The original is only reachable inside the wrapper's closure (or via __wrapped__).",
    },
    {
      id: "stack-top-first",
      belief: "Top decorator in a stack wraps first",
      correction: "Decorators apply bottom-up: @a over @b over def f means f = a(b(f)) — b wraps f first, then a wraps that result.",
    },
  ],

  sections: [
    {
      id: "mechanics",
      title: "What @ actually does",
      simpler:
        "@name above a def is just assignment syntax: the function is defined, passed to name(), and the result replaces the name. Everything else is ordinary Python.",
      blocks: [
        {
          id: "mech-1",
          type: "text",
          body: `These are identical:\n\n\`\`\`python\n@timer\ndef work():\n    ...\n\`\`\`\n\n\`\`\`python\ndef work():\n    ...\nwork = timer(work)\n\`\`\`\n\nThe decorator runs at DEF time, not call time. \`timer\` receives the function object and must return a callable — conventionally a wrapper that does something, calls the original, returns its result.\n\nThe classic shape:\n\n\`\`\`python\ndef timer(fn):\n    @wraps(fn)\n    def wrapper(*args, **kwargs):\n        start = time.monotonic()\n        result = fn(*args, **kwargs)   # call the original\n        print(time.monotonic() - start)\n        return result\n    return wrapper\n\`\`\`\n\nEvery call to \`work()\` now goes through \`wrapper\`, which calls \`fn\` — the original, kept alive in the closure.`,
        },
        {
          id: "mech-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from functools import wraps
import time

def timer(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        t = time.monotonic()
        result = fn(*args, **kwargs)
        print(f"{fn.__name__}: {time.monotonic()-t:.3f}s")
        return result
    return wrapper

@timer
def slow():
    time.sleep(0.01)

slow()   # prints: slow: 0.010s — the wrapper logged it`,
        },
        {
          id: "mech-no-call",
          type: "compare",
          wrong: `def bad(fn):
    def wrapper(*a, **k):
        print("called")
        # forgot fn(*a, **k) — original never runs
    return wrapper`,
          right: `def good(fn):
    def wrapper(*a, **k):
        print("before")
        result = fn(*a, **k)   # original still runs
        print("after")
        return result
    return wrapper`,
          why: "A decorator replaces the function with its return value. If the wrapper never calls fn, the original behavior is gone — you're not decorating, you're substituting.",
        },
        {
          id: "q-when-runs",
          type: "question",
          ideaId: "sugar",
          kind: "choice",
          prompt: "When does the body of `def timer(fn)` (the outer function) execute?",
          options: [
            { id: "def-time", text: "Once, when the @timer line is reached at def time" },
            { id: "call-time", text: "Every time the decorated function is called" },
            { id: "import", text: "At module import only" },
          ],
          answerId: "def-time",
          why: "dec(f) is evaluated once when the def statement executes. Per-call work lives in the wrapper it returns.",
          difficulty: 1,
        },
        {
          id: "q-rebind",
          type: "question",
          ideaId: "call-original",
          kind: "find-bug",
          prompt: "AI's decorator logs 'called' but the function's return value never reaches the caller. What's missing?",
          code: `def logged(fn):
    def wrapper(*a, **k):
        print("called")
        fn(*a, **k)
    return wrapper`,
          options: [
            { id: "noreturn", text: "wrapper doesn't return fn's result" },
            { id: "nowraps", text: "Missing @wraps" },
            { id: "args", text: "*a/**k are wrong" },
          ],
          answerId: "noreturn",
          why: "fn(*a, **k) runs but its result is discarded — wrapper returns None. Always `return fn(*args, **kwargs)`.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "wraps",
      title: "functools.wraps: keeping the name tag on",
      simpler:
        "Without @wraps, every decorated function reports __name__='wrapper' — help() lies, tracebacks point nowhere, and introspection tools break. wraps copies the metadata across in one line.",
      blocks: [
        {
          id: "wrap-1",
          type: "text",
          body: `A plain wrapper hides the original:\n\n\`\`\`python\ndef logged(fn):\n    def wrapper(*a, **k):\n        return fn(*a, **k)\n    return wrapper\n\n@logged\ndef fetch_user(): ...\n\nfetch_user.__name__   # 'wrapper' — NOT 'fetch_user'\nfetch_user.__doc__    # None\nfetch_user.__wrapped__  # AttributeError\n\`\`\`\n\n\`functools.wraps(fn)\` applied to the wrapper copies \`__module__\`, \`__name__\`, \`__qualname__\`, \`__doc__\`, \`__dict__\` and sets \`__wrapped__ = fn\`. One decorator line fixes identity, docs and introspection.\n\nIt matters beyond politeness: pytest fixtures, click commands, FastAPI routes and Sphinx autodoc all read \`__name__\`/\`__doc__\`.`,
        },
        {
          id: "wrap-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from functools import wraps

def logged(fn):
    @wraps(fn)
    def wrapper(*a, **k):
        print(f"-> {fn.__name__}")
        return fn(*a, **k)
    return wrapper

@logged
def fetch_user(uid):
    """Load a user by id."""
    return {"id": uid}

print(fetch_user.__name__)   # prints: fetch_user
print(fetch_user.__doc__)    # prints: Load a user by id.
help(fetch_user)             # shows the real signature via __wrapped__`,
        },
        {
          id: "wrap-why",
          type: "realCase",
          title: "The API docs that listed 'wrapper' 40 times",
          situation: "A FastAPI app decorated every route with @measure_time. OpenAPI docs showed all endpoints named 'wrapper' with no docstrings.",
          problem: "Generated docs were useless — 40 identical 'wrapper' operations.",
          cause: "FastAPI reads __name__ and __doc__ for operation ids and descriptions; the wrapper hid both.",
          fix: "Add @wraps(fn) inside the decorator. Docs regenerated with real names and docstrings — one line.",
        },
        {
          id: "q-wraps",
          type: "question",
          ideaId: "wraps",
          kind: "choice",
          prompt: "What does @wraps(fn) copy onto the wrapper?",
          options: [
            { id: "meta", text: "__name__, __doc__, __module__, __dict__, and sets __wrapped__" },
            { id: "code", text: "The function's bytecode" },
            { id: "sig", text: "Only the signature" },
          ],
          answerId: "meta",
          why: "wraps copies metadata attributes and sets __wrapped__ so inspect.signature can see through to the original.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "factories-stacking",
      title: "Decorator factories and stacking",
      simpler:
        "@dec(arg) is two steps: dec(arg) returns a decorator, which then wraps f. Stacked decorators nest like parentheses — the bottom one touches f first, and calls unwind top-down.",
      blocks: [
        {
          id: "fac-1",
          type: "text",
          body: `Decorators with arguments need an extra layer — the outer call produces the decorator:\n\n\`\`\`python\ndef repeat(times):          # called with the ARG first\n    def decorator(fn):      # this is the actual decorator\n        @wraps(fn)\n        def wrapper(*a, **k):\n            for _ in range(times):\n                result = fn(*a, **k)\n            return result\n        return wrapper\n    return decorator\n\n@repeat(3)\ndef greet(): print("hi")\n\`\`\`\n\n\`@repeat(3)\` = \`repeat(3)(greet)\` — the outer function's params are the decorator's config; the middle function receives f.\n\n**Stacking** applies bottom-up:\n\n\`\`\`python\n@a\n@b\n@c\ndef f(): ...\n\`\`\`\n\nis \`f = a(b(c(f)))\`. Call order: a's wrapper runs first (outermost), then b's, then c's, then f — setup top-down, teardown bottom-up.`,
        },
        {
          id: "fac-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def trace(label):
    def deco(fn):
        @wraps(fn)
        def wrapper(*a, **k):
            print(f"{label} enter")
            r = fn(*a, **k)
            print(f"{label} exit")
            return r
        return wrapper
    return deco

@trace("auth")
@trace("db")
def save():
    print("saving")

save()
# auth enter
# db enter
# saving
# db exit
# auth exit`,
        },
        {
          id: "fac-case",
          type: "realCase",
          title: "The retry that retried the logging too",
          situation: "@retry(3) was stacked ABOVE @log_call. Failed API calls logged three times per attempt — 9 log lines for 3 tries.",
          problem: "Logs suggested 9 calls; only 3 happened. On-call wasted an hour 'fixing' phantom calls.",
          cause: "Order matters: @retry outside @log means each retry re-enters the logging wrapper. @log outside @retry logs once per logical call.",
          fix: "Decide which side each decorator belongs on: logging usually outermost (one entry per call), retry innermost (retries the raw call).",
        },
        {
          id: "q-stack-order",
          type: "question",
          ideaId: "stack-order",
          kind: "predict",
          prompt: "@a\n@b\ndef f(): print('f')\n\nWhat prints first when f() is called?",
          options: [
            { id: "a", text: "a's wrapper code (outermost)" },
            { id: "b", text: "b's wrapper code" },
            { id: "f", text: "'f' itself" },
          ],
          answerId: "a",
          why: "f = a(b(f)) — a wraps the already-b-wrapped function, so a's wrapper is the outermost and runs first.",
          difficulty: 2,
        },
        {
          id: "q-factory-shape",
          type: "question",
          ideaId: "factory-args",
          kind: "choice",
          prompt: "Why does @repeat(3) need THREE nested functions?",
          options: [
            { id: "three-steps", text: "repeat(3) → decorator → wrapper: args, then fn, then the call" },
            { id: "overkill", text: "It doesn't — one function works" },
            { id: "speed", text: "For performance" },
          ],
          answerId: "three-steps",
          why: "The arg must be received before f exists: repeat(times) returns decorator(fn) which returns wrapper(*a). Three layers, three jobs.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "@dec for cross-cutting behavior: logging, timing, auth, caching, retry",
      "Always @wraps(fn) on the wrapper — name, doc, signature, __wrapped__",
      "Factories (@dec(arg)) when the decorator needs configuration",
      "Stack order deliberately: outermost sees the call first AND last",
    ],
    avoid: [
      "Decorators that don't call the wrapped function unless substitution is the goal",
      "Heavy logic in the decorator body — it runs once at def time, not per call",
      "More than ~3 stacked decorators — extract to middleware or a class",
      "Decorating without wraps in libraries — breaks introspection tools",
    ],
  },

  explain: {
    prompt: "Explain what @dec does at def time, why @wraps matters, how decorator factories work, and the order stacked decorators run.",
    modelAnswer:
      "@dec\ndef f() is sugar for f = dec(f): the decorator receives the function object once at def time and returns a replacement — conventionally a wrapper that does extra work, calls the original via closure, and returns its result. Without functools.wraps the wrapper's __name__/__doc__ hide the original, breaking help(), tracebacks and frameworks that introspect (FastAPI, pytest, Sphinx). A decorator with arguments is a factory: @dec(arg) calls dec(arg) which returns the actual decorator, which then receives f — three layers for arg/fn/call. Stacked decorators apply bottom-up (f = a(b(c(f)))) so the top decorator's wrapper runs first on each call; order decides which side retry/logging/auth sit on.",
  },

  reviewQuestions: [
    {
      id: "r-sugar",
      ideaId: "sugar",
      kind: "choice",
      prompt: "@logged\ndef f(): ... is equivalent to:",
      options: [
        { id: "assign", text: "f = logged(f) after the def" },
        { id: "call", text: "f = logged()(f)" },
        { id: "wrap", text: "f.__wrapped__ = logged" },
      ],
      answerId: "assign",
      why: "The decorator expression is applied to the function object and the name is rebound to the result.",
      difficulty: 1,
    },
    {
      id: "r-def-time",
      ideaId: "sugar",
      kind: "choice",
      prompt: "print statements inside `def logged(fn)` (outer) run:",
      options: [
        { id: "once", text: "Once at decoration time, not per call" },
        { id: "percall", text: "Every call to the decorated function" },
        { id: "never", text: "Never" },
      ],
      answerId: "once",
      why: "dec(f) executes when the def statement runs; only the returned wrapper executes per call.",
      difficulty: 1,
    },
    {
      id: "r-stack",
      ideaId: "stack-order",
      kind: "predict",
      prompt: "@x\n@y\ndef f(): pass — f ends up as:",
      options: [
        { id: "xy", text: "x(y(f))" },
        { id: "yx", text: "y(x(f))" },
        { id: "same", text: "f unchanged" },
      ],
      answerId: "xy",
      why: "Bottom-up: y wraps f first, then x wraps that — f = x(y(f)).",
      difficulty: 1,
    },
    {
      id: "r-wraps",
      ideaId: "wraps",
      kind: "choice",
      prompt: "Skipping @wraps breaks which of these?",
      options: [
        { id: "introspect", text: "help(), __name__, __doc__, signature introspection" },
        { id: "runtime", text: "The function still runs correctly" },
        { id: "nothing", text: "Nothing" },
      ],
      answerId: "introspect",
      why: "The code still runs — but every decorated function reports itself as 'wrapper', breaking docs and tools.",
      difficulty: 2,
    },
  ],

  summary: [
    "@dec is f = dec(f) at def time — the decorator returns a wrapper",
    "The wrapper must call fn(*args, **kwargs) and return its result",
    "@wraps(fn) preserves __name__/__doc__/signature — always use it",
    "@dec(arg) = dec(arg) returns decorator → applied to f (three layers)",
    "Stacks apply bottom-up: f = a(b(c(f))); outermost wrapper runs first",
  ],

  sources: [
    { label: "Python docs: 6.1 Decorators", url: "https://docs.python.org/3/reference/compound_stmts.html#function-definitions" },
    { label: "Python docs: functools.wraps", url: "https://docs.python.org/3/library/functools.html#functools.wraps" },
    { label: "Real Python: Python Decorators", url: "https://realpython.com/python-decorators/" },
    { label: "PEP 318 — Decorators for Functions and Methods", url: "https://peps.python.org/pep-0318/" },
  ],
};
