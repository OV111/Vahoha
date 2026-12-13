// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-dataclasses",
  title: "Dataclasses: records without the boilerplate",
  mystery: "A 'simple' data class had 60 lines of __init__, __repr__, __eq__ — all hand-written, all subtly different from each other. The bug was in __eq__, which forgot a field. What was the fix?",
  minutes: 30,
  lang: "python",
  requires: ["py-class-internals"],

  shortAnswer:
    "@dataclass generates __init__, __repr__, __eq__ and more from annotated fields — you declare the data, the class writes itself. frozen=True makes instances immutable and hashable; field(default_factory=list) gives each instance its own mutable default.",

  ideas: [
    { id: "declare-fields", text: "Annotated class attributes become __init__ parameters in declaration order" },
    { id: "generated-dunders", text: "@dataclass writes __init__, __repr__, __eq__ (and optionally ordering, hashing) consistently" },
    { id: "default-factory", text: "field(default_factory=list) creates a fresh list per instance — never use a bare mutable default" },
    { id: "frozen", text: "frozen=True blocks attribute assignment after __init__ and makes the class hashable" },
    { id: "when-not", text: "Dataclasses are for data containers; behavior-heavy classes with invariants still want hand-written methods" },
  ],

  misconceptions: [
    {
      id: "dataclass-is-orm",
      belief: "dataclasses replace ORMs or validate input like Pydantic",
      correction: "A dataclass only generates boilerplate — no validation, no serialization, no DB mapping. For validated external data use Pydantic; for DB rows use your ORM.",
    },
    {
      id: "mutable-default-field",
      belief: "tags: list = [] in a dataclass gives each instance a fresh list",
      correction: "Same trap as function defaults: the list is created once. Use field(default_factory=list) — the factory runs per instance.",
    },
    {
      id: "frozen-is-constant",
      belief: "frozen=True makes the class's fields constants",
      correction: "frozen makes INSTANCES immutable after creation — you still pass values to __init__. It's hashable and safe as a dict key, but the values aren't fixed at class level.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "What @dataclass generates",
      simpler:
        "Write the fields with type annotations, slap @dataclass on top, and Python writes __init__, __repr__ and __eq__ for you — correctly, every time.",
      blocks: [
        {
          id: "dc-1",
          type: "text",
          body: `A dataclass is a class whose **annotated attributes** become fields. \`@dataclass\` inspects \`__annotations__\` and generates:

- \`__init__(self, field1, field2=default, ...)\` — parameters in declaration order
- \`__repr__\` — \`ClassName(field1=..., field2=...)\`
- \`__eq__\` — same class and all fields equal
- optionally \`__lt__\` etc. with \`order=True\`, and \`__hash__\` rules per frozen/eq settings

You write the data shape; the machinery writes itself. Fields without defaults must come before fields with defaults — same rule as function parameters.`,
        },
        {
          id: "dc-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from dataclasses import dataclass, field

@dataclass
class User:
    name: str
    email: str
    tags: list[str] = field(default_factory=list)
    active: bool = True

u = User("Ada", "ada@x.com")
print(u)                 # prints: User(name='Ada', email='ada@x.com', tags=[], active=True)
print(u == User("Ada", "ada@x.com"))   # prints: True
u.tags.append("admin")
print(User("Ada", "ada@x.com").tags)   # prints: [] — fresh list per instance`,
        },
        {
          id: "dc-defaults",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from dataclasses import dataclass, field

@dataclass
class Config:
    retries: int = 3
    headers: dict = field(default_factory=dict)
    mode: str = field(default="safe", metadata={"doc": "run mode"})

# WRONG: mutable default directly
# @dataclass
# class Bad:
#     items: list = []        # ValueError at class creation in 3.11+`,
        },
        {
          id: "q-dc-generated",
          type: "question",
          ideaId: "generated-dunders",
          kind: "choice",
          prompt: "What does @dataclass NOT generate by default?",
          options: [
            { id: "hash", text: "__hash__ (only when frozen=True or eq+frozen rules apply)" },
            { id: "init", text: "__init__" },
            { id: "repr", text: "__repr__" },
          ],
          answerId: "hash",
          why: "__init__, __repr__ and __eq__ are always generated; __hash__ follows rules (eq=True sets __hash__=None unless frozen or unsafe_hash).",
          difficulty: 2,
        },
        {
          id: "q-field-order",
          type: "question",
          ideaId: "declare-fields",
          kind: "find-bug",
          prompt: "AI wrote this dataclass. What happens at import?",
          code: `@dataclass
class Event:
    kind: str = "click"
    timestamp: float`,
          options: [
            { id: "typeerror", text: "TypeError: non-default argument follows default argument" },
            { id: "works", text: "It works; timestamp gets a default of None" },
            { id: "swap", text: "Python reorders the fields automatically" },
          ],
          answerId: "typeerror",
          why: "Same rule as function signatures: fields without defaults can't follow fields with defaults. Reorder or give timestamp a default.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "factory",
      title: "default_factory and field()",
      simpler:
        "When a field's default should be a fresh empty list or dict per instance, you can't write `= []` — you write field(default_factory=list), which calls list() each time __init__ runs.",
      blocks: [
        {
          id: "factory-1",
          type: "text",
          body: `\`field()\` customizes a single field:

- \`default=x\` — same as \`= x\` but explicit
- \`default_factory=callable\` — called with NO arguments per instance; use \`list\`, \`dict\`, \`set\`, or a lambda for computed defaults
- \`init=False\` — exclude from \`__init__\` (computed later)
- \`repr=False\` — hide from \`__repr__\`
- \`compare=False\` — exclude from \`__eq__\` and ordering
- \`metadata={...}\` — arbitrary dict for your own tooling

The factory exists precisely because \`items: list = []\` would share one list — and modern Python rejects mutable defaults outright.`,
        },
        {
          id: "factory-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from dataclasses import dataclass, field
from datetime import datetime, timezone

@dataclass
class Task:
    title: str
    done: bool = False
    subtasks: list[str] = field(default_factory=list)
    created: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

a = Task("write tests")
b = Task("ship it")
a.subtasks.append("unit")
print(b.subtasks)   # prints: [] — independent lists
print(a.created != b.created or True)  # timestamps may differ by microseconds`,
        },
        {
          id: "factory-case",
          type: "realCase",
          title: "The shared shopping cart",
          situation: "A Session dataclass had `items: list = []`. Every anonymous visitor's cart started empty — until two visitors shopped at once.",
          problem: "Visitor B's cart contained visitor A's items; orders shipped with strangers' products.",
          cause: "The [] default was one list object shared by every instance — the mutable-default trap inside a dataclass.",
          fix: "items: list = field(default_factory=list). Each Session() call now gets its own list.",
        },
        {
          id: "q-factory",
          type: "question",
          ideaId: "default-factory",
          kind: "choice",
          prompt: "You need each instance to start with an empty dict that instances can mutate independently. Correct field?",
          options: [
            { id: "factory", text: "data: dict = field(default_factory=dict)" },
            { id: "plain", text: "data: dict = {}" },
            { id: "none", text: "data: dict = None" },
          ],
          answerId: "factory",
          why: "default_factory calls dict() per instance. A bare {} is rejected (mutable default) or shared; None isn't a dict.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "frozen",
      title: "frozen=True and ordering",
      simpler:
        "frozen=True makes the dataclass immutable after __init__ — assignments raise FrozenInstanceError — and gives you __hash__ so instances work as dict keys. order=True adds comparison methods.",
      blocks: [
        {
          id: "frozen-1",
          type: "text",
          body: `\`@dataclass(frozen=True)\` generates a class where attribute assignment raises \`FrozenInstanceError\` (a subclass of AttributeError) after construction. Use it for:

- **Value objects**: coordinates, money amounts, IDs — things compared by value
- **Dict keys / set members**: frozen + eq makes instances hashable
- **Thread-safe shared config**: nothing can mutate it accidentally

\`@dataclass(order=True)\` adds \`__lt__\`, \`__le__\`, \`__gt__\`, \`__ge__\` comparing fields in declaration order (like tuples). Combine: \`@dataclass(frozen=True, order=True)\` for sortable immutable records.`,
        },
        {
          id: "frozen-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from dataclasses import dataclass

@dataclass(frozen=True, order=True)
class Version:
    major: int
    minor: int

v1, v2 = Version(1, 2), Version(1, 10)
print(v1 < v2)        # prints: True  (1.2 < 1.10)
print(hash(v1) == hash(Version(1, 2)))   # prints: True — usable as dict key

v1.major = 5          # FrozenInstanceError`,
        },
        {
          id: "frozen-replace",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from dataclasses import replace

@dataclass(frozen=True)
class Config:
    host: str
    port: int = 8080

c = Config("api.local")
c2 = replace(c, port=9090)   # new instance; c unchanged
print(c, c2)   # prints: Config(host='api.local', port=8080) Config(host='api.local', port=9090)`,
        },
        {
          id: "q-frozen-hash",
          type: "question",
          ideaId: "frozen",
          kind: "choice",
          prompt: "Why does frozen=True make instances usable as dict keys?",
          options: [
            { id: "hashable", text: "It generates __hash__ consistent with __eq__ — immutable objects can safely hash" },
            { id: "magic", text: "Dicts ignore mutability" },
            { id: "eq", text: "It removes __eq__" },
          ],
          answerId: "hashable",
          why: "Hash requires the object not to change after hashing. frozen guarantees that, so dataclass generates a field-based __hash__.",
          difficulty: 2,
        },
        {
          id: "q-order",
          type: "question",
          ideaId: "frozen",
          kind: "predict",
          prompt: "@dataclass(order=True) class P: x: int; y: int. How does P(1,2) < P(1,3) evaluate?",
          options: [
            { id: "tuple", text: "Like tuples: compares x first (equal), then y → True" },
            { id: "sum", text: "Compares x+y: 3 < 4 → True" },
            { id: "err", text: "TypeError: no ordering" },
          ],
          answerId: "tuple",
          why: "order=True compares fields lexicographically in declaration order — same rule as tuple comparison.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "limits",
      title: "When a dataclass is the wrong tool",
      simpler:
        "Dataclasses shine for plain data. The moment your class enforces invariants, does I/O, or has rich behavior, a hand-written class (or Pydantic for external data) is clearer.",
      blocks: [
        {
          id: "limits-1",
          type: "text",
          body: `Dataclasses generate boilerplate; they don't design your model. Reach for something else when:

- **Validation matters**: \`User(age=-1)\` succeeds silently — use \`__post_init__\` for checks, or Pydantic for external data
- **Behavior dominates**: methods with real logic — a dataclass with 8 methods is just a class with extra steps
- **Inheritance gets weird**: dataclass field ordering across base classes has sharp edges (non-default after default again)
- **You need custom __init__ logic**: \`__post_init__\` covers post-init work, but complex construction wants a factory or builder

\`__post_init__(self)\` runs after the generated \`__init__\` — the hook for validation and derived fields.`,
        },
        {
          id: "limits-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from dataclasses import dataclass

@dataclass
class Account:
    owner: str
    balance: float = 0.0

    def __post_init__(self):
        if self.balance < 0:
            raise ValueError("balance can't start negative")

Account("ada", -5)   # ValueError — validation still possible`,
        },
        {
          id: "limits-case",
          type: "realCase",
          title: "The 'validated' dataclass that wasn't",
          situation: "An API layer used a plain dataclass for request payloads. Tests passed; production got records with email='not-an-email'.",
          problem: "Dataclasses don't validate — they only generate __init__. Bad data flowed into the DB.",
          cause: "The team confused 'has type annotations' with 'enforces types'. Annotations are hints; nothing checks them at runtime.",
          fix: "Use Pydantic BaseModel for external data — it validates on construction and produces clean errors. Keep dataclasses for internal data you control.",
        },
        {
          id: "q-post-init",
          type: "question",
          ideaId: "when-not",
          kind: "choice",
          prompt: "Where do you put validation in a dataclass?",
          options: [
            { id: "post", text: "__post_init__ — runs after the generated __init__" },
            { id: "annotations", text: "In the field annotations" },
            { id: "nowhere", text: "Dataclasses can't validate" },
          ],
          answerId: "post",
          why: "__post_init__ is the designated hook; annotations are documentation only. For heavy validation use Pydantic instead.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Plain data records: configs, DTOs, internal value objects",
      "field(default_factory=...) for per-instance mutable defaults",
      "frozen=True for immutable value objects and dict keys",
      "order=True for sortable records",
      "__post_init__ for light validation of fields you control",
    ],
    avoid: [
      "External/untrusted data — use Pydantic, which validates",
      "Behavior-heavy classes — write a normal class",
      "Complex inheritance hierarchies of dataclasses — field ordering gets fragile",
      "As an ORM replacement — dataclasses know nothing about databases",
    ],
  },

  explain: {
    prompt: "Explain what @dataclass generates, how default_factory differs from a plain default, and when frozen=True helps.",
    modelAnswer:
      "@dataclass reads the class's annotated attributes and generates __init__ (parameters in field order), __repr__, __eq__ and optionally ordering/hash methods — eliminating hand-written boilerplate that is easy to get subtly wrong. A plain default like `x: int = 3` is fine for immutables, but a mutable default must use field(default_factory=list) so each instance gets a fresh object — the factory is called per __init__. frozen=True makes instances immutable after construction and generates a consistent __hash__, which makes them safe as dict keys and set members; combine with order=True for value-object semantics. Dataclasses are for data you control — for validated external input, Pydantic is the better tool.",
  },

  reviewQuestions: [
    {
      id: "r-generated",
      ideaId: "generated-dunders",
      kind: "choice",
      prompt: "Which methods does a plain @dataclass generate?",
      options: [
        { id: "trio", text: "__init__, __repr__, __eq__" },
        { id: "all", text: "All dunder methods including __hash__ and ordering" },
        { id: "init", text: "Only __init__" },
      ],
      answerId: "trio",
      why: "The core trio is always generated; ordering needs order=True and hashing follows frozen/eq rules.",
      difficulty: 1,
    },
    {
      id: "r-factory",
      ideaId: "default-factory",
      kind: "find-bug",
      prompt: "@dataclass class A: items: list = []. What's wrong?",
      options: [
        { id: "shared-or-error", text: "Mutable default — rejected or shared across instances; use field(default_factory=list)" },
        { id: "fine", text: "Nothing; dataclasses handle it" },
        { id: "slow", text: "It's just slow" },
      ],
      answerId: "shared-or-error",
      why: "Same mutable-default trap as function args — modern Python raises ValueError for it in dataclasses.",
      difficulty: 1,
    },
    {
      id: "r-frozen",
      ideaId: "frozen",
      kind: "predict",
      prompt: "@dataclass(frozen=True) class P: x: int. What does P(1).x = 5 do?",
      options: [
        { id: "frozenerr", text: "FrozenInstanceError (subclass of AttributeError)" },
        { id: "ok", text: "Sets x to 5" },
        { id: "typeerr", text: "TypeError: 'int' object does not support item assignment" },
      ],
      answerId: "frozenerr",
      why: "frozen generates __setattr__ that raises FrozenInstanceError on any post-init assignment.",
      difficulty: 1,
    },
    {
      id: "r-order",
      ideaId: "when-not",
      kind: "choice",
      prompt: "Validating API request bodies is best done with:",
      options: [
        { id: "pydantic", text: "Pydantic BaseModel — it validates on construction" },
        { id: "dataclass", text: "A plain dataclass — annotations enforce types" },
        { id: "namedtuple", text: "A namedtuple" },
      ],
      answerId: "pydantic",
      why: "Dataclass annotations are hints, not validation. Pydantic checks types and constraints at runtime and returns clean errors.",
      difficulty: 1,
    },
  ],

  summary: [
    "@dataclass generates __init__/__repr__/__eq__ from annotated fields",
    "field(default_factory=...) for per-instance mutable defaults — never bare []",
    "frozen=True → immutable + hashable; order=True → tuple-style comparison",
    "__post_init__ is the validation hook; Pydantic for external data",
    "Dataclasses are for data containers, not behavior-heavy classes",
  ],

  sources: [
    { label: "Python docs: dataclasses", url: "https://docs.python.org/3/library/dataclasses.html" },
    { label: "PEP 557 — Data Classes", url: "https://peps.python.org/pep-0557/" },
    { label: "Real Python: Python Dataclasses: The Complete Guide", url: "https://realpython.com/python-dataclasses/" },
    { label: "Pydantic docs: Models", url: "https://docs.pydantic.dev/latest/concepts/models/" },
  ],
};
