// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-scope",
  title: "Name resolution: LEGB and functions as objects",
  mystery: "A config loader read settings['theme'] and got 'dark' even though the caller passed theme='light'. The variable was right there, two lines above the call. Where did Python actually look?",
  minutes: 30,
  lang: "python",
  requires: ["py-references-mutability"],

  shortAnswer:
    "When Python meets a name, it searches four scopes in order: Local, then Enclosing, then Global, then Built-in (LEGB). The first match wins. Functions are ordinary objects: def binds a name to a function object you can pass, return, store in a list or attach attributes to.",

  ideas: [
    { id: "legb-order", text: "Name lookup goes Local → Enclosing → Global → Built-in; the first scope containing the name wins" },
    { id: "local-per-call", text: "Each call gets a fresh local scope; locals vanish when the function returns" },
    { id: "global-keyword", text: "global x inside a function rebinds the module-level name instead of creating a local" },
    { id: "functions-are-objects", text: "def binds a name to a function object; functions can be arguments, return values, dict values and list items" },
    { id: "late-binding", text: "A function sees the variable's value at call time, not the value it had when def ran" },
  ],

  misconceptions: [
    {
      id: "local-is-global",
      belief: "a name defined at module level is visible inside every function, so functions can just use it",
      correction: "Module-level names ARE visible — through the Global step of LEGB. The trap is the opposite: assigning inside a function creates a local unless you declare global, so reading a global works but writing one silently makes a local.",
    },
    {
      id: "def-is-keyword-magic",
      belief: "def is a special declaration, not an expression that produces a value",
      correction: "def is executable code that creates a function object and binds it to a name. The object behaves like any other value: f = make_adder(2) works because functions can be returned.",
    },
    {
      id: "value-at-def-time",
      belief: "a function captures the values of the names it uses when it is defined",
      correction: "Names are resolved when the function is CALLED. If a global changes between def and call, the function sees the new value.",
    },
  ],

  sections: [
    {
      id: "legb",
      title: "LEGB: the four scopes, in order",
      simpler:
        "When Python sees a name, it asks four rooms in order: 'is it in this function?', 'in the function that made this one?', 'at the top of the file?', 'is it a built-in like len?'. First room with the name wins.",
      blocks: [
        {
          id: "legb-1",
          type: "text",
          body: `Python resolves every name by searching four scopes, innermost first:

- **L — Local**: names bound inside the current function (parameters count)
- **E — Enclosing**: names in the scope of the function that defined this one (closures)
- **G — Global**: names at module level
- **B — Built-in**: \`len\`, \`print\`, \`str\` and friends

The first scope that contains the name answers. This is why a local variable can shadow a global of the same name — and why \`x = 1\` inside a function makes \`x\` local for the WHOLE function, even on lines before the assignment.`,
        },
        {
          id: "legb-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `theme = "dark"          # global

def show():
    print(theme)   # no local 'theme', so LEGB finds the global

show()            # prints: dark

def broken():
    print(theme)   # UnboundLocalError!
    theme = "light"  # makes 'theme' local for the whole function

# broken() crashes: 'theme' is local everywhere in broken(),
# so the print runs before the local is assigned.`,
        },
        {
          id: "legb-global",
          type: "code",
          lang: "python",
          runnable: false,
          source: `count = 0

def bump():
    global count
    count += 1        # rebinds the global, not a local

bump()
bump()
print(count)          # prints: 2

# Without 'global', count += 1 would raise UnboundLocalError:
# 'count' would be a local, read before assignment.`,
        },
        {
          id: "q-shadow",
          type: "question",
          ideaId: "legb-order",
          kind: "predict",
          prompt: "What does this print?",
          code: `x = "global"

def f():
    x = "local"
    print(x)

f()
print(x)`,
          options: [
            { id: "local-global", text: "local, then global" },
            { id: "global-twice", text: "global, then global" },
            { id: "err", text: "UnboundLocalError" },
          ],
          answerId: "local-global",
          why: "Inside f, x is local (assigned in the function), so print sees 'local'. Outside, x is the global 'global'. Assignment inside a function never touches the global without the global keyword.",
          difficulty: 1,
        },
        {
          id: "q-unbound",
          type: "question",
          ideaId: "local-per-call",
          kind: "find-bug",
          prompt: "AI wrote this counter. What happens on the first call?",
          code: `total = 0

def add(n):
    total += n
    return total

print(add(5))`,
          options: [
            { id: "unbound", text: "UnboundLocalError: 'total' is local and read before assignment" },
            { id: "five", text: "5" },
            { id: "ten", text: "10" },
          ],
          answerId: "unbound",
          why: "Because total is assigned inside add, Python treats it as local everywhere in the function — the += reads the local before it exists. Fix: declare `global total`, or better, return the new value and keep state outside.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "enclosing",
      title: "Enclosing scope and closures (preview)",
      simpler:
        "A function defined inside another function can still see the outer function's variables after the outer one has returned. Those remembered variables are called a closure.",
      blocks: [
        {
          id: "enclosing-1",
          type: "text",
          body: `When a function is defined inside another, the inner function's **Enclosing** scope is the outer function's locals. Python keeps those variables alive as long as the inner function exists — that is a **closure**.

Decorators, callbacks and factories all rely on this. The full mechanics (including \`nonlocal\`) are their own topic later in the track; the key fact for now is that LEGB's E step is what makes

\`\`\`python
def make_counter():
    n = 0
    def inc():
        nonlocal n
        n += 1
        return n
    return inc
\`\`\`

work: \`inc\` remembers \`n\` even after \`make_counter\` returns.`,
        },
        {
          id: "enclosing-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def outer():
    prefix = "user-"

    def label(i):
        return prefix + str(i)   # 'prefix' comes from enclosing scope

    return label

f = outer()
print(f(7))   # prints: user-7  — outer() already returned`,
        },
        {
          id: "enclosing-note",
          type: "compare",
          wrong: `def make():
    x = 1
    def get():
        return x
    x = 99          # changed before get() is ever called
    return get

print(make()())   # prints 99, not 1`,
          right: `def make():
    x = 1
    def get():
        return x
    return get      # return before rebinding

print(make()())   # prints 1`,
          why: "Names resolve at call time against the cell, not a snapshot at def time. get() sees whatever x holds when it runs.",
        },
        {
          id: "q-late-binding",
          type: "question",
          ideaId: "late-binding",
          kind: "predict",
          prompt: "What does this print?",
          code: `funcs = []
for i in range(3):
    funcs.append(lambda: i)

print([f() for f in funcs])`,
          options: [
            { id: "222", text: "[2, 2, 2]" },
            { id: "012", text: "[0, 1, 2]" },
            { id: "err", text: "NameError" },
          ],
          answerId: "222",
          why: "All three lambdas share the same loop variable i, resolved at call time — after the loop it is 2. (The fix, default-arg binding `lambda i=i: i`, comes with closures.)",
          difficulty: 3,
        },
      ],
    },
    {
      id: "functions-objects",
      title: "Functions are objects",
      simpler:
        "A def statement is just code that builds a function and puts its name on it — like assigning any other value. Once it is a value, you can hand it to other code.",
      blocks: [
        {
          id: "objects-1",
          type: "text",
          body: `\`def f(x): ...\` does two things: creates a function object, then binds the name \`f\` to it. From then on \`f\` is an ordinary value:

- pass it: \`sorted(xs, key=len)\`, \`map(f, xs)\`
- return it: factories like \`make_multiplier(3)\` return a function
- store it: \`handlers = {"save": save}\`, \`funcs.append(f)\`
- inspect it: \`f.__name__\`, \`f.__doc__\`, \`f.__module__\`

This is why higher-order functions exist: \`sorted\`, \`map\`, \`filter\` and \`functools.reduce\` all take functions as arguments.`,
        },
        {
          id: "objects-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def greet(name):
    return f"hi {name}"

# functions as values
names = ["ada", "bob"]
print(list(map(greet, names)))     # prints: ['hi ada', 'hi bob']

registry = {"greet": greet}
print(registry["greet"]("cy"))     # prints: hi cy

print(greet.__name__)               # prints: greet`,
        },
        {
          id: "objects-factory",
          type: "realCase",
          title: "The 'remember my settings' button factory",
          situation: "A UI toolkit needed buttons that each remembered their own label color. The dev wrote one function per color: red_button(), blue_button(), green_button().",
          problem: "Adding a fifth color meant copying a whole function and renaming it — and the copies drifted out of sync when the click handler changed.",
          cause: "They treated each variant as new code instead of one function factory returning configured function objects.",
          fix: "Write make_button(color) that returns a closure over color. Each call produces a distinct function object with its own remembered value.",
        },
        {
          id: "objects-factory-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def make_multiplier(factor):
    def multiply(x):
        return x * factor
    return multiply

double = make_multiplier(2)
triple = make_multiplier(3)

print(double(5), triple(5))   # prints: 10 15
print(double.__name__)        # prints: multiply — each has its own closure`,
        },
        {
          id: "q-hof",
          type: "question",
          ideaId: "functions-are-objects",
          kind: "choice",
          prompt: "Which line passes a function as an argument?",
          options: [
            { id: "key", text: "sorted(words, key=len)" },
            { id: "call", text: "sorted(words, len())" },
            { id: "str", text: "sorted(words, 'len')" },
          ],
          answerId: "key",
          why: "key expects a function object; len (no parens) is the function. len() would call it with no args and crash; 'len' is just a string.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "pitfalls",
      title: "Where scope bites in real code",
      simpler:
        "Two classic accidents: a function that reads a global that later changes, and a 'global' that was meant to be a local copy.",
      blocks: [
        {
          id: "pitfalls-1",
          type: "text",
          body: `The two LEGB accidents that fill bug trackers:

1. **Silent local**: you assign to a name inside a function meaning to update the global, forget \`global\`, and either get UnboundLocalError (on read-then-write) or quietly create a local nobody else sees.

2. **Shared mutable global**: a module-level \`CACHE = {}\` or \`USERS = []\` is one object shared by every caller. Functions that append to it mutate shared state — fine for a real cache, a disaster when tests or requests expect isolation.

The discipline: keep state in parameters and return values; reach for \`global\` only for genuine module-level configuration like a logger or a constant table.`,
        },
        {
          id: "pitfalls-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `REGISTRY = {}

def register(name, fn):
    REGISTRY[name] = fn      # mutates the shared dict: fine, it's a registry

def reset():
    REGISTRY.clear()         # ...but now EVERY caller's registry is empty

# Better: keep the dict local and return it, or use a class instance`,
        },
        {
          id: "pitfalls-case",
          type: "realCase",
          title: "The settings dict that leaked between requests",
          situation: "A small web app kept `current_user = {}` at module level. Each request handler did `current_user.update(session)` then rendered the page.",
          problem: "Under concurrent traffic, user A's page sometimes rendered with user B's name — the classic shared-global bug.",
          cause: "The module-level dict was one object shared by every request. update() mutated it in place; there was no per-request copy.",
          fix: "Pass the user dict as a parameter (or build a fresh dict per request). Globals are for things that genuinely are global — config, loggers — never per-request data.",
        },
        {
          id: "q-global-ok",
          type: "question",
          ideaId: "global-keyword",
          kind: "choice",
          prompt: "Which use of a module-level name is a legitimate global?",
          options: [
            { id: "logger", text: "A logger or config object every function may read" },
            { id: "request", text: "The current request's user data" },
            { id: "counter", text: "A hit counter each handler increments" },
          ],
          answerId: "logger",
          why: "Globals are for shared, process-wide resources. Per-request state must live in parameters/locals, or concurrent requests corrupt each other.",
          difficulty: 1,
        },
        {
          id: "q-builtin-shadow",
          type: "question",
          ideaId: "legb-order",
          kind: "predict",
          prompt: "What does this print?",
          code: `len = 5
print(len)`,
          options: [
            { id: "five", text: "5" },
            { id: "err", text: "TypeError: 'int' object is not callable" },
            { id: "builtin", text: "<built-in function len>" },
          ],
          answerId: "five",
          why: "The global len shadows the built-in. It is legal Python — just a terrible idea, since len() stops working in that module.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Trace a name bug by asking 'which scope first contains this name?' — LEGB order",
      "Declare global only for true module-level state (loggers, registries, config)",
      "Pass functions as values: key=, callbacks, map/filter, handler dicts",
      "Return functions from factories when each instance needs its own remembered state",
    ],
    avoid: [
      "Assigning to a name inside a function and expecting it to update a global",
      "Module-level mutable state for per-request or per-test data",
      "Naming variables after builtins (len, str, list) — LEGB will let you, and pain follows",
    ],
  },
  explain: {
    prompt: "A function printed a stale global value even though the caller passed the right argument name. Explain how LEGB lookup works and how to fix it.",
    modelAnswer:
      "Python resolves each name by searching Local, then Enclosing, then Global, then Built-in scopes, first match wins. If the function's parameter or local had a different name than the global it read, the global won by default — or worse, an assignment inside the function made the name local everywhere, producing UnboundLocalError on early reads. The fix is to match names deliberately: use the parameter, or declare `global name` when you truly mean the module-level binding. Remember functions are objects resolved at call time, so a function sees whatever the global holds when it runs, not when it was defined.",
  },

  reviewQuestions: [
    {
      id: "r-legb",
      ideaId: "legb-order",
      kind: "predict",
      prompt: "What does this print?",
      code: `v = "g"
def f():
    v = "l"
    def g():
        return v
    return g()
print(f(), v)`,
      options: [
        { id: "lg", text: "l g" },
        { id: "gg", text: "g g" },
        { id: "ll", text: "l l" },
      ],
      answerId: "lg",
      why: "Inside f, v is local; g's enclosing scope is f, so g sees 'l'. Outside, v is the global 'g'.",
      difficulty: 2,
    },
    {
      id: "r-function-value",
      ideaId: "functions-are-objects",
      kind: "choice",
      prompt: "What does `def` actually do at runtime?",
      options: [
        { id: "object", text: "Creates a function object and binds the name to it" },
        { id: "keyword", text: "Declares a special function type the compiler treats differently" },
        { id: "copy", text: "Copies the function body into the caller's scope" },
      ],
      answerId: "object",
      why: "def is executable code producing a first-class object; the name is just a binding, like any other assignment.",
      difficulty: 1,
    },
    {
      id: "r-global-trap",
      ideaId: "global-keyword",
      kind: "find-bug",
      prompt: "This is meant to count calls module-wide. What goes wrong?",
      code: `calls = 0
def track():
    calls += 1
    return calls`,
      options: [
        { id: "unbound", text: "UnboundLocalError — 'calls' is treated as local" },
        { id: "works", text: "It works; calls becomes global automatically" },
        { id: "none", text: "It returns None" },
      ],
      answerId: "unbound",
      why: "Assignment makes calls local for the whole function; += reads it before assignment. Declare `global calls` first — or return state instead.",
      difficulty: 2,
    },
    {
      id: "r-builtin",
      ideaId: "legb-order",
      kind: "choice",
      prompt: "A module defines `id = 'x'` at top level. What happens to the built-in id()?",
      options: [
        { id: "shadow", text: "The global shadows it; id() raises TypeError in that module" },
        { id: "kept", text: "Nothing; built-ins always win over globals" },
        { id: "err", text: "SyntaxError at import" },
      ],
      answerId: "shadow",
      why: "Global scope is searched before Built-in, so the module's id hides the builtin for the rest of that file.",
      difficulty: 1,
    },
  ],

  summary: [
    "LEGB: Local → Enclosing → Global → Built-in; first match wins",
    "Assignment inside a function makes the name local for the whole function — read-before-assign raises UnboundLocalError",
    "global x rebinds the module-level name; use it only for true shared state",
    "def creates a function object bound to a name; functions are first-class values",
    "Names resolve at call time, so closures and globals see current values, not snapshots",
  ],

  sources: [
    { label: "Python docs: Execution model — naming and binding", url: "https://docs.python.org/3/reference/executionmodel.html#naming-and-binding" },
    { label: "Python docs: The Python tutorial — defining functions", url: "https://docs.python.org/3/tutorial/controlflow.html#defining-functions" },
    { label: "Real Python: Python scopes: LEGB rule and how to use nonlocal and global", url: "https://realpython.com/python-scope-legb-rule/" },
    { label: "Python docs: Built-in functions", url: "https://docs.python.org/3/library/functions.html" },
  ],
};
