// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-closures",
  title: "Closures and the nonlocal keyword",
  mystery: "A button factory made 10 'Delete item 1..10' buttons. Every button deleted item 10. The loop variable was right there in the closure — so why did all ten share it?",
  minutes: 30,
  lang: "python",
  requires: ["py-function-args", "py-scope"],

  shortAnswer:
    "A closure is a function that remembers the variables of the scope where it was defined — even after that scope's call has returned. Assignment inside the inner function creates a new local unless you declare nonlocal (enclosing function scope) or global (module scope).",

  ideas: [
    { id: "closure-capture", text: "A nested function keeps references to the enclosing function's locals — they outlive the call that created them" },
    { id: "late-binding", text: "Closures capture VARIABLES, not values — every closure in a loop sees the same final variable" },
    { id: "nonlocal-write", text: "nonlocal x lets the inner function assign to the enclosing scope's x instead of making a local" },
    { id: "cells", text: "Each closure cell holds one variable binding; the cell object is what survives" },
    { id: "factory-pattern", text: "Functions returning functions are factories: parameters become the 'config' the returned function closes over" },
  ],

  misconceptions: [
    {
      id: "closure-copies-value",
      belief: "A closure captures the VALUE of the variable at definition time",
      correction: "It captures the variable binding (a cell), not a snapshot. Change x after the closure is made and the closure sees the new value — that's the classic loop bug.",
    },
    {
      id: "nonlocal-is-global",
      belief: "nonlocal and global are interchangeable",
      correction: "nonlocal writes to the nearest enclosing FUNCTION scope; global writes to module scope. Using nonlocal when there's no enclosing binding raises SyntaxError at compile time.",
    },
    {
      id: "loop-var-per-iter",
      belief: "Each loop iteration gives closures their own copy of the loop variable",
      correction: "The loop variable is ONE binding reused each iteration — all closures share it and see the last value. Bind it as a default arg or a factory parameter for per-iteration copies.",
    },
  ],

  sections: [
    {
      id: "what-closure",
      title: "What a closure actually is",
      simpler:
        "When a function is defined inside another function, it can see the outer function's local variables. Python keeps those variables alive in little boxes (cells) as long as the inner function exists — that's the closure.",
      blocks: [
        {
          id: "cl-1",
          type: "text",
          body: `Define a function inside a function and the inner one **closes over** the outer locals:

\`\`\`python
def make_adder(n):
    def add(x):
        return x + n        # n comes from make_adder's scope
    return add

add5 = make_adder(5)
add10 = make_adder(10)
add5(1)   # 6
add10(1)  # 11
\`\`\`

\`make_adder\` returned and its frame is gone — but \`n\` survives because \`add\` still references it. Each call to \`make_adder\` creates a FRESH cell for \`n\`, so \`add5\` and \`add10\` don't interfere.\n\nYou can inspect the captured cells: \`add5.__closure__\` is a tuple of cell objects; \`add5.__code__.co_freevars\` names them ('n').`,
        },
        {
          id: "cl-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def counter():
    count = 0
    def inc():
        return count + 1     # reads the cell — but can't assign yet
    return inc

c = counter()
print(c())   # prints: 1
print(c())   # prints: 1 — count never changes!`,
        },
        {
          id: "cl-late",
          type: "code",
          lang: "python",
          runnable: false,
          source: `funcs = []
for i in range(3):
    funcs.append(lambda: i)

print([f() for f in funcs])   # prints: [2, 2, 2] — all see the SAME i`,
        },
        {
          id: "q-closure-capture",
          type: "question",
          ideaId: "closure-capture",
          kind: "predict",
          prompt: "def outer(): x=1; def inner(): return x; return inner — outer() has returned. What does the returned inner() see?",
          options: [
            { id: "alive", text: "1 — the cell keeps x alive after outer returns" },
            { id: "err", text: "NameError — outer's scope is gone" },
            { id: "none", text: "None" },
          ],
          answerId: "alive",
          why: "The closure cell outlives the function call. That's the whole point — state hidden inside a function that 'returned'.",
          difficulty: 1,
        },
        {
          id: "q-loop-bug",
          type: "question",
          ideaId: "late-binding",
          kind: "find-bug",
          prompt: "AI wrote callbacks = [lambda: i for i in range(3)] expecting [0,1,2]. What prints?",
          code: `callbacks = [lambda: i for i in range(3)]
print([cb() for cb in callbacks])`,
          options: [
            { id: "222", text: "[2, 2, 2] — one shared i, final value 2" },
            { id: "012", text: "[0, 1, 2]" },
            { id: "err", text: "NameError: i" },
          ],
          answerId: "222",
          why: "All three lambdas close over the SAME i cell; after the loop i is 2. Fix: lambda i=i: i binds a fresh default per iteration.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "nonlocal",
      title: "nonlocal: writing to the enclosing scope",
      simpler:
        "Reading an outer variable works automatically. Assigning to it inside the inner function makes a NEW local — unless you say nonlocal first, which points the name at the enclosing function's variable.",
      blocks: [
        {
          id: "nl-1",
          type: "text",
          body: `Python's scoping rule: **assignment makes a variable local to the function it's in** — unless declared otherwise.

- Read an outer name → works (closure)
- Assign to it inside inner → creates a local, shadowing the outer one
- \`nonlocal x\` → assignments to x go to the nearest enclosing function scope that has x
- \`global x\` → assignments go to module scope

\`nonlocal\` requires an actual enclosing binding — if no outer function defines x, you get \`SyntaxError: no binding for nonlocal 'x' found\` at compile time, not runtime.`,
        },
        {
          id: "nl-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def counter():
    count = 0
    def inc():
        nonlocal count      # write to counter's count, not a new local
        count += 1
        return count
    return inc

c = counter()
print(c(), c(), c())   # prints: 1 2 3 — state persists across calls`,
        },
        {
          id: "nl-compare",
          type: "compare",
          wrong: `def outer():
    x = 0
    def inner():
        x += 1          # UnboundLocalError! x is local to inner
    inner()`,
          right: `def outer():
    x = 0
    def inner():
        nonlocal x
        x += 1          # writes outer's x
    inner()`,
          why: "x += 1 is an assignment, so Python treats x as inner-local — reading it before assignment raises UnboundLocalError. nonlocal redirects the binding outward.",
        },
        {
          id: "q-nonlocal-err",
          type: "question",
          ideaId: "nonlocal-write",
          kind: "find-bug",
          prompt: "AI wrote `def f(): def g(): nonlocal x; x=1` at module level. What happens?",
          code: `def f():
    def g():
        nonlocal x
        x = 1`,
          options: [
            { id: "syntax", text: "SyntaxError: no binding for nonlocal 'x' found" },
            { id: "runtime", text: "NameError when g() is called" },
            { id: "fine", text: "Works — x becomes global" },
          ],
          answerId: "syntax",
          why: "nonlocal needs an enclosing FUNCTION scope with that name. No binding exists → compile-time SyntaxError. Use global for module scope.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "closure-uses",
      title: "Where closures earn their keep",
      simpler:
        "Closures are how Python makes 'private' state without classes: counters, memoizers, decorators, callbacks with config. The factory pattern — outer function takes config, returns the worker — is everywhere.",
      blocks: [
        {
          id: "use-1",
          type: "text",
          body: `Real closure patterns:

- **Stateful functions**: counters, accumulators — state lives in cells, invisible to callers
- **Factories**: \`def retry(times): def wrapper(fn): ...\` — config captured once
- **Decorators**: every \`@decorator\` is a closure (or a closure factory) wrapping the function
- **Callbacks**: event handlers closing over app state
- **Memoization**: \`functools.lru_cache\` is literally a closure-based cache

The dark side: cells create reference cycles if the closure references its own function, and \`__closure__\` contents are invisible to casual readers — name things well.`,
        },
        {
          id: "use-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def multiplier(factor):
    def scale(x):
        return x * factor
    return scale

double = multiplier(2)
triple = multiplier(3)
print(double(5), triple(5))   # prints: 10 15`,
        },
        {
          id: "use-class",
          type: "realCase",
          title: "The settings dict that wasn't",
          situation: "A config module exposed make_loader(path) returning a load() function; tests needed to swap the path per test.",
          problem: "Tests mutated a module-global PATH and raced under pytest-xdist.",
          cause: "Global mutable state is shared by every caller — closures give each factory call its own cell.",
          fix: "Keep path inside the closure: each make_loader(path) call captures its own binding. No globals, no races, tests pass in parallel.",
        },
        {
          id: "q-factory",
          type: "question",
          ideaId: "factory-pattern",
          kind: "choice",
          prompt: "Why does make_adder(5) and make_adder(10) not interfere?",
          options: [
            { id: "cells", text: "Each call creates fresh closure cells for n" },
            { id: "global", text: "n is copied into the function" },
            { id: "stack", text: "The stack keeps them separate" },
          ],
          answerId: "cells",
          why: "Every invocation of the outer function creates new cells — that's what makes factories safe to call repeatedly.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Factories: outer function takes config, returns a configured callable",
      "Private state without classes — counters, accumulators, memoizers",
      "Fixing loop-variable capture: lambda i=i: ... or a factory arg",
      "nonlocal when an inner function must update enclosing state",
    ],
    avoid: [
      "nonlocal/global when a class attribute or dict would be clearer",
      "Deeply nested closures — three levels of 'which scope?' hurts readability",
      "Relying on late binding for per-iteration values — bind explicitly",
    ],
  },

  explain: {
    prompt: "Explain what a closure captures, why loop lambdas all see the final value, and when to use nonlocal.",
    modelAnswer:
      "A closure is a function that keeps references to the local variables of the scope where it was defined — Python stores them in cell objects that outlive the enclosing call. It captures the variable binding, not a snapshot, so all closures created in a loop share the same cell and see its final value (the classic [lambda: i for i in range(3)] → [2,2,2] bug; fix with a default arg or factory parameter). Reading an outer variable works automatically, but assigning inside the inner function creates a local unless you declare nonlocal, which redirects writes to the nearest enclosing function scope — it requires an actual binding there or you get a compile-time SyntaxError. Closures power factories, decorators, memoization and private state.",
  },

  reviewQuestions: [
    {
      id: "r-late-binding",
      ideaId: "late-binding",
      kind: "predict",
      prompt: "fs = [lambda x=i: x for i in range(3)]; [f() for f in fs] =",
      options: [
        { id: "012", text: "[0, 1, 2]" },
        { id: "222", text: "[2, 2, 2]" },
        { id: "err", text: "TypeError" },
      ],
      answerId: "012",
      why: "x=i is a default argument evaluated at def time — each lambda gets its own copy of i's value.",
      difficulty: 2,
    },
    {
      id: "r-nonlocal",
      ideaId: "nonlocal-write",
      kind: "choice",
      prompt: "Inside inner(), `nonlocal x` followed by x = 5 writes to:",
      options: [
        { id: "enclosing", text: "The nearest enclosing function scope that defines x" },
        { id: "global", text: "Module scope" },
        { id: "local", text: "inner's own locals" },
      ],
      answerId: "enclosing",
      why: "nonlocal targets enclosing function scopes; global targets module scope — they're different keywords.",
      difficulty: 1,
    },
    {
      id: "r-closure-life",
      ideaId: "closure-capture",
      kind: "choice",
      prompt: "After make_adder(5) returns, the inner add function's reference to n survives because:",
      options: [
        { id: "cell", text: "n lives in a closure cell kept alive by add.__closure__" },
        { id: "copy", text: "n was copied into add" },
        { id: "global", text: "n became a global" },
      ],
      answerId: "cell",
      why: "Closure cells hold the bindings; the function object references them, keeping them alive past the outer call.",
      difficulty: 2,
    },
    {
      id: "r-nonlocal-syntax",
      ideaId: "nonlocal-write",
      kind: "find-bug",
      prompt: "def f():\n    def g():\n        nonlocal missing\n        missing = 1\nWhat happens at import time?",
      options: [
        { id: "syntax", text: "SyntaxError — no enclosing binding for 'missing'" },
        { id: "ok", text: "Nothing — error only if g() runs" },
        { id: "name", text: "NameError at call time" },
      ],
      answerId: "syntax",
      why: "nonlocal is resolved at compile time; with no enclosing binding it's a SyntaxError before the code ever runs.",
      difficulty: 2,
    },
  ],

  summary: [
    "Closures capture variable bindings (cells), not values — they outlive the enclosing call",
    "Loop lambdas share one cell → all see the final value; bind per-iteration explicitly",
    "nonlocal writes to the nearest enclosing function scope; needs a real binding there",
    "global writes to module scope — different keyword, different target",
    "Factories (function returning function) are the core closure pattern",
  ],

  sources: [
    { label: "Python docs: 4.2.2 Resolution of names — scopes and namespaces", url: "https://docs.python.org/3/reference/executionmodel.html#resolution-of-names" },
    { label: "Python docs: nonlocal statement", url: "https://docs.python.org/3/reference/simple_stmts.html#the-nonlocal-statement" },
    { label: "Real Python: Python Closures", url: "https://realpython.com/python-closures/" },
    { label: "PEP 3104 — Nonlocal names", url: "https://peps.python.org/pep-3104/" },
  ],
};
