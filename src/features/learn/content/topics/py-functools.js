// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-functools",
  title: "functools: lru_cache, partial and friends",
  mystery: "A recursive fibonacci ran in 40 seconds. Adding ONE decorator line made it instant — for inputs it had never seen. What did @lru_cache actually remember?",
  minutes: 30,
  lang: "python",
  requires: ["py-decorators"],

  shortAnswer:
    "functools.lru_cache memoizes a function's results keyed by its arguments — repeat calls with the same args return instantly. functools.partial freezes some arguments to make a specialized callable. Also in the toolbox: cache (unbounded memoize), reduce, singledispatch, total_ordering, cached_property.",

  ideas: [
    { id: "lru-memoize", text: "@lru_cache stores return values keyed by argument tuple; hits skip the function body entirely" },
    { id: "lru-eviction", text: "maxsize bounds the cache — least-recently-used entries are evicted; maxsize=None caches forever" },
    { id: "hashable-args", text: "Cache keys come from hashing args — lists/dicts can't be arguments to an lru_cached function" },
    { id: "cache-clear", text: "f.cache_clear() empties the memo; f.cache_info() reports hits/misses/size — use both in tests" },
    { id: "partial-freeze", text: "partial(fn, a, b) returns a callable with those args pre-filled — remaining args still vary" },
    { id: "partial-kwargs", text: "partial also binds keyword args; later calls can override them" },
  ],

  misconceptions: [
    {
      id: "cache-is-copy",
      belief: "lru_cache copies the function's return value",
      correction: "It stores the SAME object returned — mutating a cached list/dict result corrupts every future caller. Cache immutable results or return copies.",
    },
    {
      id: "partial-evaluates",
      belief: "partial(fn, x) calls fn immediately",
      correction: "partial just wraps — nothing runs until you call the partial object. It's argument freezing, not evaluation.",
    },
    {
      id: "cache-shared-globally",
      belief: "The cache is per-call-site or per-thread by default",
      correction: "The cache lives on the function object — shared by ALL callers and threads. For per-request caching use a context-local or explicit dict.",
    },
  ],

  sections: [
    {
      id: "lru-basics",
      title: "@lru_cache: memoization in one line",
      simpler:
        "The decorator wraps the function: first call with given args computes and stores the result; identical later calls return the stored value without running the body. It's a dict lookup keyed by the arguments.",
      blocks: [
        {
          id: "lru-1",
          type: "text",
          body: `\`@lru_cache(maxsize=N)\` memoizes: results are stored keyed by the argument tuple. Same args → cache hit, body skipped. Different args → miss, body runs, result stored.\n\n- \`maxsize=128\` (common default-ish) — LRU eviction keeps memory bounded\n- \`maxsize=None\` — unbounded cache (careful on long-lived processes)\n- Bare \`@lru_cache\` without parens works in 3.8+ and means maxsize=128\n\nRequirements: arguments must be **hashable** — tuples of hashables are fine; lists and dicts raise TypeError. And the cache is on the FUNCTION, shared by everyone.`,
        },
        {
          id: "lru-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from functools import lru_cache

calls = 0

@lru_cache(maxsize=None)
def fib(n: int) -> int:
    global calls
    calls += 1
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(30))          # prints: 832040 — fast
print(calls)            # prints: 31 — only 31 unique computations!
print(fib.cache_info()) # prints: CacheInfo(hits=..., misses=31, ...)
fib.cache_clear()       # empty the memo`,
        },
        {
          id: "lru-traps",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from functools import lru_cache

@lru_cache
def first(items):
    return items[0]

first([1, 2, 3])   # TypeError: unhashable type: 'list'
# args become the cache key — lists can't be keys. Pass tuples:
# first((1, 2, 3)) works fine`,
        },
        {
          id: "q-lru-why",
          type: "question",
          ideaId: "lru-memoize",
          kind: "choice",
          prompt: "Why did fib(30) drop from ~1.6M calls to 31?",
          options: [
            { id: "memo", text: "Each unique n computed once; repeats hit the cache" },
            { id: "fast", text: "lru_cache makes arithmetic faster" },
            { id: "iter", text: "It converted recursion to iteration" },
          ],
          answerId: "memo",
          why: "Naive fib recomputes fib(n-1), fib(n-2) exponentially. Memoization collapses it to one computation per n — 31 unique values for n=0..30.",
          difficulty: 2,
        },
        {
          id: "q-lru-list",
          type: "question",
          ideaId: "hashable-args",
          kind: "find-bug",
          prompt: "AI put @lru_cache on a function taking a list. What happens?",
          code: `@lru_cache
def total(items):
    return sum(items)

total([1, 2, 3])`,
          options: [
            { id: "unhashable", text: "TypeError: unhashable type: 'list'" },
            { id: "fine", text: "Works fine" },
            { id: "slow", text: "Just slow" },
          ],
          answerId: "unhashable",
          why: "Arguments form the cache key via hashing — lists are unhashable. Convert to tuple at the call site or inside.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "lru-caveats",
      title: "Cache caveats: staleness, mutation, memory",
      simpler:
        "A cache remembers answers — including answers that stopped being true. If the underlying data changes, cached results lie until evicted or cleared. Mutable return values are shared between callers.",
      blocks: [
        {
          id: "cav-1",
          type: "text",
          body: `Three real lru_cache traps:\n\n1. **Stale data**: cache a DB/config lookup and the function keeps returning yesterday's answer. Invalidate with \`f.cache_clear()\` when the source changes, or use a TTL cache (cachetools).\n2. **Mutable returns**: if the function returns a list/dict, every caller gets THE SAME object — one caller's append corrupts all future hits.\n3. **Unbounded growth**: \`maxsize=None\` on a function with many distinct args grows forever — that's a memory leak in a long-running server.\n\nAlso: cache is keyed on args ONLY — if the function reads globals, files or time, two calls with same args can legitimately differ, and the cache hides that.`,
        },
        {
          id: "cav-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from functools import lru_cache

@lru_cache(maxsize=64)
def get_config(key):
    return load_from_disk(key)   # reads a file each MISS only

# file changes on disk -> cache still returns old value!
# fix: get_config.cache_clear() after writes, or TTL cache`,
        },
        {
          id: "cav-case",
          type: "realCase",
          title: "The price that wouldn't update",
          situation: "A pricing endpoint used @lru_cache on get_price(sku). Prices updated in the DB hourly; the API kept serving launch prices for days.",
          problem: "Customers saw stale prices; support tickets piled up.",
          cause: "Cache key was just sku — nothing in the key captured 'price version'. Hits never expired.",
          fix: "Include a version/generation in the args (get_price(sku, price_version)) or switch to cachetools.TTLCache with a real TTL. cache_clear() on writes is the manual version.",
        },
        {
          id: "q-stale",
          type: "question",
          ideaId: "lru-memoize",
          kind: "choice",
          prompt: "When is @lru_cache WRONG for a function?",
          options: [
            { id: "volatile", text: "When results depend on state outside the arguments (DB, files, time)" },
            { id: "pure", text: "When the function is pure" },
            { id: "slow", text: "When the function is slow" },
          ],
          answerId: "volatile",
          why: "The cache assumes same args → same result. External state breaks that assumption silently.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "partial",
      title: "functools.partial: pre-fill the arguments",
      simpler:
        "partial(fn, 2) hands you a new callable with 2 already bound — call it with just the remaining args. It's for specializing a function without writing a wrapper or lambda.",
      blocks: [
        {
          id: "part-1",
          type: "text",
          body: `\`functools.partial(fn, *args, **kwargs)\` returns a callable with those arguments frozen in:\n\n\`\`\`python\nfrom functools import partial\n\ndef power(base, exp):\n    return base ** exp\n\nsquare = partial(power, exp=2)\ncube = partial(power, exp=3)\n\nsquare(5)   # 25 — base still free\ncube(2)     # 8\n\`\`\`\n\nPositional args bind left-to-right and CANNOT be overridden later — call-time positionals append after the frozen ones. Keyword args CAN be overridden: \`partial(f, x=1)(x=2)\` calls f with x=2.\n\nUse it for: plugging values into callbacks (\`partial(requests.get, timeout=5)\`), adapting signatures for APIs that take fewer args, avoiding lambda boilerplate.`,
        },
        {
          id: "part-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from functools import partial
from pathlib import Path

def write_log(path, level, msg):
    Path(path).open("a").write(f"{level}: {msg}\\n")

info = partial(write_log, "app.log", "INFO")
info("started")     # writes 'INFO: started' to app.log
# equivalent lambda: lambda msg: write_log("app.log", "INFO", msg)`,
        },
        {
          id: "part-others",
          type: "text",
          body: `Other useful functools members:\n\n- \`cache\` — unbounded memoize, no maxsize (3.9+)\n- \`cached_property\` — compute once per instance, store on the instance (non-data descriptor)\n- \`reduce\` — fold a function over an iterable (moved from builtins)\n- \`singledispatch\` — register implementations per argument type\n- \`total_ordering\` — fill in __lt__/__le__/__gt__/__ge__ from __eq__ + one ordering\n- \`cmp_to_key\` — adapt old-style comparators for sort()\n\npartial vs lambda: partial preserves __name__/__doc__ better and shows intent ('which args are frozen') in repr.`,
        },
        {
          id: "q-partial",
          type: "question",
          ideaId: "partial-freeze",
          kind: "predict",
          prompt: "p = partial(pow, 2); p(3) returns?",
          options: [
            { id: "eight", text: "8 — pow(2, 3)" },
            { id: "nine", text: "9 — 3**2" },
            { id: "six", text: "6 — 2+3+... no" },
          ],
          answerId: "eight",
          why: "partial binds the FIRST positional arg: pow(2, 3) = 2**3 = 8. The remaining arg 3 fills exp.",
          difficulty: 1,
        },
        {
          id: "q-partial-vs-lambda",
          type: "question",
          ideaId: "partial-freeze",
          kind: "choice",
          prompt: "partial(f, x) vs lambda *a: f(x, *a) — when prefer partial?",
          options: [
            { id: "partial", text: "When you want named frozen args and cleaner repr/introspection" },
            { id: "lambda", text: "Never — lambda is always better" },
            { id: "same", text: "They're identical in every way" },
          ],
          answerId: "partial",
          why: "partial documents which args are bound and preserves metadata; lambdas are anonymous and lose the signature.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "@lru_cache on pure functions with hashable args and bounded input space",
      "cache_clear() in tests and after writes that invalidate cached data",
      "partial to adapt call signatures for callbacks/APIs without lambdas",
      "cachetools.TTLCache when staleness matters more than hits",
    ],
    avoid: [
      "lru_cache on functions reading DB/files/time/globals — stale answers",
      "maxsize=None in long-running services — unbounded memory",
      "Caching mutable return values shared across callers",
      "partial when the binding order is confusing — a named wrapper may be clearer",
    ],
  },

  explain: {
    prompt: "Explain how lru_cache keys its cache, when it's unsafe, and what partial does differently from a lambda.",
    modelAnswer:
      "@lru_cache wraps a function so results are stored in a dict keyed by the argument tuple — a hit returns the stored object without running the body. It requires hashable args (lists/dicts raise TypeError), keeps maxsize entries with LRU eviction (None = unbounded), and exposes cache_info()/cache_clear(). It's unsafe when results depend on state outside the arguments (DB, files, time) because same args then legitimately differ, and when it returns mutable objects shared by all callers. functools.partial(fn, *a, **kw) freezes arguments into a new callable — nothing executes until called; it binds left-to-right positionally and by name for kwargs, and unlike a lambda it documents which args are frozen and preserves introspection.",
  },

  reviewQuestions: [
    {
      id: "r-lru-key",
      ideaId: "lru-memoize",
      kind: "choice",
      prompt: "lru_cache decides a hit by:",
      options: [
        { id: "args", text: "The tuple of arguments passed (they must be hashable)" },
        { id: "time", text: "How long since the last call" },
        { id: "caller", text: "Which function called it" },
      ],
      answerId: "args",
      why: "The cache key is built from the call arguments — same args, same stored result.",
      difficulty: 1,
    },
    {
      id: "r-lru-evict",
      ideaId: "lru-eviction",
      kind: "choice",
      prompt: "@lru_cache(maxsize=2) on f called with args 1,2,3,1 — the last call:",
      options: [
        { id: "miss", text: "Misses — arg 1 was evicted when 3 was cached" },
        { id: "hit", text: "Hits — 1 was seen before" },
        { id: "clear", text: "Clears the whole cache" },
      ],
      answerId: "miss",
      why: "maxsize=2 keeps only 2 entries; caching 3 evicted the least-recently-used (1). LRU eviction, not FIFO-of-unique.",
      difficulty: 3,
    },
    {
      id: "r-stale",
      ideaId: "hashable-args",
      kind: "find-bug",
      prompt: "@lru_cache on def current_price(sku): return db.query(...) — prices change hourly. Bug?",
      options: [
        { id: "stale", text: "Yes — same sku returns the first-seen price forever" },
        { id: "fine", text: "No — it re-queries each call" },
        { id: "slow", text: "No — it's just slower" },
      ],
      answerId: "stale",
      why: "The cache can't see DB changes; the function's external dependency makes same-args-different-result, which breaks memoization's assumption.",
      difficulty: 2,
    },
    {
      id: "r-partial",
      ideaId: "partial-freeze",
      kind: "predict",
      prompt: "p = partial(sorted, reverse=True); p([3,1,2]) =",
      options: [
        { id: "desc", text: "[3, 2, 1]" },
        { id: "asc", text: "[1, 2, 3]" },
        { id: "err", text: "TypeError" },
      ],
      answerId: "desc",
      why: "partial binds reverse=True as a kwarg; the list fills the first positional arg.",
      difficulty: 1,
    },
  ],

  summary: [
    "@lru_cache memoizes on the argument tuple — hashable args only",
    "maxsize bounds memory (LRU eviction); None caches forever",
    "Unsafe when results depend on external state or are mutable",
    "cache_info()/cache_clear() for observability and tests",
    "partial freezes args into a reusable callable — no evaluation until called",
  ],

  sources: [
    { label: "Python docs: functools — Higher-order functions and operations", url: "https://docs.python.org/3/library/functools.html" },
    { label: "Real Python: functools in Python", url: "https://realpython.com/python-functools/" },
    { label: "Python docs: lru_cache", url: "https://docs.python.org/3/library/functools.html#functools.lru_cache" },
    { label: "cachetools docs — TTLCache for expiring caches", url: "https://cachetools.readthedocs.io/" },
  ],
};
