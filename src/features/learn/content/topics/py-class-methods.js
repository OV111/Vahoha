// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-class-methods",
  title: "@classmethod, @staticmethod and alternative constructors",
  mystery: "A Date class needed to build instances from '2026-03-14' strings AND from timestamps — but __init__ only took year, month, day. The team added three positional args 'just in case'. What was the Pythonic answer?",
  minutes: 30,
  lang: "python",
  requires: ["py-class-internals"],

  shortAnswer:
    "@classmethod receives the class (cls) as first arg and is the idiomatic place for alternative constructors like Date.from_string(). @staticmethod receives no class or instance — it's a plain function that lives in the class's namespace for organization. Regular methods get self.",

  ideas: [
    { id: "three-kinds", text: "Instance methods get self, classmethods get cls, staticmethods get neither — three binding rules" },
    { id: "alt-constructors", text: "@classmethod is the standard pattern for from_x() constructors that return cls(...)" },
    { id: "cls-polymorphism", text: "cls lets a classmethod work on subclasses: Sub.from_string() returns a Sub, not a base" },
    { id: "staticmethod-namespace", text: "@staticmethod groups related functions under a class without giving them class access — utilities, not constructors" },
    { id: "no-self-trap", text: "A plain method missing self silently shifts every argument — the #1 class bug" },
  ],

  misconceptions: [
    {
      id: "classmethod-is-static",
      belief: "@classmethod and @staticmethod are interchangeable",
      correction: "classmethod gets cls (the actual class called — subclass-aware); staticmethod gets nothing. Use classmethod when you construct or touch class state; staticmethod for pure helpers.",
    },
    {
      id: "staticmethod-for-constructors",
      belief: "Alternative constructors should be @staticmethod returning ClassName(...)",
      correction: "Hardcoding the class name breaks subclasses. @classmethod with cls(...) returns the right type even when called on a subclass — that's its whole point.",
    },
    {
      id: "forgot-self",
      belief: "A method that doesn't use self doesn't need it in the signature",
      correction: "Every instance method's first parameter receives the instance regardless of use. Omitting 'self' shifts all arguments and produces baffling TypeErrors.",
    },
  ],

  sections: [
    {
      id: "three-kinds",
      title: "Three kinds of methods",
      simpler:
        "A method can get the instance (self), the class (cls), or nothing. Which one depends on what the method needs to touch.",
      blocks: [
        {
          id: "kinds-1",
          type: "text",
          body: `Python binds the first argument of a method differently by decorator:

- **Instance method** (no decorator): first arg is the instance — conventionally \`self\`
- **@classmethod**: first arg is the class itself — conventionally \`cls\`; called on the class OR an instance
- **@staticmethod**: no implicit first arg at all; behaves like a plain function stored on the class

The choice rule: needs instance data → self; needs to construct or read class-level things → cls; needs neither → staticmethod (or a module function).`,
        },
        {
          id: "kinds-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Counter:
    total = 0

    def bump(self):              # instance method: self
        self.total += 1

    @classmethod
    def from_names(cls, names):  # classmethod: cls
        c = cls()
        c.total = len(names)
        return c

    @staticmethod
    def is_valid(name):          # staticmethod: nothing
        return isinstance(name, str) and len(name) > 0

c = Counter.from_names(["a", "b"])
print(c.total)                  # prints: 2
print(Counter.is_valid("x"))    # prints: True`,
        },
        {
          id: "kinds-call",
          type: "text",
          body: `Call syntax is identical for all three — \`obj.method()\` or \`Class.method()\` — Python handles the binding. The differences only show inside:

- \`self\` exists only on instance methods; using it in a staticmethod is a NameError
- \`cls\` in a classmethod is the class the method was CALLED on — \`Sub.from_names()\` passes \`Sub\`, so \`cls(...)\` builds a Sub
- staticmethods can be called on instances too (\`c.is_valid("x")\`) — they just ignore it`,
        },
        {
          id: "q-binding",
          type: "question",
          ideaId: "three-kinds",
          kind: "predict",
          prompt: "class C: @staticmethod def f(x): return x * 2. What does C().f(3) return?",
          options: [
            { id: "six", text: "6" },
            { id: "err", text: "TypeError: f() takes 1 positional argument but 2 were given" },
            { id: "nine", text: "9" },
          ],
          answerId: "six",
          why: "staticmethod binds nothing — the instance is not passed. f receives only x=3 and returns 6.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "constructors",
      title: "@classmethod as alternative constructor",
      simpler:
        "When a class needs several ways to be built — from a string, from a dict, from a timestamp — each becomes a @classmethod named from_x that ends with return cls(...).",
      blocks: [
        {
          id: "ctor-1",
          type: "text",
          body: `The idiomatic pattern for 'many ways to build the same object':

\`\`\`python
@classmethod
def from_string(cls, s):
    year, month, day = map(int, s.split("-"))
    return cls(year, month, day)
\`\`\`

Rules that make it work:

- Name it \`from_<source>\` (from_string, from_dict, from_timestamp) — the convention everyone expects
- End with \`return cls(...)\`, never \`ClassName(...)\` — cls keeps subclasses correct
- It can do validation and raise ValueError before constructing
- __init__ stays the single canonical constructor; alternatives delegate to it`,
        },
        {
          id: "ctor-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Date:
    def __init__(self, year, month, day):
        self.year, self.month, self.day = year, month, day

    @classmethod
    def from_string(cls, s):
        parts = s.split("-")
        if len(parts) != 3:
            raise ValueError("expected YYYY-MM-DD")
        return cls(*map(int, parts))

    @classmethod
    def today(cls):
        import datetime
        d = datetime.date.today()
        return cls(d.year, d.month, d.day)

d = Date.from_string("2026-03-14")
print(d.year, d.month, d.day)   # prints: 2026 3 14`,
        },
        {
          id: "ctor-subclass",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Date: ...
class Timestamp(Date):
    @classmethod
    def from_string(cls, s):
        # cls is Timestamp when called as Timestamp.from_string
        obj = cls(*map(int, s.split("-")))
        obj.source = "string"
        return obj

t = Timestamp.from_string("2026-01-01")
print(type(t).__name__)   # prints: Timestamp — cls preserved the subclass`,
        },
        {
          id: "q-alt-ctor",
          type: "question",
          ideaId: "alt-constructors",
          kind: "choice",
          prompt: "Why does `return cls(...)` beat `return Date(...)` inside a classmethod?",
          options: [
            { id: "subclass", text: "cls is the called class — subclasses get their own type back" },
            { id: "style", text: "It's just a naming convention with no behavioral difference" },
            { id: "speed", text: "cls is faster" },
          ],
          answerId: "subclass",
          why: "cls binds to the class the method was invoked on. Date(...) hardcodes the base type and breaks subclass construction.",
          difficulty: 2,
        },
        {
          id: "q-from-name",
          type: "question",
          ideaId: "alt-constructors",
          kind: "choice",
          prompt: "The conventional name for a classmethod that builds an instance from a string is:",
          options: [
            { id: "from", text: "from_string" },
            { id: "parse", text: "parse — always" },
            { id: "create", text: "create_string" },
          ],
          answerId: "from",
          why: "from_<source> is the Python convention (from_dict, from_isoformat, fromtimestamp) — it signals 'alternative constructor'.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "staticmethod",
      title: "@staticmethod: namespace without binding",
      simpler:
        "A staticmethod is a plain function that happens to live inside a class — grouped with related code, but it gets no self and no cls. Reach for it when the logic belongs to the class conceptually but touches no instance or class state.",
      blocks: [
        {
          id: "static-1",
          type: "text",
          body: `\`@staticmethod\` stores a function on the class with NO binding — calling \`C.f(x)\` passes exactly \`x\`, nothing else. Use it for:

- **Pure helpers** related to the class: \`Vector.magnitude(x, y)\`, \`Date.is_leap(year)\`
- **Namespace organization**: keeping related functions under one name instead of loose module functions
- **Override points**: subclasses can replace the helper without touching instance code

It is NOT for constructors (use @classmethod so cls works) and NOT for anything needing instance state. If it doesn't touch self or cls, a module-level function is often equally good — staticmethod wins when the function is conceptually part of the class's API.`,
        },
        {
          id: "static-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Geometry:
    @staticmethod
    def distance(x1, y1, x2, y2):
        return ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5

    @staticmethod
    def midpoint(p, q):
        return ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)

print(Geometry.distance(0, 0, 3, 4))   # prints: 5.0
# also callable on an instance, with no self passed:
# g = Geometry(); g.distance(0,0,3,4) -> same 5.0`,
        },
        {
          id: "static-vs-module",
          type: "compare",
          wrong: `class User:
    @staticmethod
    def hash_password(pw):
        return bcrypt.hash(pw)

# called as User.hash_password(pw) — fine, but so is any module function`,
          right: `class User:
    @classmethod
    def hash_password(cls, pw):
        # cls available if hashing ever needs class config (cost factor, hasher choice)
        return bcrypt.hash(pw, rounds=cls.HASH_ROUNDS)`,
          why: "If the helper might need class-level configuration later, classmethod future-proofs it. Pure stateless utilities are fine as staticmethod or module functions.",
        },
        {
          id: "q-static",
          type: "question",
          ideaId: "staticmethod-namespace",
          kind: "choice",
          prompt: "When is @staticmethod the right choice over a module-level function?",
          options: [
            { id: "namespace", text: "When the helper is conceptually part of the class's API and subclasses may override it" },
            { id: "always", text: "Always — it's faster than a module function" },
            { id: "never", text: "Never — module functions are always better" },
          ],
          answerId: "namespace",
          why: "Staticmethods group related logic under the class and can be overridden per subclass. Module functions are equally valid for truly independent helpers.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "pitfalls",
      title: "The binding bugs",
      simpler:
        "The classic mistakes: forgetting self (arguments shift), using cls in a staticmethod (NameError), and calling classmethods on instances expecting different behavior.",
      blocks: [
        {
          id: "pit-1",
          type: "text",
          body: `The three binding bugs that fill tracebacks:

1. **Missing self**: \`def greet(name):\` inside a class — called as \`obj.greet("x")\`, Python passes obj as \`name\` and 'x' becomes an extra arg → TypeError. Always write \`def greet(self, name):\`.

2. **cls in staticmethod**: \`@staticmethod def f(): return cls()\` → NameError: cls is not defined. Only @classmethod receives cls.

3. **self in classmethod**: \`@classmethod def f(self): ...\` — the first arg is the CLASS, conventionally named cls. Naming it self works but lies about what it is.`,
        },
        {
          id: "pit-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Greeter:
    def hello(name):          # BUG: missing self
        return f"hi {name}"

Greeter().hello("ada")
# TypeError: hello() takes 1 positional argument but 2 were given
# (self=obj was passed as 'name', 'ada' was extra)

class Bad:
    @staticmethod
    def make():
        return cls()         # NameError: cls is not defined`,
        },
        {
          id: "pit-case",
          type: "realCase",
          title: "The decorator that ate self",
          situation: "A @classmethod was applied ABOVE @property in the wrong order, and every call passed the class where an instance was expected.",
          problem: "obj.value returned the class object instead of the computed value.",
          cause: "Decorator order matters: @property must wrap the function that receives self; stacking @classmethod on top changes what the first argument is.",
          fix: "Apply decorators bottom-up mentally: the one closest to def binds first. For a class-level constant property use @classmethod + @property in the documented order (3.9-3.10) or a plain class attribute.",
        },
        {
          id: "q-missing-self",
          type: "question",
          ideaId: "no-self-trap",
          kind: "find-bug",
          prompt: "AI wrote `def area(self, w, h)` correctly but forgot @ in one place: `def volume(w, h, d)` inside the class. What happens on obj.volume(1,2,3)?",
          options: [
            { id: "shift", text: "TypeError — obj binds to w, so d gets 3 args' worth of confusion" },
            { id: "works", text: "It works; self is optional" },
            { id: "nonetype", text: "Returns None" },
          ],
          answerId: "shift",
          why: "Instance methods always receive self first. Without naming it, obj fills w and the real args overflow — classic argument-shift TypeError.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "@classmethod for alternative constructors: from_string, from_dict, from_timestamp",
      "Always `return cls(...)` in classmethods so subclasses construct correctly",
      "@staticmethod for pure helpers that belong to the class's namespace",
      "Instance methods (self) for anything touching instance state",
    ],
    avoid: [
      "Hardcoding ClassName(...) inside a classmethod — breaks subclassing",
      "@staticmethod for constructors — you lose cls and polymorphism",
      "Instance methods without self in the signature",
      "Using cls/self names inside the wrong decorator kind",
    ],
  },

  explain: {
    prompt: "Explain the difference between @classmethod and @staticmethod, and why alternative constructors should be classmethods.",
    modelAnswer:
      "An instance method receives self (the instance), a @classmethod receives cls (the class it was called on), and a @staticmethod receives nothing — it's a plain function stored in the class namespace. Alternative constructors like Date.from_string() should be @classmethod because they must return cls(...): cls is whichever class the method was invoked on, so Timestamp.from_string() correctly builds a Timestamp while Date.from_string() builds a Date. A @staticmethod hardcoding Date(...) would always return the base type. Use staticmethod only for pure helpers needing neither instance nor class state.",
  },

  reviewQuestions: [
    {
      id: "r-cls",
      ideaId: "cls-polymorphism",
      kind: "choice",
      prompt: "Inside @classmethod def make(cls), what is cls when called as Sub.make()?",
      options: [
        { id: "sub", text: "Sub — the class the method was called on" },
        { id: "base", text: "Always the class where make is defined" },
        { id: "inst", text: "An instance of Sub" },
      ],
      answerId: "sub",
      why: "cls binds to the called class, enabling polymorphic construction.",
      difficulty: 1,
    },
    {
      id: "r-static-args",
      ideaId: "staticmethod-namespace",
      kind: "predict",
      prompt: "class C: @staticmethod def f(a, b): return a+b. C().f(1,2) returns?",
      options: [
        { id: "three", text: "3" },
        { id: "err", text: "TypeError: takes 2 args, 3 given" },
        { id: "obj", text: "The instance + 3" },
      ],
      answerId: "three",
      why: "staticmethod binds nothing — the instance is not passed, so f gets exactly a=1, b=2.",
      difficulty: 1,
    },
    {
      id: "r-from",
      ideaId: "alt-constructors",
      kind: "choice",
      prompt: "The idiomatic name for a classmethod building an instance from JSON is:",
      options: [
        { id: "from", text: "from_dict or from_json" },
        { id: "load", text: "load — always" },
        { id: "new", text: "new_instance" },
      ],
      answerId: "from",
      why: "from_<source> is the convention for alternative constructors.",
      difficulty: 1,
    },
    {
      id: "r-self-shift",
      ideaId: "no-self-trap",
      kind: "find-bug",
      prompt: "def greet(name): inside a class, called as obj.greet('x'). Result?",
      options: [
        { id: "shift", text: "TypeError — obj is passed as name, 'x' overflows" },
        { id: "ok", text: "Greets x" },
        { id: "nonetype", text: "None" },
      ],
      answerId: "shift",
      why: "Instance methods always get self first; omitting it shifts every argument.",
      difficulty: 1,
    },
  ],

  summary: [
    "self = instance, cls = class, staticmethod = neither — three binding rules",
    "@classmethod is the alternative-constructor pattern: from_x() ending in return cls(...)",
    "cls preserves subclass type; hardcoding the class name breaks it",
    "@staticmethod for pure helpers in the class namespace",
    "Every instance method needs self first — omitting it shifts all arguments",
  ],

  sources: [
    { label: "Python docs: 9. Classes — class objects / method types", url: "https://docs.python.org/3/tutorial/classes.html" },
    { label: "Python docs: Built-in Functions — classmethod / staticmethod", url: "https://docs.python.org/3/library/functions.html#classmethod" },
    { label: "Real Python: Python Classes: The Complete Guide", url: "https://realpython.com/python-classes/" },
  ],
};
