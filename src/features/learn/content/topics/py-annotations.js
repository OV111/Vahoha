// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-annotations",
  title: "Type hints and docstrings",
  mystery: "A function was annotated `-> int` and returned None on one path. It passed every manual test and mypy flagged it in four seconds. What did the annotation actually check?",
  minutes: 25,
  lang: "python",
  requires: ["py-function-args"],

  shortAnswer:
    "Annotations are hints stored on the function, not enforced at runtime — `def f(x: int) -> str` documents intent and feeds type checkers, but Python still runs whatever you pass. Docstrings are string literals right after def/class that become __doc__ and power help().",

  ideas: [
    { id: "hints-not-enforced", text: "Annotations never change runtime behavior; wrong types still run — checkers like mypy enforce them statically" },
    { id: "annotation-positions", text: "Parameters take `name: type`, the return takes `-> type`; both live in __annotations__" },
    { id: "modern-union", text: "Use X | None and list[int] (PEP 604/585, Python 3.10+); Optional/Union/List are the old spelling" },
    { id: "docstring-is-doc", text: "The first string literal in a function/class/module becomes __doc__ and shows in help()" },
    { id: "docstring-conventions", text: "One-line summary first, blank line, then details; imperative mood per PEP 257" },
  ],

  misconceptions: [
    {
      id: "annotations-enforce",
      belief: "annotating a parameter makes Python reject wrong types at runtime",
      correction: "Annotations are inert at runtime — f('x') on `def f(x: int)` runs fine and returns whatever the body does. Enforcement is a static checker's job (mypy, pyright) or a runtime lib (Pydantic, beartype).",
    },
    {
      id: "docstring-is-comment",
      belief: "a docstring is just a comment that happens to use triple quotes",
      correction: "Unlike # comments, a docstring is a real string object stored as __doc__. help(), inspect.getdoc() and documentation tools read it.",
    },
    {
      id: "old-typing-imports",
      belief: "You must write Optional[int] and List[int] from typing",
      correction: "Since Python 3.9/3.10, builtins are subscriptable and | makes unions: list[int], int | None. The typing imports still work but are the legacy spelling.",
    },
  ],

  sections: [
    {
      id: "hints",
      title: "Writing annotations",
      simpler:
        "A type hint is a label next to each parameter and the return value. Python stores the labels but never checks them — they're for humans and static checkers like mypy.",
      blocks: [
        {
          id: "hints-1",
          type: "text",
          body: `Annotate parameters with \`name: type\` and the return with \`-> type\`:

\`\`\`python
def greet(name: str, punct: str = "!") -> str:
    return f"hi {name}{punct}"
\`\`\`

Everything after \`def f(\` can take hints: \`*args: int\`, \`**kwargs: str\`, keyword-only params. Variable annotations (\`count: int = 0\`) work too. The annotations land in \`f.__annotations__\` as real objects — evaluated at def time unless you use \`from __future__ import annotations\` (which stores them as strings).

Modern spellings (3.10+): \`int | None\` instead of \`Optional[int]\`, \`list[int]\` instead of \`List[int]\`, \`dict[str, int]\` for key/value types.`,
        },
        {
          id: "hints-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def parse_port(raw: str) -> int:
    """Convert a CLI port string to int."""
    return int(raw)

def find_user(users: list[dict], uid: int) -> dict | None:
    for u in users:
        if u["id"] == uid:
            return u
    return None

print(parse_port.__annotations__)
# prints: {'raw': <class 'str'>, 'return': <class 'int'>}

# runtime does NOT enforce:
print(parse_port(8080))   # works! returns '8080'... actually int(8080) -> 8080
# annotations are documentation + checker input, nothing more`,
        },
        {
          id: "hints-gradual",
          type: "text",
          body: `Python's typing is **gradual**: you can annotate one function and leave others bare, and the checker only complains about what it can prove. \`Any\` (from \`typing\`) means 'could be anything' — an escape hatch that disables checking for that spot.

Practical rule: annotate public function signatures (parameters and return), leave messy internals loose at first. \`-> None\` matters — it tells the checker the function returns nothing, catching \`return value\` bugs.`,
        },
        {
          id: "q-hint-runtime",
          type: "question",
          ideaId: "hints-not-enforced",
          kind: "predict",
          prompt: "What does this print?",
          code: `def double(x: int) -> int:
    return x * 2

print(double("ab"))`,
          options: [
            { id: "abab", text: "abab" },
            { id: "err", text: "TypeError: x must be int" },
            { id: "six", text: "6" },
          ],
          answerId: "abab",
          why: "Annotations don't run. 'ab' * 2 repeats the string → 'abab'. A type checker would flag the call site; the interpreter happily executes it.",
          difficulty: 1,
        },
        {
          id: "q-union",
          type: "question",
          ideaId: "modern-union",
          kind: "choice",
          prompt: "The modern (3.10+) way to write 'str or None' is:",
          options: [
            { id: "pipe", text: "str | None" },
            { id: "optional", text: "Optional[str]" },
            { id: "union", text: "Union[str, None]" },
          ],
          answerId: "pipe",
          why: "PEP 604 made | the union operator and builtins subscriptable, so str | None is the current spelling. Optional/Union still work but are legacy.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "docstrings",
      title: "Docstrings: documentation that is code",
      simpler:
        "The first string inside a def, class or module isn't used by the program — but Python keeps it as __doc__, and help() prints it. It's the built-in way to say what a thing does.",
      blocks: [
        {
          id: "doc-1",
          type: "text",
          body: `A **docstring** is a string literal as the first statement of a module, class or function. Python stores it on the object's \`__doc__\` attribute — it costs nothing at runtime and tools read it everywhere:

- \`help(f)\` in the REPL or IPython prints it
- \`inspect.getdoc(f)\` retrieves it programmatically
- Sphinx/pdoc generate API docs from docstrings
- Some test runners (doctest) EXECUTE examples inside them

Conventions (PEP 257): one-line summary in imperative mood ending with a period, blank line, then details — parameters, returns, raises, examples.`,
        },
        {
          id: "doc-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def median(xs: list[float]) -> float:
    """Return the median of a non-empty list of numbers.

    Args:
        xs: numbers to summarize; must not be empty.

    Returns:
        The middle value, or the mean of the two middle values.

    Raises:
        ValueError: if xs is empty.
    """
    s = sorted(xs)
    n = len(s)
    mid = n // 2
    return s[mid] if n % 2 else (s[mid - 1] + s[mid]) / 2

print(median.__doc__.splitlines()[0])   # prints: Return the median...`,
        },
        {
          id: "doc-help",
          type: "terminal",
          title: "See docstrings in action",
          steps: [
            "Create a file stats.py with a function that has a docstring",
            "Run `uv run python` and import it",
            "Type `help(stats.median)` at the prompt",
          ],
          command: "uv run python",
          windows: "Use `py -m` or your venv's python.exe if uv is not installed.",
          expect: "help() prints the function signature followed by its docstring text — the same text you wrote in triple quotes.",
        },
        {
          id: "q-doc",
          type: "question",
          ideaId: "docstring-is-doc",
          kind: "choice",
          prompt: "Where does a function's docstring live at runtime?",
          options: [
            { id: "dunder", text: "On the function's __doc__ attribute" },
            { id: "comment", text: "Nowhere — it's stripped like a comment" },
            { id: "source", text: "Only in the .py source file" },
          ],
          answerId: "dunder",
          why: "The docstring is a real string stored as __doc__. help() and doc tools read it; it is not discarded.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "typing-real",
      title: "Where hints pay off (and where they don't)",
      simpler:
        "Hints earn their keep on public APIs and data boundaries — function signatures, JSON shapes, config. Deep inside a tricky algorithm they can become noise.",
      blocks: [
        {
          id: "typing-1",
          type: "text",
          body: `Annotate where mistakes are expensive:

- **Public functions**: signature hints let callers (and checkers) catch argument mix-ups
- **Data boundaries**: JSON payloads, DB rows, env vars — annotate the shape once, check it once
- **Return values**: \`-> None\` vs \`-> dict\` documents whether you get something back

Don't annotate:

- Every local variable in a loop — noise, and checkers infer most of it
- Third-party internals you don't control
- Anything where the honest type is \`Any\` anyway

The payoff comes when a checker reads your hints: wrong argument counts, missing returns, typos like \`usrname\` vs \`username\` become errors before runtime.`,
        },
        {
          id: "typing-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from typing import Any

def load_config(path: str) -> dict[str, Any]:
    """Parse a JSON config file."""
    ...

def total_price(order: dict) -> float:
    return sum(item["price"] * item["qty"] for item in order["items"])

# mypy would flag: total_price("oops") — str is not dict
# and flag order["items"] access if order were typed more precisely`,
        },
        {
          id: "typing-case",
          type: "realCase",
          title: "The endpoint that returned a list on Mondays",
          situation: "An API handler was annotated `-> dict` but one branch returned a list of errors. Tests passed because the branch only triggered on bad input.",
          problem: "Clients crashed parsing the response until mypy --strict flagged the inconsistent return during a routine check.",
          cause: "The annotation promised dict; the error path returned list. Python ran it anyway — annotations don't enforce.",
          fix: "Return a consistent shape (always dict with an 'errors' key) or widen the annotation to `dict | list` — and let the checker verify every return path matches.",
        },
        {
          id: "q-any",
          type: "question",
          ideaId: "hints-not-enforced",
          kind: "choice",
          prompt: "A colleague annotates everything `Any` to silence the checker. What did they actually do?",
          options: [
            { id: "disabled", text: "Turned off checking for those spots — Any means 'trust me'" },
            { id: "safe", text: "Made the code type-safe by documenting uncertainty" },
            { id: "runtime", text: "Added runtime type enforcement" },
          ],
          answerId: "disabled",
          why: "Any opts out of static checking entirely. It's a legitimate escape hatch for truly dynamic data, not a fix for real type errors.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Annotate public function signatures: parameters and -> return",
      "Use -> None for functions that return nothing",
      "Modern spellings: list[int], dict[str, X], X | None (3.10+)",
      "Docstrings on public functions, classes and modules — summary line first",
      "Let a checker (mypy/pyright) verify what you annotate",
    ],
    avoid: [
      "Expecting annotations to enforce types at runtime — they don't",
      "Annotating every local variable; annotate boundaries and signatures",
      "Any as a default answer to checker complaints",
      "Docstrings that only repeat the signature ('Gets the user')",
    ],
  },

  explain: {
    prompt: "Explain the difference between a type hint and runtime enforcement, and how docstrings differ from comments.",
    modelAnswer:
      "A type hint like `def f(x: int) -> str` is stored on the function's __annotations__ but never checked by the interpreter — f('x') still runs. Enforcement happens only in static checkers (mypy, pyright) reading the hints, or in runtime validation libs like Pydantic. Docstrings are different from # comments: they are real string objects kept as __doc__, printed by help(), consumed by documentation generators and even executed by doctest. A comment explains code to a reader of the source; a docstring is part of the object's runtime identity.",
  },

  reviewQuestions: [
    {
      id: "r-hint-runtime",
      ideaId: "hints-not-enforced",
      kind: "predict",
      prompt: "What does this print?",
      code: `def show(x: int) -> str:
    return str(x)

print(show(None))`,
      options: [
        { id: "nonestr", text: "None" },
        { id: "err", text: "TypeError: x must be int" },
        { id: "nonetype", text: "<class 'NoneType'>" },
      ],
      answerId: "nonestr",
      why: "Annotations are inert; str(None) returns 'None'. Only a static checker or runtime validator would flag the call.",
      difficulty: 1,
    },
    {
      id: "r-doc",
      ideaId: "docstring-conventions",
      kind: "choice",
      prompt: "What should the FIRST line of a good docstring be?",
      options: [
        { id: "summary", text: "A one-line imperative summary ending with a period" },
        { id: "params", text: "The full parameter list" },
        { id: "author", text: "The author's name and date" },
      ],
      answerId: "summary",
      why: "PEP 257: imperative one-liner first (it becomes the summary in help() and docs), details after a blank line.",
      difficulty: 1,
    },
    {
      id: "r-modern",
      ideaId: "modern-union",
      kind: "choice",
      prompt: "On Python 3.12, the idiomatic annotation for 'a list of ints or None' is:",
      options: [
        { id: "modern", text: "list[int] | None" },
        { id: "old", text: "Optional[List[int]]" },
        { id: "any", text: "Any" },
      ],
      answerId: "modern",
      why: "Builtins are subscriptable since 3.9 and | makes unions since 3.10 — no typing imports needed.",
      difficulty: 1,
    },
    {
      id: "r-any",
      ideaId: "hints-not-enforced",
      kind: "choice",
      prompt: "When is `Any` the honest annotation?",
      options: [
        { id: "truly", text: "When the value genuinely can be anything (e.g. untyped third-party JSON)" },
        { id: "lazy", text: "Whenever the checker complains" },
        { id: "public", text: "On every public function signature" },
      ],
      answerId: "truly",
      why: "Any is an escape hatch for genuinely dynamic data, not a way to silence real type errors.",
      difficulty: 2,
    },
  ],

  summary: [
    "Annotations document intent and feed checkers; the interpreter never enforces them",
    "name: type for params, -> type for the return; modern spellings list[int], X | None",
    "Gradual typing: annotate signatures and boundaries, leave internals loose",
    "Docstrings are real strings stored as __doc__ — help() prints them, tools document them",
    "PEP 257: one-line imperative summary first, then details",
  ],

  sources: [
    { label: "Python docs: Annotating the code — type hints", url: "https://docs.python.org/3/library/typing.html" },
    { label: "PEP 484 — Type Hints", url: "https://peps.python.org/pep-0484/" },
    { label: "PEP 257 — Docstring Conventions", url: "https://peps.python.org/pep-0257/" },
    { label: "Python docs: Built-in Functions — help()", url: "https://docs.python.org/3/library/functions.html#help" },
  ],
};
