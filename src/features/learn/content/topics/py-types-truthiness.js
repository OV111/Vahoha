// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-types-truthiness",
  title: "Types, duck typing, conversion and truthiness",
  mystery: "A settings flag stored the string \"false\". The feature stayed on for every user who ever touched the setting. Why?",
  minutes: 25,
  lang: "python",
  requires: ["py-core-collections"],

  shortAnswer:
    "Python is dynamically typed: objects carry their type, names do not. It is also duck-typed: code asks what an object can do, not what class it belongs to. Convert explicitly with int(), str(), bool() and friends, and remember that only a small set of values is falsy: None, False, 0, 0.0, \"\" and empty containers.",

  ideas: [
    { id: "dynamic-types", text: "Names are untyped labels; the object holds the type, and it can change on rebinding" },
    { id: "duck-typing", text: "Code should rely on what an object supports (methods, attributes), not its class" },
    { id: "explicit-convert", text: "Convert at the boundary with int(), float(), str(), bool(); never trust raw input types" },
    { id: "falsy-set", text: "Only None, False, 0, 0.0, '', empty containers and a few others are falsy" },
    { id: "string-truthy", text: "Any non-empty string is truthy, including '0' and 'false'" },
  ],

  misconceptions: [
    {
      id: "string-false",
      belief: "the string 'false' is falsy, like False",
      correction: "Only the exact values in the falsy set count. 'false' is a non-empty string, so it is truthy. Parse it explicitly: value.lower() == 'true'.",
    },
    {
      id: "type-equals-class",
      belief: "type(x) is the only correct way to check a type",
      correction: "isinstance(x, cls) also accepts subclasses, which is almost always what you want. type() checks the exact class only.",
    },
    {
      id: "nonempty-container-truthy",
      belief: "[0] and {'a': 0} are falsy because they contain falsy values",
      correction: "A container's truthiness depends only on whether it is empty. [0] is truthy: it has one item, even though that item is 0.",
    },
  ],

  sections: [
    {
      id: "dynamic",
      title: "Dynamic typing and duck typing",
      simpler:
        "A hiring manager does not ask what school you went to. They ask 'can you do the job?'. Python asks the same of your objects: show me the methods, not the class name.",
      blocks: [
        {
          id: "dynamic-1",
          type: "text",
          body: `Python is **dynamically typed**: a name has no fixed type. \`x = 1\` then \`x = "one"\` rebinds the same name to a different object; nothing complains. The type lives on the object, checked at runtime.

That pairs with **duck typing**: instead of asking 'are you a list?', Python code asks 'can you be iterated?', 'can you be called?', 'do you have a .read()?'. Any object that supports the operation works. This is why \`for line in file\` works for real files, lists of lines, and generators alike.`,
        },
        {
          id: "dynamic-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def line_count(source):
    return sum(1 for line in source)   # works for files, lists, generators

print(line_count(["a", "b"]))          # prints: 2

x = 1
print(type(x))                        # prints: <class 'int'>
x = "one"
print(type(x))                        # prints: <class 'str'>`,
        },
        {
          id: "dynamic-checks",
          type: "text",
          body: `When you do need to check types, prefer capability checks over class checks:

- \`isinstance(x, Iterable)\` from \`collections.abc\` asks 'can this be iterated?'
- \`hasattr(obj, "close")\` asks 'does it support this?'
- \`callable(f)\` asks 'can this be called?'

\`isinstance\` accepts subclasses; \`type(x) is int\` rejects them. Since \`bool\` is a subclass of \`int\`, \`isinstance(True, int)\` is \`True\` — a classic surprise.`,
        },
        {
          id: "q-duck",
          type: "question",
          ideaId: "duck-typing",
          kind: "choice",
          prompt: "A function does `data.read()`. Which objects should it accept?",
          options: [
            { id: "any-read", text: "Any object with a .read() method, whatever its class" },
            { id: "file-only", text: "Only objects whose type is exactly io.TextIOWrapper" },
            { id: "str-only", text: "Only strings" },
          ],
          answerId: "any-read",
          why: "Duck typing: the function needs .read() to exist, not a specific class. Files, StringIO, HTTP responses and custom wrappers all qualify.",
          difficulty: 1,
        },
        {
          id: "q-isinstance",
          type: "question",
          ideaId: "dynamic-types",
          kind: "predict",
          prompt: "What does this print?",
          code: `print(isinstance(True, int), type(True) is int)`,
          options: [
            { id: "tt", text: "True False" },
            { id: "ff", text: "False False" },
            { id: "tf", text: "True True" },
          ],
          answerId: "tt",
          why: "bool subclasses int, so isinstance(True, int) is True. type() is exact, so it is False. isinstance is almost always the right check.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "convert",
      title: "Converting types at the boundary",
      simpler:
        "Everything from outside — user input, JSON, env vars — arrives as a string. Convert once, at the edge, and keep the inside of your program typed.",
      blocks: [
        {
          id: "convert-1",
          type: "text",
          body: `The conversion functions are constructors of the same names: \`int()\`, \`float()\`, \`str()\`, \`bool()\`, \`list()\`, \`dict()\`, \`set()\`, \`tuple()\`. They build a new object of that type from the input.

The rules that bite people:

- \`int("42")\` works; \`int("3.5")\` raises ValueError (use \`int(float("3.5"))\` or \`int("3.5".split(".")[0])\` — better: validate first).
- \`float("nan")\` and \`float("inf")\` succeed and produce values that break comparisons.
- \`bool("false")\` is \`True\`, because any non-empty string is truthy.
- \`int(True)\` is 1; booleans are ints.

Validate before converting: \`str.isdigit()\`, or better, a schema library like Pydantic.`,
        },
        {
          id: "convert-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `print(int("42"))        # prints: 42
print(float("3.5"))      # prints: 3.5
print(str(42))           # prints: 42
print(bool("false"))     # prints: True  (non-empty string!)
print(bool(""))          # prints: False

try:
    int("3.5")
except ValueError as e:
    print("ValueError")  # prints: ValueError`,
        },
        {
          id: "convert-case",
          type: "realCase",
          title: "The 'false' string that kept the flag on",
          situation: "A feature flag came from an env var as a string. The check was `if settings['enabled']:`.",
          problem: "Setting ENABLED=false in production changed nothing; the feature stayed on.",
          cause: "The value was the string 'false', which is truthy. Only the exact string 'false' compares equal to False after parsing — raw truthiness does not parse.",
          fix: "Parse explicitly at the boundary: `enabled = os.environ.get('ENABLED', 'false').lower() == 'true'`, or use a settings library that coerces types.",
        },
        {
          id: "q-convert",
          type: "question",
          ideaId: "explicit-convert",
          kind: "find-bug",
          prompt: "AI wrote this age check for JSON input. What is wrong?",
          code: `def is_adult(profile):
    return profile["age"] >= 18

print(is_adult({"age": "20"}))`,
          options: [
            { id: "crash", text: "TypeError: '>=' not supported between 'str' and 'int'" },
            { id: "works", text: "True" },
            { id: "coerce", text: "True, Python converts automatically" },
          ],
          answerId: "crash",
          why: "JSON numbers can arrive as strings. Convert at the boundary: age = int(profile['age']) after validating, then compare.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "truthiness",
      title: "Truthiness: what counts as false",
      simpler:
        "In an if, Python does not ask 'is this True?'. It asks 'is this in the small club of false things?'. Everything else gets in.",
      blocks: [
        {
          id: "truth-1",
          type: "text",
          body: `The complete list of **falsy** values in Python:

- \`None\`, \`False\`
- \`0\`, \`0.0\`, \`0j\` (and \`Decimal(0)\`, \`Fraction(0)\`)
- \`""\`, \`b""\` (empty strings/bytes)
- \`[]\`, \`()\`, \`{}\`, \`set()\`, \`range(0)\`, empty custom containers

Everything else is truthy — including \`"0"\`, \`"false"\`, \`[0]\`, \`{"a": 0}\` and \`[[]]\`. A container is falsy only when it is **empty**, never because of what is inside.`,
        },
        {
          id: "truth-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `values = [None, 0, 0.0, "", [], {}, "0", "false", [0], {"a": 0}]
for v in values:
    print(repr(v), "->", bool(v))
# prints:
# None -> False
# 0 -> False
# 0.0 -> False
# '' -> False
# [] -> False
# {} -> False
# '0' -> True
# 'false' -> True
# [0] -> True
# {'a': 0} -> True`,
        },
        {
          id: "truth-idioms",
          type: "text",
          body: `Two idioms lean on truthiness, and both have a sharper version:

- \`x or default\` returns \`default\` when \`x\` is falsy — but also when \`x\` is legitimately \`0\`, \`""\` or \`[]\`. If 0 is a real value, write \`x if x is not None else default\`.
- \`if user:\` skips empty dicts and empty lists too. If you mean 'no user', write \`if user is not None:\`.`,
        },
        {
          id: "q-truthy",
          type: "question",
          ideaId: "string-truthy",
          kind: "predict",
          prompt: "What does this print?",
          code: `name = "0"
if name:
    print("hello", name)
else:
    print("anonymous")`,
          options: [
            { id: "hello", text: "hello 0" },
            { id: "anon", text: "anonymous" },
          ],
          answerId: "hello",
          why: "'0' is a non-empty string, so it is truthy. Only the integer 0 is falsy.",
          difficulty: 1,
        },
        {
          id: "q-or-default",
          type: "question",
          ideaId: "falsy-set",
          kind: "find-bug",
          prompt: "AI wrote this to show a count, defaulting to 'many'. What is wrong?",
          code: `count = 0
label = count or "many"
print(label)`,
          options: [
            { id: "many", text: "Prints 'many', but 0 is a real count" },
            { id: "zero", text: "Prints 0" },
          ],
          answerId: "many",
          why: "0 is falsy, so `or` substitutes the default even though zero is meaningful. Use `count if count is not None else 'many'` when only None should trigger the default.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "isinstance() for type checks; it respects inheritance",
      "collections.abc (Iterable, Sized, Callable) for capability checks",
      "int(), float(), str() at the boundary where external data enters",
      "Explicit comparisons (is not None, == 'true') when falsy values are meaningful",
    ],
    avoid: [
      "Relying on truthiness to parse strings like 'false' or '0'",
      "x or default when 0, '', or [] are valid values",
      "type(x) is SomeClass when subclasses should count",
    ],
  },

  explain: {
    prompt: "Why did `if config['enabled']:` ignore ENABLED=false, and how should string flags be handled?",
    modelAnswer:
      "The value was the string 'false', and every non-empty string is truthy in Python, so the if-branch always ran. Truthiness only recognizes a fixed falsy set: None, False, 0, 0.0, empty string and empty containers. 'false' is not False. The fix is to parse at the boundary: read the env var, normalize case, and compare explicitly, e.g. os.environ.get('ENABLED','false').lower() == 'true', or use a settings library that coerces types. The same rule applies to `x or default`: it fires for 0 and [] too, so when those are meaningful values use `x if x is not None else default` instead.",
  },

  reviewQuestions: [
    {
      id: "r-bool-str",
      ideaId: "string-truthy",
      kind: "predict",
      prompt: "What does this print?",
      code: `print(bool("False"), bool(" "), bool([]), bool([0]))`,
      options: [
        { id: "tfts", text: "True True False True" },
        { id: "ffff", text: "False False False False" },
        { id: "tftf", text: "True False False True" },
      ],
      answerId: "tfts",
      why: "'False' and ' ' are non-empty strings (truthy). [] is empty (falsy). [0] has one item (truthy).",
      difficulty: 1,
    },
    {
      id: "r-is-none",
      ideaId: "falsy-set",
      kind: "choice",
      prompt: "A function takes `limit` where 0 means 'no limit'. Which default expression is correct?",
      options: [
        { id: "isnone", text: "limit if limit is not None else 100" },
        { id: "or", text: "limit or 100" },
        { id: "bool", text: "bool(limit) or 100" },
      ],
      answerId: "isnone",
      why: "0 is falsy, so `or` would wrongly replace a real 0. Only None should trigger the default.",
      difficulty: 2,
    },
    {
      id: "r-duck-abc",
      ideaId: "duck-typing",
      kind: "choice",
      prompt: "Which import gives you the abstract collection types for isinstance checks?",
      options: [
        { id: "abc", text: "from collections.abc import Iterable, Sized, Callable" },
        { id: "types", text: "from types import Iterable" },
        { id: "builtins", text: "No import; Iterable is a builtin" },
      ],
      answerId: "abc",
      why: "The ABCs live in collections.abc; types has different helpers (like FunctionType).",
      difficulty: 2,
    },
    {
      id: "r-convert",
      ideaId: "explicit-convert",
      kind: "predict",
      prompt: "What does this print?",
      code: `print(int(float("3.9")), str(7) + "1")`,
      options: [
        { id: "37", text: "3 71" },
        { id: "err", text: "ValueError" },
        { id: "39", text: "39 71" },
      ],
      answerId: "37",
      why: "float('3.9') is 3.9; int() truncates toward zero → 3. str(7)+'1' concatenates → '71'.",
      difficulty: 1,
    },
  ],

  summary: [
    "Names are untyped; objects carry types, and duck typing asks what an object can do, not its class",
    "isinstance respects inheritance; type() is exact. isinstance(True, int) is True",
    "Convert external data explicitly at the boundary: int(), float(), str(), and validate first",
    "Falsy values are only None, False, numeric zero, empty string/bytes and empty containers",
    "'0', 'false', [0] and {'a': 0} are all truthy; parse strings explicitly",
  ],

  sources: [
    { label: "Python docs: The Python data model — objects", url: "https://docs.python.org/3/reference/datamodel.html#objects-values-and-types" },
    { label: "Python glossary: duck typing", url: "https://docs.python.org/3/glossary.html#term-duck-typing" },
    { label: "Python docs: Built-in types — truth value testing", url: "https://docs.python.org/3/library/stdtypes.html#truth-value-testing" },
    { label: "PEP 20 — The Zen of Python", url: "https://peps.python.org/pep-0020/" },
  ],
};
