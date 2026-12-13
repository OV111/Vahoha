// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-references-mutability",
  title: "Names, references and mutability",
  mystery: "Two users opened their settings pages and saw each other's theme. One was supposed to be a copy of the other.",
  minutes: 30,
  lang: "python",
  requires: [],

  shortAnswer:
    "A Python variable is a name attached to an object, not the object itself. `a = b` attaches a second name to the same object, so changing the object through one name shows up through the other. Some objects can change in place (mutable: lists, dicts, sets) and some cannot (immutable: ints, strings, tuples).",

  ideas: [
    { id: "name-not-box", text: "A variable is a name bound to an object; assignment moves the name, it does not copy the object" },
    { id: "aliasing", text: "Two names can point at the same object, so a change through one is visible through the other" },
    { id: "mutable-in-place", text: "Mutable objects (list, dict, set) change in place; methods like append and update return None" },
    { id: "immutable-new", text: "Immutable objects (int, str, tuple) cannot change; every 'change' builds a new object" },
    { id: "copy-depth", text: "A shallow copy shares the inner objects; a deep copy clones everything inside" },
  ],

  misconceptions: [
    {
      id: "assignment-copies",
      belief: "a = b copies the object into a new one",
      correction: "It attaches the name b to the same object a already points to. Both names share one object.",
    },
    {
      id: "append-returns",
      belief: "list.append(x) returns the longer list, so you can write a = a.append(x)",
      correction: "append changes the list in place and returns None. Write a.append(x), or use a = a + [x] which builds a new list.",
    },
    {
      id: "tuple-immutable-inside",
      belief: "a tuple is fully safe to share because it is immutable",
      correction: "The tuple itself cannot change, but the objects inside it can. A tuple holding a list still shares that list.",
    },
  ],

  sections: [
    {
      id: "names",
      title: "A variable is a name, not a box",
      simpler:
        "Think of a coat hook and a coat. `a = [1, 2]` hangs the coat on hook a. `b = a` hangs the same coat on hook b too. There is still only one coat.",
      blocks: [
        {
          id: "names-1",
          type: "text",
          body: `In many languages a variable is a box that holds a value. In Python a variable is a **name** attached to an **object**. The object lives somewhere in memory; the name is just a label that points to it.

\`x = 5\` does not put 5 into a box called x. It creates (or finds) the object \`5\` and attaches the name \`x\` to it. \`y = x\` attaches the name \`y\` to the **same** object. There is no copying anywhere.

This is why \`is\` and \`==\` are different questions. \`==\` asks "do these objects have the same value?". \`is\` asks "are these two names attached to the very same object?". Rebinding, like \`a = [9]\`, is different again: it moves the name to a new object and leaves the old one untouched.`,
        },
        { id: "names-pic", type: "picture", diagram: "copy-vs-reference", alt: "Two numbers are separate values. Two names can point to the same object." },
        {
          id: "names-code",
          type: "code",
          lang: "python",
          runnable: false,
          caption: "b is a second name for the same list",
          source: `a = [1, 2, 3]
b = a            # b now names the same list object

print(a is b)    # prints: True
print(a == b)    # prints: True

b.append(4)      # changes the object both names point to
print(a)         # prints: [1, 2, 3, 4]`,
        },
        {
          id: "names-rebind",
          type: "code",
          lang: "python",
          runnable: false,
          source: `x = [1, 2]
y = x
x = [9]          # x moves to a new object; y stays put

print(y)         # prints: [1, 2]
print(x is y)    # prints: False`,
        },
        {
          id: "q-alias",
          type: "question",
          ideaId: "aliasing",
          kind: "predict",
          prompt: "What does this print?",
          code: `cart = ["apple"]
saved = cart
cart.append("pear")
print(saved)`,
          options: [
            { id: "one", text: "['apple']", misconceptionId: "assignment-copies" },
            { id: "two", text: "['apple', 'pear']" },
            { id: "err", text: "An error: saved is not a list" },
          ],
          answerId: "two",
          why: "saved names the same list as cart. append changed that one object, so both names see the change.",
          difficulty: 1,
        },
        {
          id: "q-is-vs-eq",
          type: "question",
          ideaId: "name-not-box",
          kind: "choice",
          prompt: "Two lists have the same items but are different objects. What is `a == b` and `a is b`?",
          options: [
            { id: "tt", text: "== is True, is is False" },
            { id: "tf", text: "== is False, is is True" },
            { id: "ff", text: "Both are False" },
          ],
          answerId: "tt",
          why: "== compares values; is compares identity. Equal contents do not mean the same object.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "mutable",
      title: "Mutable objects change in place",
      simpler:
        "A whiteboard can be erased and rewritten. A printed page cannot: you make a new page. Lists, dicts and sets are whiteboards.",
      blocks: [
        {
          id: "mutable-1",
          type: "text",
          body: `The mutable built-in types are \`list\`, \`dict\`, \`set\` and \`bytearray\`. Their methods change the object itself and mostly return \`None\`: \`append\`, \`extend\`, \`pop\`, \`update\`, \`add\`, \`remove\`.

The trap: \`a = a.append(x)\` assigns \`None\` to \`a\`. The method already did the work; you do not need to reassign. If you want a new list instead, \`a + [x]\` or \`a.copy()\` builds one.`,
        },
        {
          id: "mutable-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `items = [1, 2]
result = items.append(3)

print(result)   # prints: None
print(items)    # prints: [1, 2, 3]

d = {"a": 1}
print(d.update({"b": 2}))  # prints: None
print(d)                   # prints: {'a': 1, 'b': 2}`,
        },
        {
          id: "mutable-case",
          type: "realCase",
          title: "Every user's settings changed together",
          situation: "A settings page built one dict of defaults, then gave each user `user.settings = defaults` before applying their overrides.",
          problem: "One user picked dark mode. Every other user's settings page showed dark mode too.",
          cause: "All users' settings names pointed at the same dict. Changing one changed them all, exactly like the `b = a` example above.",
          fix: "Give each user their own object: `user.settings = dict(defaults)` or `{**defaults}` creates a new dict with the same contents.",
        },
        {
          id: "q-append-none",
          type: "question",
          ideaId: "mutable-in-place",
          kind: "find-bug",
          prompt: "AI wrote this to add an item. What happens?",
          code: `def add_tag(tags, tag):
    tags = tags.append(tag)
    return tags

tags = ["news"]
print(add_tag(tags, "python"))`,
          options: [
            { id: "works", text: "['news', 'python']", misconceptionId: "append-returns" },
            { id: "none", text: "None" },
            { id: "err", text: "AttributeError" },
          ],
          answerId: "none",
          why: "append returns None and changes tags in place. Rebinding tags to the result loses the list inside the function. Just call tags.append(tag) and return tags.",
          difficulty: 2,
        },
        {
          id: "q-shared-dict",
          type: "question",
          ideaId: "mutable-in-place",
          kind: "predict",
          prompt: "What does this print?",
          code: `defaults = {"theme": "light"}
a = defaults
b = defaults
a["theme"] = "dark"
print(b["theme"])`,
          options: [
            { id: "light", text: "light", misconceptionId: "assignment-copies" },
            { id: "dark", text: "dark" },
          ],
          answerId: "dark",
          why: "a, b and defaults all name one dict. Setting a key through a is visible through b.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "immutable",
      title: "Immutable objects cannot change",
      simpler:
        "A printed ticket cannot be edited; you print a new one. `s + \"!\"` does not grow the string, it prints a new string and moves the name to it.",
      blocks: [
        {
          id: "immutable-1",
          type: "text",
          body: `The immutable built-in types are \`int\`, \`float\`, \`bool\`, \`str\`, \`bytes\`, \`tuple\`, \`frozenset\`, \`range\` and \`NoneType\`. You cannot change their contents. Operations that look like changes, like \`s += "!"\` or \`t + (3,)\`, build a **new** object and rebind the name.

This is why strings and tuples can be **dict keys** and **set members**: their value can never change, so their hash never changes. A list cannot, because mutating it would break every lookup that used it as a key.

Immutability is shallow, though: a tuple cannot gain or lose items, but an item inside it can still change if that item is mutable.`,
        },
        {
          id: "immutable-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `s = "hi"
s2 = s + "!"     # a new string object

print(s)         # prints: hi
print(s2)        # prints: hi!

t = (1, 2)
t2 = t + (3,)
print(t)         # prints: (1, 2)
print(t2)        # prints: (1, 2, 3)`,
        },
        {
          id: "immutable-shallow",
          type: "code",
          lang: "python",
          runnable: false,
          source: `pair = ([1, 2], "a")
pair[0].append(3)   # the tuple is unchanged; the list inside it grew

print(pair)         # prints: ([1, 2, 3], 'a')`,
        },
        {
          id: "q-tuple-key",
          type: "question",
          ideaId: "immutable-new",
          kind: "choice",
          prompt: "Which of these can be a dict key?",
          options: [
            { id: "tuple", text: "(1, 2, 3)" },
            { id: "list", text: "[1, 2, 3]", misconceptionId: "tuple-immutable-inside" },
            { id: "dict", text: "{'a': 1}" },
            { id: "set", text: "{1, 2, 3}" },
          ],
          answerId: "tuple",
          why: "Tuples of immutables are hashable. Lists, dicts and sets are mutable, so Python refuses them as keys.",
          difficulty: 1,
        },
        {
          id: "q-new-object",
          type: "question",
          ideaId: "immutable-new",
          kind: "predict",
          prompt: "What does this print?",
          code: `a = "x"
b = a
a += "y"
print(b)`,
          options: [
            { id: "xy", text: "xy", misconceptionId: "assignment-copies" },
            { id: "x", text: "x" },
          ],
          answerId: "x",
          why: "Strings are immutable. a += 'y' builds a new object 'xy' and rebinds a. b still names the old 'x'.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "copying",
      title: "Copying: shallow vs deep",
      simpler:
        "A shallow copy is a new box holding the same things. A deep copy is a new box holding new copies of those things, all the way down.",
      blocks: [
        {
          id: "copy-1",
          type: "text",
          body: `Sometimes you do need a real copy. \`list(x)\`, \`x.copy()\`, \`x[:]\` and \`dict(x)\` all make a **shallow** copy: a new outer object whose items are the **same** inner objects. Mutating the copy's top level is safe; mutating something nested still hits the original.

For a full copy use \`copy.deepcopy(x)\`. It recursively clones every object inside. It is slower and can fail on things that cannot be copied (open files, locks, connections), so reach for it only when you truly need independence.`,
        },
        {
          id: "copy-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import copy

rows = [["a", 1], ["b", 2]]
shallow = rows.copy()
deep = copy.deepcopy(rows)

shallow[0].append("changed")
deep[0].append("changed")

print(rows)     # prints: [['a', 1, 'changed'], ['b', 2]]
print(deep[0])  # prints: ['a', 1, 'changed']
print(shallow[0])  # prints: ['a', 1, 'changed']`,
        },
        {
          id: "copy-compare",
          type: "compare",
          wrong: `def checkout(cart):
    working = cart          # not a copy
    working.append(fee())
    return working          # the caller's cart grew too`,
          right: `def checkout(cart):
    working = list(cart)    # a new list, same items
    working.append(fee())
    return working          # the caller's cart is untouched`,
          why: "checkout must not change its input. A shallow copy is enough when the function only adds or removes top-level items; use deepcopy when it mutates nested objects.",
        },
        {
          id: "copy-case",
          type: "realCase",
          title: "The draft that edited the published page",
          situation: "An editor loaded an article into `draft = article`, let the author edit it, then saved 'the draft' as a new version.",
          problem: "Saving a draft also changed the live article, because both names pointed at one dict.",
          cause: "draft was an alias, not a copy. Every keystroke wrote straight into the published object.",
          fix: "Start from a deep copy: `draft = copy.deepcopy(article)`. Autosave writes to the draft; publishing copies it back deliberately.",
        },
        {
          id: "q-deep",
          type: "question",
          ideaId: "copy-depth",
          kind: "choice",
          prompt: "A function receives `config = {\"db\": {\"host\": \"a\"}}` and must change `config[\"db\"][\"host\"]` without affecting the caller. Which copy works?",
          options: [
            { id: "deep", text: "copy.deepcopy(config)" },
            { id: "shallow", text: "config.copy()" },
            { id: "none", text: "No copy is needed if you only touch nested keys" },
          ],
          answerId: "deep",
          why: "A shallow copy shares the inner 'db' dict, so editing its host still hits the caller's object. Only a deep copy separates nested mutables.",
          difficulty: 2,
        },
        {
          id: "q-when-copy",
          type: "question",
          ideaId: "copy-depth",
          kind: "choice",
          prompt: "When is `deepcopy` usually the wrong first choice?",
          options: [
            { id: "nested", text: "When the object graph is huge and you only need the top level changed" },
            { id: "nested-ok", text: "When you must mutate objects nested several levels deep" },
            { id: "never", text: "Never; shallow copies are always wrong" },
          ],
          answerId: "nested",
          why: "deepcopy walks and clones everything: slow on big structures, and it fails on uncopyable objects like files and locks. Prefer shallow copies, or restructure so sharing is intended.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Use `is` to check identity (same object) and `==` to check value",
      "Copy with `list(x)`, `dict(x)` or `x.copy()` when a function must not mutate its input's top level",
      "Use `copy.deepcopy` only when nested objects must be independent too",
      "Use tuples and strings as dict keys; they cannot change under the dict",
    ],
    avoid: [
      "Writing `a = a.append(x)`; append returns None",
      "Assuming `a = b` protects b from changes to a",
      "Reaching for deepcopy by default; it is slow and fails on uncopyable objects",
    ],
  },

  explain: {
    prompt: "A teammate says 'in Python, `a = b` copies b'. Explain what actually happens, with an example where it matters.",
    modelAnswer:
      "Assignment never copies in Python. `a = b` attaches the name b to the same object a already names, so both names share one object. If that object is mutable, like a list or dict, a change through either name is visible through the other. For example, `defaults = {'theme': 'light'}; user.settings = defaults` means every user who got that assignment shares one settings dict; changing one user's theme changes everyone's. To get independence you must copy explicitly: `dict(defaults)` for a shallow copy of the top level, or `copy.deepcopy` when nested objects must also be separate. Immutable objects like strings and tuples cannot change in place, so sharing them is safe.",
  },

  reviewQuestions: [
    {
      id: "r-alias-print",
      ideaId: "aliasing",
      kind: "predict",
      prompt: "What does this print?",
      code: `a = [1, 2]
b = a
a.append(3)
b = [9]
print(a)`,
      options: [
        { id: "139", text: "[1, 2, 3]" },
        { id: "199", text: "[1, 2, 3, 9]", misconceptionId: "assignment-copies" },
        { id: "9", text: "[9]" },
      ],
      answerId: "139",
      why: "b = a aliases the list, so append shows in both. But b = [9] rebinds b to a new object; a still names the old list.",
      difficulty: 2,
    },
    {
      id: "r-is",
      ideaId: "name-not-box",
      kind: "predict",
      prompt: "What does this print?",
      code: `x = [1]
y = [1]
print(x == y, x is y)`,
      options: [
        { id: "tf", text: "True False" },
        { id: "tt", text: "True True" },
        { id: "ff", text: "False False" },
      ],
      answerId: "tf",
      why: "The lists have equal contents but are two different objects.",
      difficulty: 1,
    },
    {
      id: "r-append",
      ideaId: "mutable-in-place",
      kind: "predict",
      prompt: "What does this print?",
      code: `nums = [1, 2]
nums.append(nums.append(3))
print(nums)`,
      options: [
        { id: "none", text: "[1, 2, 3, None]" },
        { id: "nested", text: "[1, 2, [1, 2, 3]]" },
        { id: "123", text: "[1, 2, 3]" },
      ],
      answerId: "none",
      why: "The inner append runs first, mutating nums to [1, 2, 3] and returning None. The outer append then adds that None, giving [1, 2, 3, None].",
      difficulty: 3,
    },
    {
      id: "r-copy-fix",
      ideaId: "copy-depth",
      kind: "choice",
      prompt: "`snapshot = state` must not see later changes to `state`'s nested `items` list. What do you write?",
      options: [
        { id: "deep", text: "snapshot = copy.deepcopy(state)" },
        { id: "slice", text: "snapshot = state[:]" },
        { id: "alias", text: "snapshot = state", misconceptionId: "assignment-copies" },
      ],
      answerId: "deep",
      why: "state[:] is a shallow copy that still shares the nested list. Only deepcopy separates it.",
      difficulty: 2,
    },
  ],

  summary: [
    "A variable is a name attached to an object; `a = b` shares the object, it does not copy it",
    "`is` asks about identity, `==` about value",
    "Mutable objects (list, dict, set) change in place and their methods return None",
    "Immutable objects (int, str, tuple) cannot change; 'changes' build new objects",
    "Shallow copies share inner objects; deepcopy clones everything, at a cost",
  ],

  sources: [
    { label: "Python docs: Objects, values and types", url: "https://docs.python.org/3/reference/datamodel.html#objects-values-and-types" },
    { label: "Python docs: Mutable sequence types", url: "https://docs.python.org/3/library/stdtypes.html#mutable-sequence-types" },
    { label: "Python docs: copy — shallow and deep copy operations", url: "https://docs.python.org/3/library/copy.html" },
    { label: "Real Python: Mutable vs immutable types", url: "https://realpython.com/python-mutable-vs-immutable-types/" },
  ],
};
