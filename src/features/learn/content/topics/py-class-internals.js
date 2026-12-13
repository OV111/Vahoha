// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-class-internals",
  title: "The object model: MRO and dunder methods",
  mystery: "A class inherited from two parents that both defined speak(). It printed the grandparent's version — a class neither parent mentioned. Python picked it anyway. How?",
  minutes: 35,
  lang: "python",
  requires: ["py-types-truthiness"],

  shortAnswer:
    "Every class has a Method Resolution Order — a linear list of its ancestors that C3 linearization computes — and attribute lookup walks that list left to right. Dunder methods (__init__, __str__, __len__, __eq__...) are how Python's syntax calls your class's behavior: print(x) calls __str__, len(x) calls __len__, x + y calls __add__.",

  ideas: [
    { id: "mro-list", text: "cls.__mro__ is the linearized ancestor order; instance.attr searches it left to right, first hit wins" },
    { id: "c3-linearization", text: "C3 merges each parent's MRO preserving local precedence and monotonicity; super() follows it" },
    { id: "diamond-problem", text: "In multiple inheritance the same ancestor can appear via several paths; C3 keeps it once, in the right position" },
    { id: "dunder-protocol", text: "Operators and builtins call dunder methods: len→__len__, str→__str__, ==→__eq__, iter→__iter__" },
    { id: "new-vs-init", text: "__new__ creates the object, __init__ initializes it; almost all classes only need __init__" },
  ],

  misconceptions: [
    {
      id: "mro-is-bfs",
      belief: "method lookup is breadth-first: check the class, then all parents, then all grandparents",
      correction: "MRO is a single linear order computed by C3, not a tree walk. In a diamond, a grandparent can come AFTER a parent's sibling — exactly the surprise in the mystery.",
    },
    {
      id: "str-is-repr",
      belief: "__str__ and __repr__ are the same thing",
      correction: "__repr__ is the developer-facing exact form (used in the REPL and containers); __str__ is the user-facing friendly form (used by print and str()). Define __repr__ always; __str__ optionally.",
    },
    {
      id: "init-is-constructor",
      belief: "__init__ creates the object",
      correction: "__new__ creates and returns the instance; __init__ only initializes it. Override __new__ only for immutable types or custom allocation — nearly everything else uses __init__.",
    },
  ],

  sections: [
    {
      id: "mro",
      title: "Method Resolution Order",
      simpler:
        "When two parents both have a method with the same name, Python needs a tie-break rule. It computes one flat list of all ancestors — the MRO — and walks it in order. First definition found wins.",
      blocks: [
        {
          id: "mro-1",
          type: "text",
          body: `Every new-style class gets a **Method Resolution Order**: a linear list of itself plus all ancestors, computed by the **C3 linearization** algorithm when the class is created. You can inspect it:

\`\`\`python
class A: ...
class B(A): ...
class C(A): ...
class D(B, C): ...

print(D.__mro__)
# (<class 'D'>, <class 'B'>, <class 'C'>, <class 'A'>, <class 'object'>)
\`\`\`

Attribute lookup on an instance walks that list left to right: \`d.method()\` finds the first class in the MRO that defines \`method\`. \`super()\` inside a method continues the search from the NEXT class in the MRO — which is why \`super()\` in a diamond can skip a parent you expected.`,
        },
        {
          id: "mro-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Grandparent:
    def who(self): return "grandparent"

class Parent1(Grandparent):
    def who(self): return "parent1"

class Parent2(Grandparent):
    pass                      # inherits grandparent's who()

class Child(Parent1, Parent2):
    pass

c = Child()
print(c.who())          # prints: parent1
print(Child.__mro__)
# (Child, Parent1, Parent2, Grandparent, object)
# Parent2 comes BEFORE Grandparent even though it didn't override who —
# that's why Parent2's inherited grandparent version loses to Parent1's.`,
        },
        {
          id: "mro-super",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class A:
    def describe(self): return "A"

class B(A):
    def describe(self): return "B+" + super().describe()

class C(A):
    def describe(self): return "C+" + super().describe()

class D(B, C): pass

print(D().describe())   # prints: B+C+A
# D's MRO: D, B, C, A, object — each super() steps to the next one`,
        },
        {
          id: "q-mro",
          type: "question",
          ideaId: "mro-list",
          kind: "predict",
          prompt: "What is `Child.__mro__` for `class Child(Left, Right)` where Left and Right both inherit Base?",
          options: [
            { id: "lrb", text: "(Child, Left, Right, Base, object)" },
            { id: "lbr", text: "(Child, Left, Base, Right, object)" },
            { id: "rbl", text: "(Child, Right, Base, Left, object)" },
          ],
          answerId: "lrb",
          why: "C3 preserves the order parents are listed (Left before Right) and defers the shared ancestor Base until after both parents.",
          difficulty: 2,
        },
        {
          id: "q-super",
          type: "question",
          ideaId: "c3-linearization",
          kind: "choice",
          prompt: "Inside B.describe, `super().describe()` in a D(B, C) hierarchy calls:",
          options: [
            { id: "next-mro", text: "The next class in D's MRO that defines describe — C, not necessarily A" },
            { id: "parent", text: "Always the direct parent class B inherits from" },
            { id: "self", text: "B.describe again, recursively" },
          ],
          answerId: "next-mro",
          why: "super() follows the instance's MRO from the current class onward — cooperative multiple inheritance depends on this.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "dunder",
      title: "Dunder methods: Python's syntax hooks",
      simpler:
        "Names like __len__ and __str__ are not decoration — every operator and builtin has a dunder it calls. len(x) literally runs x.__len__().",
      blocks: [
        {
          id: "dunder-1",
          type: "text",
          body: `**Dunder** (double-underscore) methods implement Python's protocols. The syntax is sugar for a method call:

| You write | Python calls |
|---|---|
| \`len(x)\` | \`x.__len__()\` |
| \`str(x)\`, \`print(x)\` | \`x.__str__()\` (falls back to \`__repr__\`) |
| \`x == y\` | \`x.__eq__(y)\` |
| \`x + y\` | \`x.__add__(y)\` |
| \`for i in x\` | \`iter(x)\` → \`x.__iter__()\` |
| \`x[0]\` | \`x.__getitem__(0)\` |
| \`with x\` | \`x.__enter__()\` / \`x.__exit__()\` |
| \`repr(x)\` | \`x.__repr__()\` |

Define them and your class works with builtins, operators, loops and context managers — no special registration needed. This is **duck typing made concrete**: the protocol IS the dunder.`,
        },
        {
          id: "dunder-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Vector:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __add__(self, other):
        return Vector(self.x + other.x, self.y + other.y)

    def __len__(self):
        return 2

    def __repr__(self):
        return f"Vector({self.x}, {self.y})"

v = Vector(1, 2) + Vector(3, 4)
print(v)          # prints: Vector(4, 6)  — __repr__ via print fallback
print(len(v))     # prints: 2             — __len__
print(v == v)     # prints: False         — default __eq__ is identity!`,
        },
        {
          id: "dunder-eq",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Money:
    def __init__(self, cents):
        self.cents = cents

    def __eq__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return self.cents == other.cents

    def __hash__(self):
        return hash(self.cents)

print(Money(100) == Money(100))   # prints: True
print(Money(100) == 100)          # prints: False
# defining __eq__ sets __hash__ to None unless you define it —
# unhashable objects can't go in sets or dict keys`,
        },
        {
          id: "dunder-case",
          type: "realCase",
          title: "The vector class that 'wasn't iterable'",
          situation: "A graphics lib defined Vector with x, y attributes and __getitem__ for indexing, but `for c in v` raised TypeError.",
          problem: "Old-style iteration needed both __getitem__ AND IndexError on out-of-range; the class raised a custom error instead.",
          cause: "Iteration protocol details: __getitem__-based iteration only works if it raises IndexError at the end. The class raised ValueError, breaking the protocol silently.",
          fix: "Define __iter__ returning an iterator (or yield from a generator method). Explicit protocols beat relying on fallback behavior.",
        },
        {
          id: "q-dunder",
          type: "question",
          ideaId: "dunder-protocol",
          kind: "predict",
          prompt: "A class defines __len__ returning 3 but no __str__ or __repr__. What does `print(obj)` show?",
          options: [
            { id: "default", text: "The default <__main__.X object at 0x...> repr" },
            { id: "three", text: "3" },
            { id: "err", text: "TypeError" },
          ],
          answerId: "default",
          why: "print calls __str__, which falls back to __repr__, which falls back to the default object repr. __len__ has nothing to do with it.",
          difficulty: 1,
        },
        {
          id: "q-eq-hash",
          type: "question",
          ideaId: "dunder-protocol",
          kind: "find-bug",
          prompt: "AI made Money comparable but forgot __hash__. What breaks?",
          code: `m = Money(100)
seen = {m}
print(Money(100) in seen)`,
          options: [
            { id: "unhashable", text: "TypeError: unhashable type — defining __eq__ sets __hash__ to None" },
            { id: "false", text: "False" },
            { id: "true", text: "True" },
          ],
          answerId: "unhashable",
          why: "Python sets __hash__ = None when you define __eq__ without __hash__, because equal objects must hash equal — a rule Python can't verify for you. Define both or neither.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "new-init",
      title: "Construction: __new__ and __init__",
      simpler:
        "Two hooks run when you call a class: __new__ makes the empty object, __init__ fills it in. You almost always write only __init__.",
      blocks: [
        {
          id: "new-1",
          type: "text",
          body: `Calling \`Point(1, 2)\` runs two methods:

1. \`Point.__new__(Point)\` — creates and returns the bare instance (usually inherited from \`object\`, which allocates memory)
2. \`Point.__init__(instance, 1, 2)\` — initializes it; its return value is ignored (must be None)

\`__init__\` is where your fields go. Override \`__new__\` only for special cases: immutable built-in-like types, singletons, or returning a different class's instance. If \`__new__\` returns something that isn't an instance of the class, \`__init__\` is skipped entirely.`,
        },
        {
          id: "new-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Point:
    def __new__(cls, *args, **kwargs):
        print("new: creating")
        return super().__new__(cls)

    def __init__(self, x, y):
        print("init: filling")
        self.x, self.y = x, y

p = Point(1, 2)
# prints: new: creating
# prints: init: filling

# __init__ must return None:
# def __init__(self): return 42  -> TypeError`,
        },
        {
          id: "new-case",
          type: "realCase",
          title: "The factory disguised as __init__",
          situation: "A caching layer wanted Point(1,2) to return the SAME object for equal coordinates. The dev put the cache check inside __init__.",
          problem: "It couldn't work: __init__ runs AFTER __new__ already made a fresh object — caching there returns the wrong instance.",
          cause: "Object identity is decided in __new__, before __init__ runs. You cannot 'return a different object' from __init__.",
          fix: "Move the logic to __new__ (return the cached instance) or use a factory function / functools.lru_cache on a builder.",
        },
        {
          id: "q-new-init",
          type: "question",
          ideaId: "new-vs-init",
          kind: "choice",
          prompt: "You want MyClass(x) to sometimes return a pre-existing shared instance. Where does that logic belong?",
          options: [
            { id: "new", text: "__new__ — it controls which object gets returned" },
            { id: "init", text: "__init__ — it runs on every construction" },
            { id: "call", text: "__call__ on the metaclass only" },
          ],
          answerId: "new",
          why: "__new__ decides the instance; __init__ only initializes whatever __new__ returned. Returning an existing object from __new__ skips __init__ for it.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Inspect cls.__mro__ when 'which method runs?' is unclear in multiple inheritance",
      "super() for cooperative calls along the MRO — especially in mixins",
      "Dunder methods to make a class work with len/str/iter/operators/with",
      "__repr__ on every class; __str__ when a friendlier form is needed",
      "__eq__ + __hash__ together, or neither",
    ],
    avoid: [
      "Multiple inheritance for code reuse — prefer composition or mixins with cooperative super()",
      "Relying on __getitem__-only iteration (IndexError protocol is fragile)",
      "Overriding __new__ unless you know why (immutables, singletons)",
      "Defining __eq__ without __hash__ when instances go in sets/dicts",
    ],
  },

  explain: {
    prompt: "Explain how Python decides which speak() runs for an instance of a diamond-shaped hierarchy, and how super() fits in.",
    modelAnswer:
      "Each class gets a linear MRO computed by C3 at class creation: the class itself, then its parents in listed order, with shared ancestors deferred until after all paths that reach them. Attribute lookup walks that list and the first definition wins — which is why a parent that didn't override a method can still 'win' over a grandparent: it sits earlier in the MRO and inherits the grandparent's version. super() doesn't mean 'the parent class'; it means 'the next class in this instance's MRO', which is what makes cooperative multiple inheritance work — each class in the chain can call super() and the chain continues correctly even in diamonds.",
  },

  reviewQuestions: [
    {
      id: "r-mro",
      ideaId: "mro-list",
      kind: "predict",
      prompt: "class A: pass / class B(A): pass / class C(B): pass. What is C.__mro__?",
      options: [
        { id: "ok", text: "(C, B, A, object)" },
        { id: "ba", text: "(C, A, B, object)" },
        { id: "obj", text: "(C, object, B, A)" },
      ],
      answerId: "ok",
      why: "Single inheritance is a simple chain: most-derived first, object last.",
      difficulty: 1,
    },
    {
      id: "r-dunder-call",
      ideaId: "dunder-protocol",
      kind: "choice",
      prompt: "What does `for x in obj` actually call first?",
      options: [
        { id: "iter", text: "iter(obj), which calls obj.__iter__()" },
        { id: "getitem", text: "obj[0] via __getitem__ only" },
        { id: "len", text: "obj.__len__()" },
      ],
      answerId: "iter",
      why: "for calls iter() → __iter__ (or falls back to __getitem__ protocol). __len__ is unrelated.",
      difficulty: 1,
    },
    {
      id: "r-eq-hash",
      ideaId: "dunder-protocol",
      kind: "find-bug",
      prompt: "A class defines __eq__ but instances can't be added to a set. Why?",
      options: [
        { id: "hash-none", text: "Defining __eq__ sets __hash__ to None unless you define it too" },
        { id: "eq-only", text: "Sets require __lt__ as well" },
        { id: "bug", text: "It's a Python bug" },
      ],
      answerId: "hash-none",
      why: "Equal objects must hash equal; Python can't verify your __eq__, so it disables hashing to keep sets/dicts correct.",
      difficulty: 2,
    },
    {
      id: "r-new",
      ideaId: "new-vs-init",
      kind: "choice",
      prompt: "__init__ returns a value. What happens?",
      options: [
        { id: "typeerror", text: "TypeError: __init__() should return None" },
        { id: "ignored", text: "It's ignored silently" },
        { id: "returned", text: "The class call returns it" },
      ],
      answerId: "typeerror",
      why: "__init__ must return None; a non-None return raises TypeError. Object creation belongs to __new__.",
      difficulty: 1,
    },
  ],

  summary: [
    "MRO is a flat ancestor list from C3 linearization; attribute lookup walks it left to right",
    "super() means 'next in the MRO', enabling cooperative multiple inheritance",
    "Dunder methods implement protocols: len→__len__, iter→__iter__, ==→__eq__, with→__enter__/__exit__",
    "__new__ creates the instance, __init__ initializes it; __init__ must return None",
    "Define __eq__ and __hash__ together; __repr__ on every class",
  ],

  sources: [
    { label: "Python docs: 3. Data model — special method names", url: "https://docs.python.org/3/reference/datamodel.html#special-method-names" },
    { label: "Python docs: 3. Data model — customizing class creation / MRO", url: "https://docs.python.org/3/reference/datamodel.html#the-metaclass-of-a-class" },
    { label: "Python docs: super()", url: "https://docs.python.org/3/library/functions.html#super" },
    { label: "Real Python: Super() considered super!", url: "https://realpython.com/python-super/" },
  ],
};
