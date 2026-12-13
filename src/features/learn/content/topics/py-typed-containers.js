// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-typed-containers",
  title: "TypedDict, NamedTuple, and Pydantic",
  mystery: "A JSON payload came in as dict[str, Any]. Code read payload['emial'] — typo included — and crashed in production. The dict had no schema; the typo was invisible to every tool. What container would have caught it at the keyboard?",
  minutes: 30,
  lang: "python",
  requires: ["py-annotations", "py-dataclasses"],

  shortAnswer:
    "TypedDict types dicts with fixed string keys — great for JSON-shaped data. NamedTuple gives immutable tuple-with-names (lightweight records). Pydantic models validate and coerce at runtime — the only option that actually checks data, not just hints. Choose by need: hint-only → TypedDict/NamedTuple; real validation → Pydantic.",

  ideas: [
    { id: "typeddict", text: "TypedDict describes dicts with known keys and value types — static check only" },
    { id: "typeddict-total", text: "total=False makes all keys optional; Required[]/NotRequired[] (3.11+) marks individual keys" },
    { id: "namedtuple", text: "NamedTuple = immutable record with named fields, tuple-compatible, zero boilerplate" },
    { id: "namedtuple-limits", text: "NamedTuple is immutable — fields can't be reassigned; defaults work via class syntax" },
    { id: "pydantic", text: "Pydantic BaseModel validates AND coerces at runtime — str→int, missing fields error, extra keys configurable" },
    { id: "when-which", text: "Internal code → TypedDict/NamedTuple/dataclass; external/JSON input → Pydantic" },
  ],

  misconceptions: [
    {
      id: "typeddict-runtime",
      belief: "TypedDict validates the dict at runtime",
      correction: "TypedDict is a static hint only — the dict is still a plain dict; wrong keys/types pass silently at runtime. Use Pydantic for real validation.",
    },
    {
      id: "namedtuple-mutable",
      belief: "NamedTuple fields can be reassigned",
      correction: "NamedTuple instances are immutable tuples — `point.x = 5` raises AttributeError. Use dataclass if you need mutability.",
    },
    {
      id: "pydantic-everywhere",
      belief: "Every class should be a Pydantic model",
      correction: "Pydantic adds runtime validation cost and dependency weight — for internal types dataclasses/NamedTuple are simpler. Reserve Pydantic for untrusted/external data.",
    },
  ],

  sections: [
    {
      id: "typeddict",
      title: "TypedDict: dicts with a schema (static only)",
      simpler:
        "JSON arrives as dicts. TypedDict says 'this dict has these keys with these types' so mypy catches typos and missing fields — but at runtime it's still just a dict.",
      blocks: [
        {
          id: "td-1",
          type: "text",
          body: `TypedDict declares the shape of a dict:\n\n\`\`\`python\nfrom typing import TypedDict, NotRequired\n\nclass User(TypedDict):\n    id: int\n    name: str\n    email: NotRequired[str]\n\ndef greet(u: User) -> str:\n    return f"{u['name']} <{u['emial']}>"   # mypy ERROR — 'emial' not a key\n\`\`\`\n\nKey points:\n\n- Keys must be string literals; values get real types\n- \`total=False\` → every key optional; mix with \`Required[]\`/\`NotRequired[]\` (typing, 3.11+; typing_extensions earlier)\n- Access is still \`u['key']\` — no attribute syntax (use \`u.get()\` for optional keys)\n- **Static only** — nothing validates at runtime; a dict missing 'id' still works until you read it\n- Functional syntax exists: \`User = TypedDict('User', {'id': int})\`\n\nTypedDict vs dataclass: TypedDict IS a dict (JSON-serializable, \`**\` unpacking, \`.get()\`); dataclass is an object (attributes, methods, defaults). Pick by how the data flows — wire format vs domain object.\n\nFor nested JSON: \`class Order(TypedDict):\n    items: list[Item]\n    total: float\` composes naturally.`,
        },
        {
          id: "td-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from typing import TypedDict\n\nclass Point2D(TypedDict):\n    x: float\n    y: float\n\ndef distance(p: Point2D) -> float:\n    return (p["x"] ** 2 + p["y"] ** 2) ** 0.5\n\ndistance({"x": 3.0, "y": 4.0})   # OK\ndistance({"x": 3.0})             # mypy ERROR — missing 'y'\ndistance({"x": 3, "z": 9})        # mypy ERROR — 'z' unexpected`,
        },
        {
          id: "q-td",
          type: "question",
          ideaId: "typeddict",
          kind: "choice",
          prompt: "data = {'id': 'not-an-int', 'name': 42} passed where User(id: int, name: str) is expected. At runtime:",
          options: [
            { id: "silent", text: "Nothing — TypedDict is a static hint; the bad values flow through" },
            { id: "error", text: "TypeError is raised" },
            { id: "coerce", text: "Values are coerced" },
          ],
          answerId: "silent",
          why: "TypedDict lives only in annotations — runtime sees a plain dict. Real validation needs Pydantic or manual checks.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "namedtuple",
      title: "NamedTuple: immutable records without boilerplate",
      simpler:
        "NamedTuple gives you a tuple whose fields have names — immutable, unpackable, comparable, and zero boilerplate. Perfect for fixed-shape records like coordinates or DB rows.",
      blocks: [
        {
          id: "nt-1",
          type: "text",
          body: `Two ways to define one:\n\n\`\`\`python\nfrom typing import NamedTuple\n\nclass Point(NamedTuple):\n    x: float\n    y: float\n\np = Point(3.0, 4.0)\np.x            # 3.0 — named access\np[0]           # 3.0 — still a tuple\nx, y = p       # unpacking works\np.x = 9        # AttributeError — immutable\n\`\`\`\n\nOr functional: \`Point = NamedTuple('Point', [('x', float), ('y', float)])\`\n\nWhat you get free: \`__repr__\` (Point(x=3.0, y=4.0)), \`__eq__\` by value, hashing, tuple methods, \`_asdict()\`/\`_replace()\`.\n\nNamedTuple vs dataclass vs TypedDict:\n\n- NamedTuple: immutable, tuple-compatible, smallest footprint — coordinates, rows, return values\n- dataclass: mutable, defaults, methods, \`__post_init__\` — most domain objects\n- TypedDict: a dict shape — JSON/external data\n\nGotcha: NamedTuple IS a tuple — it compares equal to plain tuples with same values (\`Point(1,2) == (1,2)\` is True) and indexes positionally. If you need mutability or a dict interface, it's the wrong tool.\n\nFields with defaults must come last in class syntax:\n\n\`\`\`python\nclass Event(NamedTuple):\n    kind: str\n    count: int = 0   # default field\n\`\`\``,
        },
        {
          id: "nt-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from typing import NamedTuple\n\nclass RGB(NamedTuple):\n    r: int\n    g: int\n    b: int\n\nred = RGB(255, 0, 0)\nprint(red.r, red[1])        # 255 0\nprint(red._asdict())        # {'r': 255, 'g': 0, 'b': 0}\nprint(red._replace(g=128))  # RGB(r=255, g=128, b=0)\n\n# works anywhere a tuple does:\ndef sum_pair(t: tuple[int, int]) -> int:\n    return t[0] + t[1]\n\nprint(sum_pair(red) if False else sum_pair((1, 2)))`,
        },
        {
          id: "q-nt",
          type: "question",
          ideaId: "namedtuple-limits",
          kind: "choice",
          prompt: "You need records with defaults, mutation, and methods. NamedTuple gives you:",
          options: [
            { id: "wrong-tool", text: "Immutability only — defaults work but mutation and rich methods don't fit its design" },
            { id: "all", text: "Everything — it's the most flexible option" },
            { id: "nothing", text: "Nothing useful" },
          ],
          answerId: "wrong-tool",
          why: "NamedTuple is intentionally minimal — immutable tuples. For mutable records with defaults and methods, dataclasses are the tool.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "pydantic",
      title: "Pydantic: validation that actually runs",
      simpler:
        "TypedDict and NamedTuple only hint — Pydantic BaseModel validates at runtime: wrong types error, strings coerce to ints, missing required fields fail fast. It's what you put on data crossing a trust boundary.",
      blocks: [
        {
          id: "pd-1",
          type: "text",
          body: `Pydantic models are dataclass-like classes that validate on construction:\n\n\`\`\`python\nfrom pydantic import BaseModel, Field, field_validator\n\nclass UserIn(BaseModel):\n    id: int\n    name: str\n    email: str\n    age: int = Field(ge=0, le=150)\n\n    @field_validator("name")\n    @classmethod\n    def name_not_blank(cls, v: str) -> str:\n        if not v.strip():\n            raise ValueError("name required")\n        return v.strip()\n\nu = UserIn(id="42", name=" Ada ", email="a@b.c", age="30")\n# id coerced "42"→42, age "30"→30, name stripped\n\`\`\`\n\nBehavior:\n\n- **Coercion**: \`"42"\` → \`42\`, \`"30.5"\` → \`30.5\` where safe (strict mode disables this)\n- **Validation errors**: raises \`ValidationError\` listing EVERY bad field — not just the first\n- \`Field()\`: constraints (\`ge\`, \`le\`, \`min_length\`, \`pattern\`), defaults, descriptions\n- \`field_validator\`/\`model_validator\`: custom rules; \`@field_validator\` runs after type coercion\n- \`model_config = ConfigDict(extra="forbid")\` — reject unexpected keys (default ignores them)\n- \`.model_dump()\` / \`.model_dump_json()\` — serialize; \`.model_validate(dict)\` — parse external data\n\nPydantic v2 is written in Rust (pydantic-core) — fast enough for request-path validation; it's the de-facto standard in FastAPI.\n\nWhen NOT to use: internal-only types where inputs are already typed — dataclasses are lighter. Pydantic earns its cost at boundaries: API payloads, env vars, config files, DB rows you don't trust.`,
        },
        {
          id: "pd-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from pydantic import BaseModel, ValidationError\n\nclass Item(BaseModel):\n    sku: str\n    qty: int = 1\n    price: float\n\ntry:\n    Item(sku="A1", qty="two", price=9.99)\nexcept ValidationError as e:\n    print(e.errors())\n# [{'loc': ('qty',), 'msg': 'Input should be a valid integer', ...}]\n\ngood = Item.model_validate({"sku": "A1", "qty": "3", "price": "9.99"})\nprint(good.qty, type(good.qty))   # 3 <class 'int'> — coerced`,
        },
        {
          id: "q-pydantic",
          type: "question",
          ideaId: "pydantic",
          kind: "choice",
          prompt: "API receives {\"qty\": \"three\"} for Item(qty: int). Pydantic's response:",
          options: [
            { id: "validate", text: "ValidationError listing the bad field — request rejected before reaching your logic" },
            { id: "coerce", text: "qty stays \"three\" and crashes later" },
            { id: "none", text: "Nothing — types are hints" },
          ],
          answerId: "validate",
          why: "Pydantic validates at runtime — non-coercible values raise ValidationError immediately with structured field errors.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "choose",
      title: "Choosing between them",
      simpler:
        "Rule of thumb: data you don't trust → Pydantic; fixed-shape dicts you produce/consume internally → TypedDict; small immutable records → NamedTuple; everything else → dataclass.",
      blocks: [
        {
          id: "ch-table",
          type: "compare",
          wrong: `# JSON payload — TypedDict only hints\nclass Payload(TypedDict):\n    user_id: int\n\np = Payload(user_id="abc")   # no error! crashes at p['user_id'] + 1`,
          right: `# same payload — Pydantic validates\nclass Payload(BaseModel):\n    user_id: int\n\nPayload(user_id="abc")   # ValidationError right here`,
          why: "Boundary data needs runtime validation; TypedDict's static-only nature leaves the crash for later.",
        },
        {
          id: "ch-anatomy",
          type: "text",
          body: `Decision guide:\n\n- **API request/response bodies, env vars, config files, webhook payloads** → Pydantic (real validation + coercion)\n- **JSON-shaped dicts passed between your own functions** → TypedDict (free, static, dict-native)\n- **Immutable value objects: Point, RGB, DB row tuples** → NamedTuple (tiny, tuple-compatible)\n- **Mutable domain objects with defaults and methods** → dataclass (from py-dataclasses)\n\nThey compose: validate external input with Pydantic → convert to dataclass/NamedTuple for internal use → annotate dict boundaries with TypedDict. The validation happens ONCE at the edge; inside, plain typed code stays fast and simple.\n\nAnti-pattern: wrapping every internal type in Pydantic 'just in case' — you pay validation cost and lose dataclass ergonomics for types that were never untrusted.`,
        },
        {
          id: "q-choose",
          type: "question",
          ideaId: "when-which",
          kind: "choice",
          prompt: "Internal function returns a fixed-shape dict consumed by three other functions. Best container?",
          options: [
            { id: "typeddict", text: "TypedDict — static checking, zero runtime cost, dict-native" },
            { id: "pydantic", text: "Pydantic — safest choice always" },
            { id: "namedtuple", text: "NamedTuple — always better" },
          ],
          answerId: "typeddict",
          why: "Trusted internal dicts don't need runtime validation — TypedDict gives static safety for free. Pydantic is for untrusted boundaries.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Pydantic for API payloads, env vars, config, any untrusted input",
      "TypedDict for JSON-shaped dicts between your own functions",
      "NamedTuple for small immutable records (coordinates, rows, returns)",
      "dataclass for mutable domain objects",
      "Field constraints + field_validator for business rules at the boundary",
    ],
    avoid: [
      "TypedDict when you need runtime validation — it only hints",
      "NamedTuple when you need mutability or attribute defaults with methods",
      "Pydantic for every internal type — validation cost without benefit",
      "Mixing representations without a conversion point — pick one per layer",
    ],
  },

  explain: {
    prompt: "Compare TypedDict, NamedTuple, and Pydantic: what each guarantees, when each is appropriate, and how they compose at system boundaries.",
    modelAnswer:
      "TypedDict is a static-only description of a dict's keys and value types — it catches typos and missing keys in the type checker but enforces nothing at runtime. NamedTuple is an immutable tuple with named fields — tiny, unpackable, hashable, ideal for fixed records. Pydantic BaseModel validates and coerces at runtime: wrong types raise ValidationError, strings coerce where safe, Field() adds constraints, validators add business rules. The composition pattern: validate once at trust boundaries (API input, env vars, files) with Pydantic, convert to typed domain objects (dataclass/NamedTuple) inside, and use TypedDict for dict-shaped data passed between your own functions. Choosing Pydantic everywhere wastes validation cost on already-trusted data; choosing TypedDict at boundaries lets bad data crash deep in your logic.",
  },

  reviewQuestions: [
    {
      id: "r-typeddict",
      ideaId: "typeddict",
      kind: "choice",
      prompt: "TypedDict guarantees at runtime:",
      options: [
        { id: "none", text: "Nothing — it's a static hint only" },
        { id: "keys", text: "Keys exist" },
        { id: "types", text: "Value types are correct" },
      ],
      answerId: "none",
      why: "TypedDict lives in annotations — runtime sees a plain dict.",
      difficulty: 1,
    },
    {
      id: "r-namedtuple",
      ideaId: "namedtuple-limits",
      kind: "choice",
      prompt: "NamedTuple instances are:",
      options: [
        { id: "immutable", text: "Immutable tuples with named field access" },
        { id: "mutable", text: "Mutable objects" },
        { id: "dicts", text: "Dict subclasses" },
      ],
      answerId: "immutable",
      why: "NamedTuple subclasses tuple — immutable, unpackable, hashable.",
      difficulty: 1,
    },
    {
      id: "r-pydantic",
      ideaId: "pydantic",
      kind: "choice",
      prompt: "Pydantic's key advantage over TypedDict:",
      options: [
        { id: "runtime", text: "Runtime validation and coercion — bad data fails at construction" },
        { id: "static", text: "Better static checking" },
        { id: "speed", text: "It's faster" },
      ],
      answerId: "runtime",
      why: "Pydantic enforces at runtime; TypedDict only helps the type checker.",
      difficulty: 2,
    },
    {
      id: "r-choose",
      ideaId: "when-which",
      kind: "choice",
      prompt: "Webhook payload arrives as raw JSON. First step?",
      options: [
        { id: "pydantic", text: "Parse into a Pydantic model — validate before touching fields" },
        { id: "typeddict", text: "Annotate as TypedDict and trust it" },
        { id: "dict", text: "Keep as dict, check fields ad hoc" },
      ],
      answerId: "pydantic",
      why: "Untrusted external data needs runtime validation at the boundary — Pydantic's job.",
      difficulty: 2,
    },
  ],

  summary: [
    "TypedDict: static dict schema — no runtime enforcement",
    "NamedTuple: immutable named-field tuples — tiny records",
    "Pydantic: runtime validation + coercion — for untrusted data",
    "Validate at boundaries, keep internals light",
    "dataclass remains the default for mutable domain objects",
  ],

  sources: [
    { label: "Python docs: typing — TypedDict", url: "https://docs.python.org/3/library/typing.html#typing.TypedDict" },
    { label: "Python docs: typing — NamedTuple", url: "https://docs.python.org/3/library/typing.html#typing.NamedTuple" },
    { label: "Pydantic documentation", url: "https://docs.pydantic.dev/latest/" },
    { label: "Real Python: Data Classes vs. Pydantic", url: "https://realpython.com/python-data-classes/" },
  ],
};
