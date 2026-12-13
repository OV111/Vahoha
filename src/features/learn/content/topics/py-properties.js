// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-properties",
  title: "Properties and descriptors",
  mystery: "user.name was a plain attribute for a year. Then it became a computed value backed by first_name and last_name — and not one caller changed. How?",
  minutes: 30,
  lang: "python",
  requires: ["py-class-internals"],

  shortAnswer:
    "@property turns a method into attribute access: user.name calls the getter with no parentheses. A setter (@name.setter) validates or transforms writes, a deleter (@name.deleter) handles del. Under the hood it's the descriptor protocol — objects with __get__/__set__/__delete__ that intercept attribute access.",

  ideas: [
    { id: "property-syntax", text: "@property makes obj.attr call the getter; @attr.setter and @attr.deleter add write/delete behavior" },
    { id: "computed-attribute", text: "A property can derive its value from other attributes — callers can't tell it isn't stored" },
    { id: "validation-on-write", text: "The setter is the choke point for validation: every write goes through it, however the attribute is set" },
    { id: "backwards-compat", text: "Converting a public attribute to a property keeps the same access syntax — no caller changes needed" },
    { id: "descriptor-protocol", text: "__get__/__set__/__delete__ on a class attribute intercept attribute access; property is the built-in descriptor" },
  ],

  misconceptions: [
    {
      id: "property-is-slow-getter",
      belief: "properties are just a slower way to write a getter method",
      correction: "A property is access syntax plus a hook. The real power is the setter/deleter and the fact that attribute access syntax stays identical whether the value is stored or computed — that's what makes refactors invisible.",
    },
    {
      id: "setter-optional-bypass",
      belief: "You can bypass the setter by assigning to obj._name or obj.__dict__['name']",
      correction: "obj.name = x ALWAYS calls the setter — that's the point. Bypassing via _name is possible but deliberate; it doesn't happen by accident like method calls do.",
    },
    {
      id: "property-in-init-only",
      belief: "A property without a setter is read-only and you can't change it",
      correction: "A getter-only property raises AttributeError on assignment — enforced read-only. But you can still delete the underlying data or restructure the class.",
    },
  ],

  sections: [
    {
      id: "property-basics",
      title: "@property: attributes that compute",
      simpler:
        "Write a method, decorate it with @property, and callers use dot access with no parentheses — obj.full_name instead of obj.full_name(). It looks like data, works like code.",
      blocks: [
        {
          id: "prop-1",
          type: "text",
          body: `Decorate a method with \`@property\` and it becomes an attribute: \`user.name\` runs the getter and returns its result — no \`()\`. The method still exists as \`User.name.fget\` if you need it.

This is the standard way to expose **derived values**: full names, areas, ages-from-birthdates, formatted strings. The caller sees an attribute; you control the computation. Because the access syntax never changes, converting a stored attribute into a computed one later breaks no callers — that backwards compatibility is the main reason properties exist.`,
        },
        {
          id: "prop-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class User:
    def __init__(self, first, last):
        self.first_name = first
        self.last_name = last

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

u = User("Ada", "Lovelace")
print(u.full_name)    # prints: Ada Lovelace — no ()!
print(u.full_name())  # TypeError: str object is not callable`,
        },
        {
          id: "prop-compare",
          type: "compare",
          wrong: `class User:
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

u = User("Ada", "L")
print(u.full_name)    # prints: <bound method ...> — forgot ()`,
          right: `class User:
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

u = User("Ada", "L")
print(u.full_name)    # prints: Ada L`,
          why: "Without @property, full_name is a bound method object. @property makes attribute access invoke it automatically.",
        },
        {
          id: "q-property",
          type: "question",
          ideaId: "property-syntax",
          kind: "predict",
          prompt: "What does this print?",
          code: `class C:
    @property
    def value(self):
        return 42

print(C().value)`,
          options: [
            { id: "forty-two", text: "42" },
            { id: "method", text: "<bound method C.value of ...>" },
            { id: "err", text: "TypeError: 'int' object is not callable" },
          ],
          answerId: "forty-two",
          why: "@property intercepts attribute access and calls the getter — C().value returns 42 with no parentheses.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "setters",
      title: "Setters: validation on every write",
      simpler:
        "Add @name.setter and obj.name = x now runs your code first. Reject bad input, normalize good input, keep invariants — every write passes through the gate.",
      blocks: [
        {
          id: "setter-1",
          type: "text",
          body: `A property with a setter turns attribute assignment into a method call:

\`\`\`python
@age.setter
def age(self, value):
    if value < 0:
        raise ValueError("age can't be negative")
    self._age = value
\`\`\`

Convention: the getter reads \`self._age\` (private-ish storage) and the setter writes it after checks. Now \`user.age = -5\` raises ValueError — from ANY code path, including \`user.__dict__\`-free attribute syntax, \`setattr(user, 'age', -5)\`, and dataclass-free manual updates.

Add \`@age.deleter\` for \`del user.age\`. A getter with NO setter makes the attribute genuinely read-only — assignment raises AttributeError.`,
        },
        {
          id: "setter-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Account:
    def __init__(self, balance):
        self.balance = balance      # goes through the setter!

    @property
    def balance(self):
        return self._balance

    @balance.setter
    def balance(self, value):
        if value < 0:
            raise ValueError("balance can't be negative")
        self._balance = value

a = Account(100)
a.balance = 50
print(a.balance)        # prints: 50
a.balance = -1          # ValueError: balance can't be negative`,
        },
        {
          id: "setter-in-init",
          type: "text",
          body: `Note that \`self.balance = balance\` inside \`__init__\` ALSO goes through the setter — so validation applies from construction, not just later writes. This is usually what you want: the object can never hold an invalid state.

The ordering trap: the setter must exist before \`__init__\` assigns, or you get AttributeError on \`self._balance\`. Define properties at class level — they're created when the class body runs, before any instance exists.`,
        },
        {
          id: "q-setter",
          type: "question",
          ideaId: "validation-on-write",
          kind: "find-bug",
          prompt: "AI 'validated' this the wrong way. What slips through?",
          code: `class P:
    def __init__(self, price):
        if price < 0:
            raise ValueError("bad price")
        self.price = price

p = P(10)
p.price = -50    # <-- what happens here?`,
          options: [
            { id: "slips", text: "Nothing — the check only ran in __init__, so -50 is stored" },
            { id: "raises", text: "ValueError" },
            { id: "clamps", text: "price becomes 0" },
          ],
          answerId: "slips",
          why: "Validation in __init__ only guards construction. A @price.setter guards EVERY write — that's the difference between checking once and enforcing an invariant.",
          difficulty: 2,
        },
        {
          id: "q-readonly",
          type: "question",
          ideaId: "property-syntax",
          kind: "choice",
          prompt: "A class has @property def serial(self) with no setter. What does obj.serial = 'x' do?",
          options: [
            { id: "attrerr", text: "AttributeError: can't set attribute" },
            { id: "ignored", text: "Silently ignored" },
            { id: "stores", text: "Stores 'x' in __dict__" },
          ],
          answerId: "attrerr",
          why: "A data descriptor with __set__ that raises (property without setter does) blocks assignment — genuine read-only enforcement.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "descriptors",
      title: "The descriptor protocol underneath",
      simpler:
        "property isn't magic — it's a built-in descriptor: a class attribute with __get__/__set__/__delete__. Django fields, classmethods and even functions are descriptors too.",
      blocks: [
        {
          id: "desc-1",
          type: "text",
          body: `A **descriptor** is any object defining \`__get__\`, \`__set__\` or \`__delete__\`. When a class attribute is a descriptor, Python calls those methods on attribute access instead of returning the object itself.

- \`property\` is the everyday descriptor (get/set/delete)
- \`classmethod\` and \`staticmethod\` are descriptors that change how the function binds
- Functions themselves are descriptors: \`obj.method\` works because functions implement \`__get__\` (that's what 'bound method' means)
- ORMs like SQLAlchemy/Django build their whole field system on custom descriptors

You rarely write descriptors by hand — but knowing property IS one explains why it intercepts both reads and writes, and why it must live on the class, not the instance.`,
        },
        {
          id: "desc-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class logged:
    """A minimal descriptor: logs every attribute access."""
    def __init__(self, fn):
        self.fn = fn

    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        print(f"accessing {self.fn.__name__}")
        return self.fn(obj)

class C:
    @logged
    def name(self):
        return "x"

C().name   # prints: accessing name, then returns 'x'`,
        },
        {
          id: "desc-why-class",
          type: "text",
          body: `Descriptors only work as **class attributes** — Python's attribute lookup checks the type's MRO for data descriptors before instance \`__dict__\`. That's why \`@property\` decorates a method inside the class body and why you can't attach a working property to a single instance.

The lookup order (simplified): data descriptors on the class → instance \`__dict__\` → non-data descriptors and class attributes. This ordering is what lets a property shadow an instance attribute of the same name.`,
        },
        {
          id: "q-descriptor",
          type: "question",
          ideaId: "descriptor-protocol",
          kind: "choice",
          prompt: "Why can't you do `u.name = property(lambda self: ...)` on an instance?",
          options: [
            { id: "class-only", text: "Descriptors are only honored as class attributes; instance __dict__ entries bypass them" },
            { id: "syntax", text: "It's a syntax error" },
            { id: "works", text: "It works fine" },
          ],
          answerId: "class-only",
          why: "Attribute lookup consults the class MRO for descriptors; a descriptor stuffed into an instance's __dict__ is just an inert object.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "use-cases",
      title: "When to reach for a property",
      simpler:
        "Use a property when callers should see attribute syntax but you need computation, validation or lazy work behind it — and when you want to change 'stored' to 'computed' without breaking callers.",
      blocks: [
        {
          id: "use-1",
          type: "text",
          body: `Good property uses:

- **Derived values**: \`full_name\`, \`area\`, \`age\` from \`birth_date\` — computed on read, always fresh
- **Validation**: setters that enforce invariants on every write
- **Lazy/expensive values**: cache the result on first access (\`self._cache\`)
- **Backwards-compatible refactors**: stored attribute → computed property with identical syntax
- **Read-only public API**: getter with no setter exposes data you don't want mutated

Bad uses: trivial getters that just return \`self._x\` (adds indirection for nothing — though they DO enable later refactors), and properties that do heavy I/O on every access (cache them).`,
        },
        {
          id: "use-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `class Circle:
    def __init__(self, radius):
        self.radius = radius      # through the setter

    @property
    def area(self):
        return 3.14159 * self.radius ** 2

    @property
    def diameter(self):
        return self.radius * 2

    @property
    def radius(self):
        return self._radius

    @radius.setter
    def radius(self, value):
        if value <= 0:
            raise ValueError("radius must be positive")
        self._radius = value

c = Circle(2)
print(c.area, c.diameter)   # prints: 12.56636 4`,
        },
        {
          id: "use-case",
          type: "realCase",
          title: "The attribute that became computed",
          situation: "An Order class stored total as a plain attribute set in __init__. Business later required total to include tax, which depends on the customer's region — known only at read time.",
          problem: "Changing total to a method broke every caller (order.total → order.total()).",
          cause: "The access syntax was baked into dozens of call sites.",
          fix: "Convert total to @property total that computes from items + region. Every existing order.total call keeps working — zero caller changes.",
        },
        {
          id: "q-lazy",
          type: "question",
          ideaId: "computed-attribute",
          kind: "choice",
          prompt: "A property reads a file from disk on every access. What's the standard fix?",
          options: [
            { id: "cache", text: "Cache the result in self._cache on first access" },
            { id: "method", text: "Convert it to a regular method" },
            { id: "ignore", text: "Nothing — properties are always cheap" },
          ],
          answerId: "cache",
          why: "Properties can do expensive work; memoize inside the getter (self._cached = ...) so the cost is paid once.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Derived values callers should read as data: full_name, area, display formats",
      "Setters for invariant enforcement on every write path",
      "Getter-only properties for read-only public attributes",
      "Lazy evaluation with internal caching for expensive derived values",
      "Refactoring stored attributes to computed ones without API changes",
    ],
    avoid: [
      "Properties that only return self._x with no validation or computation — plain attributes are simpler",
      "Heavy I/O or network calls in a getter without caching",
      "Properties that mutate state on read (surprising side effects)",
      "Using properties where a method's explicit () would communicate cost better",
    ],
  },

  explain: {
    prompt: "Explain how @property lets you add validation to attribute writes, and why callers don't need to change.",
    modelAnswer:
      "@property creates a data descriptor on the class. Reads of obj.attr invoke the getter; writes invoke the setter (which you define with @attr.setter). Because the descriptor lives on the class, EVERY attribute access — obj.attr = x, setattr(obj, 'attr', x), even self.attr = x inside methods — routes through your code. Callers keep writing obj.attr = value; the syntax is identical whether the attribute is stored or computed. That's the backwards-compatibility win: you can turn a plain attribute into a validated/computed property and no call site changes. Under the hood it's the descriptor protocol (__get__/__set__), the same mechanism behind classmethod, staticmethod and bound methods.",
  },

  reviewQuestions: [
    {
      id: "r-prop-call",
      ideaId: "property-syntax",
      kind: "predict",
      prompt: "What does this print?",
      code: `class C:
    @property
    def x(self):
        return 7

print(C().x)`,
      options: [
        { id: "seven", text: "7" },
        { id: "method", text: "<bound method ...>" },
        { id: "err", text: "TypeError" },
      ],
      answerId: "seven",
      why: "@property makes attribute access call the getter automatically — no parentheses.",
      difficulty: 1,
    },
    {
      id: "r-setter-gate",
      ideaId: "validation-on-write",
      kind: "choice",
      prompt: "Validation that must apply to EVERY write to user.age belongs in:",
      options: [
        { id: "setter", text: "A @age.setter property" },
        { id: "init", text: "__init__ only" },
        { id: "external", text: "Every caller, manually" },
      ],
      answerId: "setter",
      why: "The setter intercepts all attribute writes; __init__ only covers construction.",
      difficulty: 1,
    },
    {
      id: "r-readonly",
      ideaId: "property-syntax",
      kind: "predict",
      prompt: "class C has @property def v with no setter. `C().v = 1` does what?",
      options: [
        { id: "attrerr", text: "AttributeError: can't set attribute" },
        { id: "ok", text: "Sets v to 1" },
        { id: "none", text: "Sets v to None" },
      ],
      answerId: "attrerr",
      why: "Getter-only property = enforced read-only.",
      difficulty: 1,
    },
    {
      id: "r-descriptor",
      ideaId: "descriptor-protocol",
      kind: "choice",
      prompt: "property works as a class attribute because it implements:",
      options: [
        { id: "getset", text: "__get__/__set__/__delete__ — the descriptor protocol" },
        { id: "iter", text: "__iter__/__next__" },
        { id: "call", text: "__call__" },
      ],
      answerId: "getset",
      why: "Descriptors intercept attribute access via __get__/__set__/__delete__; property is the built-in data descriptor.",
      difficulty: 2,
    },
  ],

  summary: [
    "@property turns a method into attribute access; @x.setter/@x.deleter extend it",
    "Setters enforce invariants on EVERY write — including inside __init__",
    "Getter-only property = enforced read-only attribute",
    "property is a data descriptor (__get__/__set__/__delete__); it must live on the class",
    "Use properties for derived values, validation and backwards-compatible refactors",
  ],

  sources: [
    { label: "Python docs: 3. Data model — descriptors", url: "https://docs.python.org/3/howto/descriptor.html" },
    { label: "Python docs: Built-in Functions — property", url: "https://docs.python.org/3/library/functions.html#property" },
    { label: "Real Python: @property: The Pythonic Way to Use Getters and Setters", url: "https://realpython.com/python-property/" },
    { label: "PEP 252 — Making Types Look More Like Classes", url: "https://peps.python.org/pep-0252/" },
  ],
};
