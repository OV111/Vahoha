// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-function-args",
  title: "Function arguments: *args, **kwargs and lambdas",
  mystery: "A logging decorator wrapped every API call, but calls with keyword arguments crashed with 'got multiple values for argument'. The wrapper looked correct. What did *args/**kwargs actually receive?",
  minutes: 30,
  lang: "python",
  requires: ["py-scope"],

  shortAnswer:
    "Parameters bind positionally first, then by name; defaults fill gaps. *args collects extra positionals into a tuple, **kwargs collects extra keywords into a dict — and they must come last, in that order. A lambda is an anonymous function: one expression, no statements, defined inline where a function value is needed.",

  ideas: [
    { id: "bind-rules", text: "Arguments bind positionally left-to-right, then by keyword; a name gets one value only" },
    { id: "defaults-trap", text: "Default values are evaluated once at def time — a mutable default like [] is shared across calls" },
    { id: "args-kwargs", text: "*args gathers extra positionals into a tuple; **kwargs gathers extra keywords into a dict; both must trail the signature" },
    { id: "keyword-only", text: "A bare * in the signature makes everything after it keyword-only" },
    { id: "lambda-limits", text: "lambda makes a function from ONE expression; no statements, no annotations needed, assign or pass it like any function" },
  ],

  misconceptions: [
    {
      id: "mutable-default",
      belief: "def f(items=[]) gives each call a fresh empty list",
      correction: "Defaults evaluate once, when def runs. Every call shares the same list object — appends accumulate across calls. Use items=None and build the list inside.",
    },
    {
      id: "args-is-list",
      belief: "*args is a list of the extra arguments",
      correction: "*args is a tuple (immutable). **kwargs is a dict. The star only affects how they're collected, not the container type.",
    },
    {
      id: "lambda-is-statement",
      belief: "a lambda can hold any code a def can",
      correction: "A lambda body is a single expression — no assignments, loops or return statements. Anything more complex needs def.",
    },
  ],

  sections: [
    {
      id: "binding",
      title: "How arguments bind",
      simpler:
        "Python hands each argument to a parameter by position first, then by name. Once a name has a value, giving it a second one is an error — that's the crash your decorator hit.",
      blocks: [
        {
          id: "bind-1",
          type: "text",
          body: `When you call \`f(a, b=2)\`, Python binds arguments to parameters in this order:

1. **Positional**: each positional argument fills the next unfilled positional parameter, left to right.
2. **Keyword**: each \`name=value\` argument fills the parameter with that name — unless it already got a value.
3. Whatever is left over goes to \`*args\` (positionals) and \`**kwargs\` (keywords), if the signature has them.

Two hard rules: a parameter can only receive ONE value (\`f(1, x=2)\` on \`def f(x)\` raises TypeError), and parameters without defaults cannot follow parameters with defaults.`,
        },
        {
          id: "bind-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def connect(host, port=5432, timeout=10):
    return f"{host}:{port} t={timeout}"

print(connect("db.local"))                    # prints: db.local:5432 t=10
print(connect("db.local", 3306))              # prints: db.local:3306 t=10
print(connect("db.local", timeout=5))         # prints: db.local:5432 t=5
print(connect(host="h", port=1, timeout=2))   # prints: h:1 t=2

# connect("h", 1, timeout=2, extra=9)  -> TypeError (no **kwargs)`,
        },
        {
          id: "bind-kwonly",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def send(to, body, *, urgent=False, retries=3):
    return f"to={to} urgent={urgent} retries={retries}"

print(send("a@x.com", "hi"))                    # prints: to=a@x.com urgent=False retries=3
print(send("a@x.com", "hi", urgent=True))       # prints: ... urgent=True ...
# send("a@x.com", "hi", True)   -> TypeError: takes 2 positional...`,
        },
        {
          id: "q-bind",
          type: "question",
          ideaId: "bind-rules",
          kind: "find-bug",
          prompt: "AI wrote this call. What does Python do?",
          code: `def f(x, y=2):
    return x + y

print(f(1, y=5))`,
          options: [
            { id: "six", text: "Prints 6" },
            { id: "err", text: "TypeError: f() got multiple values for argument 'y'" },
            { id: "three", text: "Prints 3" },
          ],
          answerId: "six",
          why: "x=1 positionally, y=5 by keyword — different parameters, no conflict. The conflict only happens when BOTH a positional and keyword target the same parameter.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "stars",
      title: "*args and **kwargs",
      simpler:
        "When a function doesn't know how many arguments it will get, *args catches the extra positional ones in a tuple and **kwargs catches the extra named ones in a dict. They are the reason decorators and wrappers can forward any call.",
      blocks: [
        {
          id: "stars-1",
          type: "text",
          body: `In a signature, \`*args\` collects every leftover positional argument into a **tuple**, and \`**kwargs\` collects every leftover keyword argument into a **dict**. Rules:

- \`def f(a, *args, **kwargs)\` — args/kwargs must be last, \`*args\` before \`**kwargs\`
- Inside the body they are a tuple and a dict: iterate \`args\`, look up \`kwargs['key']\`
- A bare \`*\` (no name) means 'keyword-only parameters follow' with no collection
- At the CALL site, \`f(*items)\` unpacks a list/tuple into positionals, \`f(**d)\` unpacks a dict into keywords — the mirror image

The classic use: wrappers and decorators forward unknown signatures unchanged: \`def wrapper(*args, **kwargs): return real_fn(*args, **kwargs)\`.`,
        },
        {
          id: "stars-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def summarize(title, *scores, **meta):
    print(title, scores, meta)

summarize("quiz", 8, 9, curve=True, proctor="ms")
# prints: quiz (8, 9) {'curve': True, 'proctor': 'ms'}`,
        },
        {
          id: "stars-forward",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def logged(fn):
    def wrapper(*args, **kwargs):
        print("calling", fn.__name__)
        return fn(*args, **kwargs)
    return wrapper

@logged
def divide(a, b, *, precise=False):
    return a / b if precise else int(a / b)

divide(7, 2)              # works: args=(7,2), kwargs={}
divide(7, 2, precise=True)  # works: kwargs={'precise': True}`,
        },
        {
          id: "stars-mutable",
          type: "realCase",
          title: "The cache that remembered everyone's first query",
          situation: "A memoizing decorator used `def cached(fn, cache={})` to share one cache across all decorated functions.",
          problem: "After warmup, unrelated functions returned each other's cached results.",
          cause: "The {} default was created once at def time and shared by every call — the classic mutable-default trap.",
          fix: "Use `cache=None` and create the dict inside the body, or attach the cache to the function object (fn._cache = {}).",
          code: `def cached(fn, cache=None):
    if cache is None:
        cache = {}
    def wrapper(*args, **kwargs):
        key = (args, tuple(sorted(kwargs.items())))
        if key not in cache:
            cache[key] = fn(*args, **kwargs)
        return cache[key]
    return wrapper`,
        },
        {
          id: "q-stars",
          type: "question",
          ideaId: "args-kwargs",
          kind: "predict",
          prompt: "What does this print?",
          code: `def f(*args, **kwargs):
    print(type(args), type(kwargs))

f(1, 2, x=3)`,
          options: [
            { id: "tuple-dict", text: "<class 'tuple'> <class 'dict'>" },
            { id: "list-dict", text: "<class 'list'> <class 'dict'>" },
            { id: "tuple-list", text: "<class 'tuple'> <class 'list'>" },
          ],
          answerId: "tuple-dict",
          why: "*args always collects into a tuple and **kwargs into a dict, regardless of how many arguments arrive.",
          difficulty: 1,
        },
        {
          id: "q-forward",
          type: "question",
          ideaId: "args-kwargs",
          kind: "choice",
          prompt: "Inside a wrapper you have `args` (tuple) and `kwargs` (dict). How do you call the wrapped function with exactly the same arguments?",
          options: [
            { id: "star", text: "fn(*args, **kwargs)" },
            { id: "plain", text: "fn(args, kwargs)" },
            { id: "concat", text: "fn(*args + kwargs)" },
          ],
          answerId: "star",
          why: "The stars unpack the tuple into positionals and the dict into keywords — the exact mirror of how they were collected. fn(args, kwargs) would pass two objects instead.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "mutable-default",
      title: "The mutable default trap",
      simpler:
        "def f(items=[]) looks like 'start empty each time'. It actually means 'start with THIS list object, forever'. Appends pile up across calls.",
      blocks: [
        {
          id: "mutable-1",
          type: "text",
          body: `Default parameter values are evaluated **once**, when the \`def\` statement executes — not on each call. For immutable defaults (\`None\`, numbers, strings) that is invisible. For a mutable default like \`[]\`, \`{}\` or a custom object, every call that omits the argument shares the SAME object.

The fix is the None sentinel: default to \`None\`, then build the real value inside the body. It reads almost the same and is always correct.`,
        },
        {
          id: "mutable-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def add(item, bag=[]):      # DANGER: one list forever
    bag.append(item)
    return bag

print(add("a"))   # prints: ['a']
print(add("b"))   # prints: ['a', 'b']  <- 'a' is still there!

def add_fixed(item, bag=None):
    if bag is None:
        bag = []
    bag.append(item)
    return bag

print(add_fixed("a"))  # prints: ['a']
print(add_fixed("b"))  # prints: ['b']`,
        },
        {
          id: "mutable-inspect",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def show_default(x=[]):
    print(id(x))       # id() reveals the object's identity

show_default()   # prints: 140234...  (some address)
show_default()   # prints: 140234...  — SAME address both calls`,
        },
        {
          id: "q-mutable",
          type: "question",
          ideaId: "defaults-trap",
          kind: "find-bug",
          prompt: "AI wrote this 'fresh list per call' helper. What does the second call return?",
          code: `def collect(x, out=[]):
    out.append(x)
    return out

print(collect(1))
print(collect(2))`,
          options: [
            { id: "both", text: "[1] then [1, 2]" },
            { id: "fresh", text: "[1] then [2]" },
            { id: "err", text: "TypeError on the second call" },
          ],
          answerId: "both",
          why: "The [] default is one shared object. collect(2) appends to the same list, so '1' persists. Fix: out=None then out = [] inside.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "lambda",
      title: "Lambda: functions in one expression",
      simpler:
        "lambda is def compressed to a single expression: `lambda x: x * 2` makes a tiny anonymous function you can hand to sorted, map or a callback slot — but it cannot contain statements.",
      blocks: [
        {
          id: "lambda-1",
          type: "text",
          body: `\`lambda args: expression\` creates a function object without a name. It is equivalent to \`def\` with a body of \`return expression\` — nothing more:

- No statements: no assignments, loops, try/except, multiple returns
- No annotations needed (though \`lambda x: x\` can sit in typed code)
- It IS a function: assign it (\`double = lambda x: x*2\`), pass it, return it

Use lambdas for short throwaway functions — sort keys, map/filter arguments, simple callbacks. The moment the body needs logic, write a def. PEP 8 prefers def for anything named or reused.`,
        },
        {
          id: "lambda-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `double = lambda x: x * 2
print(double(21))                    # prints: 42

words = ["fig", "apple", "date"]
print(sorted(words, key=lambda w: len(w)))   # prints: ['fig', 'date', 'apple']

# equivalent def:
def by_len(w):
    return len(w)
print(sorted(words, key=by_len))              # same result`,
        },
        {
          id: "lambda-compare",
          type: "compare",
          wrong: `sort_key = lambda w: 
    if w.startswith("_"):
        return (1, w)
    return (0, w)        # statements are NOT allowed in lambda`,
          right: `def sort_key(w):
    if w.startswith("_"):
        return (1, w)
    return (0, w)`,
          why: "A lambda body is a single expression — no if statements, no multiple returns. Conditional expressions (x if c else y) are the workaround, but real logic belongs in def.",
        },
        {
          id: "q-lambda",
          type: "question",
          ideaId: "lambda-limits",
          kind: "choice",
          prompt: "Which is the better choice for a sort key that strips a prefix AND lowercases?",
          options: [
            { id: "def", text: "A named def — the logic is clearer and testable" },
            { id: "lambda", text: "lambda w: w.lower().removeprefix('pre_') — it's shorter" },
            { id: "either", text: "They're identical; always prefer lambda for brevity" },
          ],
          answerId: "def",
          why: "Both work, but a named def documents intent, is easier to debug and test, and won't grow into an unreadable one-liner. Lambdas shine for truly trivial keys.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "*args/**kwargs in wrappers, decorators and functions with genuinely variable signatures",
      "Keyword-only parameters (after a bare *) for options that must be named",
      "Defaults for optional arguments; None as the 'not provided' sentinel for mutables",
      "lambda for one-expression callbacks (sort keys, map/filter); def for anything with logic",
      "f(*items) / f(**d) to forward or splat collections into calls",
    ],
    avoid: [
      "Mutable defaults like [] or {} — use None and build inside",
      "lambda for anything beyond a single expression",
      "*args/**kwargs when a normal signature would document the API better",
      "Relying on positional order for many-argument calls; prefer keywords",
    ],
  },

  explain: {
    prompt: "A decorator's wrapper crashed on calls using keyword arguments. Explain how *args/**kwargs forwarding works and what went wrong.",
    modelAnswer:
      "A wrapper that needs to forward any call signature writes `def wrapper(*args, **kwargs)` — *args gathers all extra positionals into a tuple, **kwargs all extra keywords into a dict — then calls the wrapped function as `fn(*args, **kwargs)`, which unpacks them back into the exact original arguments. The crash 'multiple values for argument' happens when the wrapper ALSO declares named parameters that collide: e.g. `def wrapper(fn_arg, *args, **kwargs)` called with `fn_arg=...` plus a keyword the inner function also takes positionally, or when the wrapper passes args through without unpacking (fn(args, kwargs) passes two objects). The rule: collect with stars, forward with stars, and never name a wrapper parameter the same as an inner parameter you forward.",
  },

  reviewQuestions: [
    {
      id: "r-bind",
      ideaId: "bind-rules",
      kind: "predict",
      prompt: "What does this print?",
      code: `def f(a, b=10, *rest, c=0, **kw):
    print(a, b, rest, c, kw)

f(1, 2, 3, 4, c=5, d=6)`,
      options: [
        { id: "ok", text: "1 2 (3, 4) 5 {'d': 6}" },
        { id: "err", text: "SyntaxError" },
        { id: "kw", text: "1 2 (3, 4, 5, 6) 0 {}" },
      ],
      answerId: "ok",
      why: "a=1, b=2 positionally; 3,4 overflow into *rest; c is keyword-only so c=5 binds by name; d lands in **kw.",
      difficulty: 3,
    },
    {
      id: "r-mutable",
      ideaId: "defaults-trap",
      kind: "choice",
      prompt: "The correct fix for `def f(cache={})` is:",
      options: [
        { id: "none", text: "def f(cache=None) and `cache = {} if cache is None else cache` inside" },
        { id: "del", text: "def f(cache={}) and `del cache` at the top" },
        { id: "copy", text: "def f(cache=dict()) — same thing, cleaner" },
      ],
      answerId: "none",
      why: "dict() in the signature has the same once-at-def-time problem. None sentinel + build inside is the standard fix.",
      difficulty: 1,
    },
    {
      id: "r-lambda",
      ideaId: "lambda-limits",
      kind: "predict",
      prompt: "What does this print?",
      code: `fns = [lambda x: x + i for i in range(3)]
print([f(10) for f in fns])`,
      options: [
        { id: "late", text: "[12, 12, 12]" },
        { id: "early", text: "[10, 11, 12]" },
        { id: "err", text: "NameError: i" },
      ],
      answerId: "late",
      why: "All lambdas share the loop variable i, resolved at call time — after the comprehension it is 2, so each returns 10+2=12.",
      difficulty: 3,
    },
    {
      id: "r-kwonly",
      ideaId: "keyword-only",
      kind: "choice",
      prompt: "How do you make `mode` in `def run(input, mode)` require a keyword argument?",
      options: [
        { id: "star", text: "def run(input, *, mode)" },
        { id: "kw", text: "def run(input, mode=KEYWORD_ONLY)" },
        { id: "none", text: "You can't; Python has no keyword-only parameters" },
      ],
      answerId: "star",
      why: "A bare * in the signature makes every parameter after it keyword-only — callers must write mode='fast'.",
      difficulty: 2,
    },
  ],

  summary: [
    "Arguments bind positionally then by keyword; one parameter, one value",
    "*args collects extra positionals into a tuple; **kwargs extra keywords into a dict — both last, * before **",
    "Bare * makes following parameters keyword-only",
    "Default values are created once at def time — never use a mutable default",
    "lambda is a single-expression function for throwaway callbacks; use def for real logic",
  ],

  sources: [
    { label: "Python docs: Defining functions", url: "https://docs.python.org/3/tutorial/controlflow.html#defining-functions" },
    { label: "Python docs: 6.1. Lambda expressions", url: "https://docs.python.org/3/tutorial/controlflow.html#lambda-expressions" },
    { label: "Python docs: Calls — argument passing", url: "https://docs.python.org/3/reference/expressions.html#calls" },
    { label: "Real Python: Python Default Arguments: Beware the Mutable Default Argument", url: "https://realpython.com/python-default-arguments/" },
  ],
};
