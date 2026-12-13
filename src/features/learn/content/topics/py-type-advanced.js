// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-type-advanced",
  title: "Protocols, generics, and PEP 695",
  mystery: "A function accepted 'anything with a .name and .save()' — no base class, no inheritance. Three unrelated classes worked. The type checker approved them all. What did the annotation actually describe?",
  minutes: 35,
  lang: "python",
  requires: ["py-annotations"],

  shortAnswer:
    "Protocol describes what an object can DO (structural typing) instead of what it IS — no inheritance needed. TypeVar/Generic parameterize types so containers work with any element type; PEP 695 (3.12+) adds `type X = ...` aliases and `def f[T](...)` inline generics. Together they express 'works with anything that supports these operations' precisely.",

  ideas: [
    { id: "protocol", text: "Protocol = structural contract: any class with the right methods qualifies, no inheritance" },
    { id: "protocol-runtime", text: "@runtime_checkable enables isinstance() checks — but it only verifies method NAMES exist, not signatures" },
    { id: "typevar", text: "TypeVar + Generic[T] makes a class/function work over an element type while preserving it" },
    { id: "bound", text: "TypeVar(bound=...) constrains what types are acceptable — e.g. bound=SupportsClose" },
    { id: "pep695", text: "PEP 695 (3.12+): `type Alias = ...` and `def f[T](x: T) -> T` — generics without boilerplate TypeVar" },
    { id: "covariance", text: "Covariant/contravariant TypeVars control whether List[Dog] counts as List[Animal]" },
  ],

  misconceptions: [
    {
      id: "protocol-inherits",
      belief: "A class must inherit from a Protocol to satisfy it",
      correction: "Protocols are structural — duck typing made explicit. Any object with matching methods qualifies; explicit inheritance is optional and rare.",
    },
    {
      id: "isinstance-checks-sigs",
      belief: "isinstance(x, MyProtocol) verifies the full signature",
      correction: "@runtime_checkable only checks that method names exist — wrong signatures pass isinstance. Real checking needs a static checker (mypy/pyright).",
    },
    {
      id: "typevar-is-cast",
      belief: "TypeVar casts values to the type at runtime",
      correction: "TypeVar is purely a static-analysis concept — at runtime it's erased. It never converts anything.",
    },
  ],

  sections: [
    {
      id: "protocols",
      title: "Protocol: duck typing with a contract",
      simpler:
        "A Protocol says 'anything with these methods works here' — you don't inherit, you just match. mypy/pyright verify the match statically; isinstance() can check it at runtime if you opt in.",
      blocks: [
        {
          id: "pr-1",
          type: "text",
          body: `Define a contract with \`typing.Protocol\`:\n\n\`\`\`python\nfrom typing import Protocol\n\nclass Closeable(Protocol):\n    def close(self) -> None: ...\n\ndef cleanup(resource: Closeable) -> None:\n    resource.close()\n\`\`\`\n\nNow ANY object with a \`close() -> None\` method satisfies it — files, sockets, DB connections, custom classes — with zero inheritance:\n\n\`\`\`python\nclass FakeConn:\n    def close(self): pass\n\ncleanup(FakeConn())   # type checker approves\n\`\`\`\n\nRules:\n\n- Methods with \`...\` bodies declare signatures only — no implementation\n- Protocol members can be attributes too: \`name: str\`\n- Inheriting a Protocol makes it EXPLICIT (nominal) — subclasses get checked for signature compatibility\n- Protocols compose: \`class ReadWrite(Readable, Writable): ...\`\n- \`@runtime_checkable\` + \`isinstance()\` works but only verifies presence of members, not types\n\nWhere protocols shine: function parameters ('accepts anything file-like'), plugin interfaces, test doubles.\n\nStandard library examples: \`Iterable\`, \`Sized\`, \`SupportsIndex\`, \`os.PathLike\` are all protocols.`,
        },
        {
          id: "pr-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from typing import Protocol, runtime_checkable\n\n@runtime_checkable\nclass Sized_(Protocol):\n    def __len__(self) -> int: ...\n\ndef describe(x: Sized_) -> str:\n    return f"{len(x)} items"\n\ndescribe([1, 2, 3])        # OK — list has __len__\ndescribe({"a": 1})        # OK — dict too\ndescribe(42)              # mypy ERROR — int has no __len__\n\n# runtime check only sees method names:\nprint(isinstance([1], Sized_))   # True\nprint(isinstance(42, Sized_))    # False`,
        },
        {
          id: "q-protocol",
          type: "question",
          ideaId: "protocol",
          kind: "choice",
          prompt: "class A has save(). class B has save() with a different signature. Both work with `def f(x: Saveable)`. Why?",
          options: [
            { id: "structural", text: "Protocols check structure — signature compatibility is what mypy verifies, and incompatible ones get flagged" },
            { id: "runtime", text: "Python ignores types at runtime" },
            { id: "inherit", text: "They must both inherit Saveable" },
          ],
          answerId: "structural",
          why: "Protocols are structural — membership is by shape. The type checker verifies signatures; at runtime nothing is enforced unless you use runtime_checkable isinstance.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "generics",
      title: "TypeVar, Generic, and PEP 695 generics",
      simpler:
        "Generics let one class or function work over 'any type' while remembering which type it got — a Stack[T] holds T items, and push/pop preserve the type. PEP 695 (Python 3.12+) makes this syntax much shorter.",
      blocks: [
        {
          id: "g-1",
          type: "text",
          body: `Classic TypeVar/Generic syntax:\n\n\`\`\`python\nfrom typing import TypeVar, Generic\n\nT = TypeVar("T")\n\nclass Stack(Generic[T]):\n    def __init__(self):\n        self._items: list[T] = []\n    def push(self, item: T) -> None:\n        self._items.append(item)\n    def pop(self) -> T:\n        return self._items.pop()\n\ns: Stack[int] = Stack()\ns.push(1)\ns.push("x")   # mypy ERROR — Stack[int] holds ints\n\`\`\`\n\n- \`Generic[T]\` marks the class as generic; \`T\` appears in method signatures\n- The caller chooses \`T\` at instantiation: \`Stack[int]()\`, \`Stack[str]()\`\n- \`TypeVar(bound=SupportsClose)\` restricts acceptable types\n- Multiple type vars: \`K, V = TypeVar("K"), TypeVar("V")\` for dict-like classes\n\nPEP 695 (Python 3.12+) — same power, less ceremony:\n\n\`\`\`python\nclass Stack[T]:                     # inline type param\n    def __init__(self):\n        self._items: list[T] = []\n    def push(self, item: T) -> None: ...\n    def pop(self) -> T: ...\n\ntype IntStack = Stack[int]         # type alias statement\ntype Pair[A, B] = tuple[A, B]      # generic alias\n\ndef identity[T](x: T) -> T:         # generic function\n    return x\n\`\`\`\n\nPEP 695 benefits: no separate \`T = TypeVar(...)\` line, lazy evaluation (aliases can reference classes defined later), cleaner errors. Type checkers support it; runtime treats type params as erased metadata.`,
        },
        {
          id: "g-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# 3.12+ PEP 695 — what the typing module used to need boilerplate for\n\ndef first[T](items: list[T]) -> T | None:\n    return items[0] if items else None\n\ntype Json = dict[str, "Json"] | list["Json"] | str | int | float | bool | None\n\nclass Box[T]:\n    def __init__(self, value: T):\n        self.value = value\n\nint_box = Box(42)        # inferred: Box[int]\nstr_box = Box("hi")      # inferred: Box[str]`,
        },
        {
          id: "g-compare",
          type: "compare",
          wrong: `def push_all(stack, items):\n    for i in items:\n        stack.push(i)   # items: untyped — any T slips through`,
          right: `def push_all[T](stack: Stack[T], items: Iterable[T]) -> None:\n    for i in items:\n        stack.push(i)   # T ties stack and items together`,
          why: "The generic parameter links input and output types — Stack[int] + list[str] is now a type error instead of a runtime surprise.",
        },
        {
          id: "q-pep695",
          type: "question",
          ideaId: "pep695",
          kind: "choice",
          prompt: "What does PEP 695 add in Python 3.12+?",
          options: [
            { id: "syntax", text: "Inline type params (`class C[T]`, `def f[T]`) and `type` alias statements — no runtime behavior change" },
            { id: "runtime", text: "Runtime type enforcement" },
            { id: "faster", text: "Faster generics at runtime" },
          ],
          answerId: "syntax",
          why: "PEP 695 is purely syntactic sugar + lazy alias evaluation; types are still erased at runtime.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "practice",
      title: "Combining: a typed repository interface",
      simpler:
        "Real code combines all three: a Protocol for the interface, a generic for the entity type, and PEP 695 syntax where the project targets 3.12+.",
      blocks: [
        {
          id: "cx-1",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from typing import Protocol\n\nclass Repository[T](Protocol):\n    def get(self, id: int) -> T | None: ...\n    def save(self, entity: T) -> None: ...\n\nclass User:\n    id: int\n    name: str\n\nclass MemoryRepo[T]:\n    def __init__(self):\n        self._data: dict[int, T] = {}\n    def get(self, id: int) -> T | None:\n        return self._data.get(id)\n    def save(self, entity: T) -> None:\n        self._data[id(entity)] = entity\n\ndef load_users(repo: Repository[User]) -> list[User]:\n    # any repo implementation works — SQL, Redis, mock\n    ...`,
        },
        {
          id: "cx-anatomy",
          type: "text",
          body: `What each piece buys you:\n\n- \`Repository[T](Protocol)\` — the contract is 'any store of T entities'; implementations never inherit it\n- \`Repository[User]\` — the parameter type pins T to User, so \`load_users\` only accepts user repositories\n- PEP 695 \`class Repository[T]\` — same expressiveness as TypeVar+Generic in one line\n- Test doubles: a \`MockRepo\` with get/save satisfies the protocol automatically — no base class to update\n\nWhen to reach for what: Protocol for interfaces ('what it does'), Generic/TypeVar for containers and functions ('works over any T'), PEP 695 when targeting 3.12+ for cleaner syntax.`,
        },
        {
          id: "q-combine",
          type: "question",
          ideaId: "protocol",
          kind: "choice",
          prompt: "Why define Repository as a Protocol rather than an abstract base class?",
          options: [
            { id: "structural", text: "Implementations don't need to inherit — any object with get/save works, including third-party classes" },
            { id: "faster", text: "Protocols run faster" },
            { id: "required", text: "Protocols are required for generics" },
          ],
          answerId: "structural",
          why: "Protocols decouple the interface from the implementation hierarchy — mocks and external classes qualify without modification.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Protocol for 'anything with these methods' parameters and plugin interfaces",
      "Generic[T] / PEP 695 for containers and functions that preserve element types",
      "TypeVar(bound=...) to restrict acceptable types to a protocol",
      "PEP 695 syntax when the project requires Python 3.12+",
      "Covariant TypeVars for read-only containers (Sequence[T] style)",
    ],
    avoid: [
      "runtime_checkable isinstance for signature validation — it only checks names",
      "TypeVar expecting runtime conversion — it's static-only, erased at runtime",
      "Protocols where you actually need shared implementation — use ABCs/inheritance",
      "Over-parameterizing: one TypeVar when the code never varies",
    ],
  },

  explain: {
    prompt: "Explain the difference between nominal and structural typing in Python, how Protocol and Generic work together, and what PEP 695 changes.",
    modelAnswer:
      "Nominal typing requires inheritance — a class is an Animal because it extends Animal. Structural typing (Protocols) checks shape instead: any object with the required methods/attributes satisfies the contract without inheriting. Protocol[T] combined with Generic[T] gives you a typed interface that works over any entity type — Repository[User] accepts any implementation with get/save for Users. TypeVar with bound= restricts which types qualify. PEP 695 (Python 3.12+) replaces the TypeVar boilerplate with inline syntax — class C[T], def f[T](x: T), and the `type X = ...` alias statement — plus lazy alias evaluation so aliases can reference later-defined names. All of it remains static-only: types are erased at runtime except @runtime_checkable isinstance, which only verifies member presence.",
  },

  reviewQuestions: [
    {
      id: "r-protocol",
      ideaId: "protocol",
      kind: "choice",
      prompt: "A Protocol is satisfied by:",
      options: [
        { id: "shape", text: "Any object with matching members — inheritance optional" },
        { id: "inherit", text: "Only explicit subclasses" },
        { id: "runtime", text: "Only at runtime via isinstance" },
      ],
      answerId: "shape",
      why: "Protocols are structural — shape matching, verified by the type checker.",
      difficulty: 1,
    },
    {
      id: "r-typevar",
      ideaId: "typevar",
      kind: "choice",
      prompt: "Stack[int].push(\"x\") — what catches this?",
      options: [
        { id: "mypy", text: "The type checker — Stack[int] means T=int everywhere" },
        { id: "runtime", text: "A runtime TypeError" },
        { id: "nothing", text: "Nothing — types are erased" },
      ],
      answerId: "mypy",
      why: "TypeVars bind T at instantiation; checkers flag mismatches. Runtime never sees T.",
      difficulty: 2,
    },
    {
      id: "r-pep695",
      ideaId: "pep695",
      kind: "choice",
      prompt: "PEP 695 `class Stack[T]` is equivalent to:",
      options: [
        { id: "generic", text: "class Stack(Generic[T]) with T = TypeVar('T')" },
        { id: "abc", text: "An abstract base class" },
        { id: "cast", text: "A runtime type cast" },
      ],
      answerId: "generic",
      why: "PEP 695 is syntax sugar for the same generic mechanism — type params erased at runtime.",
      difficulty: 2,
    },
    {
      id: "r-bound",
      ideaId: "bound",
      kind: "choice",
      prompt: "TypeVar(bound=SupportsClose) means:",
      options: [
        { id: "restrict", text: "Only types satisfying SupportsClose may bind to T" },
        { id: "cast", text: "Values get auto-closed" },
        { id: "default", text: "T defaults to SupportsClose" },
      ],
      answerId: "restrict",
      why: "bound= constrains acceptable types — checked statically, no runtime effect.",
      difficulty: 2,
    },
  ],

  summary: [
    "Protocol = structural contract — shape over inheritance",
    "runtime_checkable isinstance checks member names only, not signatures",
    "Generic[T] preserves element types through containers and functions",
    "PEP 695 (3.12+): inline `class C[T]`, `def f[T]`, `type` aliases — same semantics, less boilerplate",
    "TypeVar(bound=...) restricts what types may bind",
  ],

  sources: [
    { label: "Python docs: typing — Protocol", url: "https://docs.python.org/3/library/typing.html#typing.Protocol" },
    { label: "Python docs: typing — TypeVar and Generics", url: "https://docs.python.org/3/library/typing.html#typing.TypeVar" },
    { label: "PEP 695 — Type Parameter Syntax", url: "https://peps.python.org/pep-0695/" },
    { label: "Real Python: Python Typing", url: "https://realpython.com/python-type-checking/" },
  ],
};
