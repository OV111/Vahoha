// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-core-collections",
  title: "Lists, dicts, sets, tuples and unpacking",
  mystery: "A report grouped 10,000 rows by country and ran in 40 seconds. The same job written with a dict took 0.1 seconds. What changed?",
  minutes: 30,
  lang: "python",
  requires: ["py-references-mutability"],

  shortAnswer:
    "Python's four core collections each have one job: list for ordered sequences, dict for key lookups, set for uniqueness, tuple for fixed records. Pick by the operation you need most. Unpacking lets you split any of them into names in one line.",

  ideas: [
    { id: "pick-by-operation", text: "Choose the collection by its main operation: index by position (list), by key (dict), membership/uniqueness (set), fixed record (tuple)" },
    { id: "list-methods", text: "List methods mutate in place and return None; sorted() returns a new list" },
    { id: "dict-lookup", text: "Dict lookup is O(1) on average; get() with a default avoids KeyError" },
    { id: "set-algebra", text: "Sets do union, intersection and difference with operators, and remove duplicates for free" },
    { id: "unpacking", text: "a, b = pair, first, *rest = items and {**d1, **d2} split or merge collections in one expression" },
  ],

  misconceptions: [
    {
      id: "sorted-mutates",
      belief: "sorted(xs) sorts the list in place, like xs.sort()",
      correction: "sorted() builds a new list and leaves the original alone. sort() sorts in place and returns None. Use whichever you meant.",
    },
    {
      id: "list-for-lookup",
      belief: "A list is fine for looking things up by name or id",
      correction: "List lookup scans every item, O(n). A dict answers key lookups in ~O(1). That is the 40-second vs 0.1-second difference.",
    },
    {
      id: "set-order",
      belief: "Sets keep items in the order you added them",
      correction: "Sets are unordered. Iterating a set gives an arbitrary (stable per run, but not insertion) order. Need order? Use a dict or list.",
    },
  ],

  sections: [
    {
      id: "lists",
      title: "Lists: ordered, mutable sequences",
      simpler:
        "A list is a row of numbered hooks. Items keep their positions, you can add and remove them, and `items[2]` asks for hook number 2.",
      blocks: [
        {
          id: "lists-1",
          type: "text",
          body: `A \`list\` holds an ordered sequence of anything: \`[1, "two", 3.0]\`. Index from 0; negative indexes count from the end (\`xs[-1]\` is the last item). Slicing \`xs[1:4]\`, \`xs[:3]\`, \`xs[::2]\` builds new lists.

The methods split into two families. **Mutating** ones change the list and return \`None\`: \`append\`, \`extend\`, \`insert\`, \`remove\`, \`pop\`, \`sort\`, \`reverse\`, \`clear\`. **Non-mutating** ones return a value: \`index\`, \`count\`, \`copy\`. The built-in \`sorted(xs)\` always returns a new list, and \`len(xs)\`, \`x in xs\`, \`min(xs)\`, \`max(xs)\`, \`sum(xs)\` work on any sequence.`,
        },
        {
          id: "lists-code",
          type: "code",
          lang: "python",
          runnable: false,
          caption: "The methods you will actually use",
          source: `nums = [3, 1, 2]

sorted_nums = sorted(nums)   # new list, original untouched
print(sorted_nums, nums)     # prints: [1, 2, 3] [3, 1, 2]

nums.sort()                 # in place, returns None
print(nums.pop())           # prints: 3 (removes last)
print(nums)                 # prints: [1, 2]
print(nums.index(2))        # prints: 1`,
        },
        {
          id: "lists-compare",
          type: "compare",
          wrong: `def top_scores(scores):
    return scores.sort(reverse=True)[:3]   # sort returns None`,
          right: `def top_scores(scores):
    return sorted(scores, reverse=True)[:3]`,
          why: "sort() mutates scores and returns None, so top_scores returns None[:3]. sorted() returns the new list you slice.",
        },
        {
          id: "lists-case",
          type: "realCase",
          title: "The function that returned None",
          situation: "A report helper did `return rows.sort(key=..., reverse=True)[:10]` to get the top ten rows.",
          problem: "Every caller got None, and downstream code crashed slicing it.",
          cause: "list.sort() returns None by design: it sorts in place. The slice was applied to None, not to the sorted list.",
          fix: "Use `sorted(rows, key=..., reverse=True)[:10]`, or sort in place on its own line and then slice rows.",
        },
        {
          id: "q-sort",
          type: "question",
          ideaId: "list-methods",
          kind: "predict",
          prompt: "What does this print?",
          code: `xs = [3, 1, 2]
ys = xs.sort()
print(ys, xs)`,
          options: [
            { id: "none-sorted", text: "None [1, 2, 3]" },
            { id: "list", text: "[1, 2, 3] [1, 2, 3]", misconceptionId: "sorted-mutates" },
            { id: "orig", text: "None [3, 1, 2]" },
          ],
          answerId: "none-sorted",
          why: "sort() returns None and sorts xs in place. ys is None; xs is now sorted.",
          difficulty: 1,
        },
        {
          id: "q-slice",
          type: "question",
          ideaId: "pick-by-operation",
          kind: "choice",
          prompt: "You need the last three items of `events`. Which is clearest?",
          options: [
            { id: "neg", text: "events[-3:]" },
            { id: "len", text: "events[len(events)-3:len(events)]" },
            { id: "pop", text: "[events.pop() for _ in range(3)]" },
          ],
          answerId: "neg",
          why: "Negative indexes count from the end; events[-3:] is the idiom. pop() would destroy the list.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "dicts",
      title: "Dicts: key-value lookup",
      simpler:
        "A dict is a mailroom: you give it a name (the key) and it hands you the letter (the value). You never search the whole building.",
      blocks: [
        {
          id: "dicts-1",
          type: "text",
          body: `A \`dict\` maps keys to values: \`{"name": "Ada", "age": 36}\`. Keys must be hashable (strings, numbers, tuples of immutables). Lookup by key is ~O(1); scanning all items is O(n), which is why the dict-based report was 400x faster.

The everyday API: \`d[key]\` raises KeyError when missing; \`d.get(key, default)\` returns the default instead; \`key in d\` checks presence; \`d[key] = value\` inserts or replaces; \`del d[key]\` removes. \`d.keys()\`, \`d.values()\`, \`d.items()\` give views you can loop over. \`d.update(other)\` merges, \`d.pop(key)\` removes and returns, \`d.setdefault(key, default)\` inserts only if missing.`,
        },
        {
          id: "dicts-code",
          type: "code",
          lang: "python",
          runnable: false,
          caption: "Lookups that do not crash",
          source: `user = {"name": "Ada"}

print(user.get("email", "none"))   # prints: none
print(user.get("name"))            # prints: Ada
print("email" in user)             # prints: False

counts = {}
for word in ["a", "b", "a"]:
    counts[word] = counts.get(word, 0) + 1
print(counts)                      # prints: {'a': 2, 'b': 1}`,
        },
        {
          id: "dicts-merge",
          type: "code",
          lang: "python",
          runnable: false,
          caption: "Merging dicts: later wins",
          source: `base = {"theme": "light", "lang": "en"}
overrides = {"theme": "dark"}

merged = {**base, **overrides}
print(merged)   # prints: {'theme': 'dark', 'lang': 'en'}

# Python 3.9+: merged = base | overrides gives the same result`,
        },
        {
          id: "dicts-case",
          type: "realCase",
          title: "The O(n²) invoice builder",
          situation: "An invoicing job kept a list of (invoice_id, total) pairs and, for each line item, scanned the whole list to find its invoice.",
          problem: "At 10k line items the job took 40 seconds; the same data in a dict took 0.1 seconds.",
          cause: "List lookup is a linear scan. 10,000 items × 10,000 lookups = 100 million comparisons. A dict answers each lookup directly.",
          fix: "Build `by_id = {inv_id: total for inv_id, total in pairs}` once, then `by_id[line.invoice_id]` per line item.",
        },
        {
          id: "q-get",
          type: "question",
          ideaId: "dict-lookup",
          kind: "find-bug",
          prompt: "AI wrote this config reader. What happens for a user with no 'theme' key?",
          code: `def theme_of(prefs):
    return prefs["theme"]

print(theme_of({"lang": "en"}))`,
          options: [
            { id: "crash", text: "KeyError: 'theme'" },
            { id: "none", text: "None" },
            { id: "default", text: "'light'" },
          ],
          answerId: "crash",
          why: "d[key] raises KeyError on a missing key. Use prefs.get(\"theme\", \"light\") to supply a default.",
          difficulty: 1,
        },
        {
          id: "q-merge",
          type: "question",
          ideaId: "dict-lookup",
          kind: "predict",
          prompt: "What does this print?",
          code: `a = {"x": 1, "y": 2}
b = {"y": 9, "z": 3}
print({**a, **b})`,
          options: [
            { id: "merged", text: "{'x': 1, 'y': 9, 'z': 3}" },
            { id: "first", text: "{'x': 1, 'y': 2, 'z': 3}" },
            { id: "err", text: "TypeError: cannot merge dicts" },
          ],
          answerId: "merged",
          why: "Later dicts win on shared keys. b's y=9 overrides a's y=2; z is added.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "sets-tuples",
      title: "Sets for uniqueness, tuples for records",
      simpler:
        "A set is a jar that refuses duplicates. A tuple is a sealed envelope: fixed contents, safe to pass around.",
      blocks: [
        {
          id: "sets-1",
          type: "text",
          body: `A \`set\` holds unique, unordered items: \`{1, 2, 3}\` (note: not \`{1}\` alone, which is a dict, and \`set()\` for the empty set). Duplicates collapse on insertion. Membership \`x in s\` is ~O(1), and the operators do set algebra: \`s & t\` intersection, \`s | t\` union, \`s - t\` difference, \`s ^ t\` symmetric difference. Methods \`add\`, \`remove\`, \`discard\`, \`update\` mutate; \`union()\`, \`intersection()\` etc. return new sets.

The classic use: \`list(dict.fromkeys(items))\` or \`list(set(items))\` removes duplicates — the dict version keeps first-seen order.`,
        },
        {
          id: "sets-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `tags = {"python", "web", "python"}
print(tags)                 # prints: {'python', 'web'} (order may vary)

a = {1, 2, 3}
b = {3, 4}
print(a & b)                # prints: {3}
print(a | b)                # prints: {1, 2, 3, 4}
print(a - b)                # prints: {1, 2}

seen = []
for item in ["b", "a", "b", "c", "a"]:
    if item not in seen:
        seen.append(item)
print(list(dict.fromkeys(["b", "a", "b", "c", "a"])))  # prints: ['b', 'a', 'c']`,
        },
        {
          id: "tuples-1",
          type: "text",
          body: `A \`tuple\` is an immutable sequence: \`(1, "two")\`. Use it for fixed records — "this pair always means x, y" — and anywhere you need hashability (dict keys, set members). A one-element tuple needs the comma: \`(1,)\`, or \`(1)\` is just the int 1.

Tuples unpack naturally, which makes them perfect for returning several values from a function: \`return x, y\` actually returns the tuple \`(x, y)\`.`,
        },
        {
          id: "tuples-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def min_max(xs):
    return min(xs), max(xs)        # returns a tuple

lo, hi = min_max([4, 1, 9])
print(lo, hi)                     # prints: 1 9

point = (10, 20)
print((1,))                       # prints: (1,) — a tuple
print(type((1)))                  # prints: <class 'int'>`,
        },
        {
          id: "q-dedupe",
          type: "question",
          ideaId: "set-algebra",
          kind: "choice",
          prompt: "You must remove duplicates from `ids` but keep first-seen order. Best choice?",
          options: [
            { id: "dictkeys", text: "list(dict.fromkeys(ids))" },
            { id: "set", text: "list(set(ids))", misconceptionId: "set-order" },
            { id: "sort", text: "sorted(set(ids))" },
          ],
          answerId: "dictkeys",
          why: "dict.fromkeys keeps insertion order while deduplicating; sets do not guarantee order (and sorted() imposes a different one).",
          difficulty: 2,
        },
        {
          id: "q-tuple",
          type: "question",
          ideaId: "pick-by-operation",
          kind: "find-bug",
          prompt: "AI wrote this 'record'. What is wrong?",
          code: `def make_point(x, y):
    return (x, y)

p = make_point(1, 2)
p[0] = 5
print(p)`,
          options: [
            { id: "err", text: "TypeError: 'tuple' object does not support item assignment" },
            { id: "ok", text: "(5, 2)" },
            { id: "list", text: "It works because tuples are lists" },
          ],
          answerId: "err",
          why: "Tuples are immutable. If the record must change, use a list or a small class/dataclass instead.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "unpacking",
      title: "Unpacking: split collections into names",
      simpler:
        "Instead of opening the box and taking things out one by one, you tip the whole box onto the table and name each item as it lands.",
      blocks: [
        {
          id: "unpack-1",
          type: "text",
          body: `Any iterable unpacks on the left of \`=\`: \`a, b = pair\`, \`x, y, z = point\`. The count must match exactly, or you get \`ValueError: too many/few values to unpack\` — unless you add \`*rest\`, which soaks up the leftovers into a list.

Dicts unpack their **keys** by default; \`for k, v in d.items()\` is how you get both. \`{**d1, **d2}\` merges dicts, and \`f(**kwargs)\` spreads a dict into keyword arguments.`,
        },
        {
          id: "unpack-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `first, *rest = [1, 2, 3, 4]
print(first, rest)              # prints: 1 [2, 3, 4]

head, *middle, tail = range(5)
print(head, middle, tail)       # prints: 0 [1, 2, 3] 4

for k, v in {"a": 1}.items():
    print(k, v)                 # prints: a 1

# swap without a temp variable
x, y = 1, 2
x, y = y, x
print(x, y)                     # prints: 2 1`,
        },
        {
          id: "unpack-case",
          type: "realCase",
          title: "The CSV row that had an extra column",
          situation: "An importer did `name, email, plan = row` for every row of a CSV export.",
          problem: "One customer's row had a comma inside their company name. The import crashed with 'too many values to unpack' and stopped the whole file.",
          cause: "The row legitimately had four fields. Unpacking without `*rest` demands an exact count.",
          fix: "Use `name, email, plan, *extra = row` and log rows where `extra` is non-empty, or parse with the csv module which handles quoting.",
        },
        {
          id: "q-rest",
          type: "question",
          ideaId: "unpacking",
          kind: "predict",
          prompt: "What does this print?",
          code: `a, *b, c = [1, 2, 3, 4, 5]
print(a, b, c)`,
          options: [
            { id: "ok", text: "1 [2, 3, 4] 5" },
            { id: "err", text: "ValueError" },
            { id: "bc", text: "1 2 [3, 4, 5]" },
          ],
          answerId: "ok",
          why: "Names before * take from the front, names after * take from the end, and * collects everything between.",
          difficulty: 2,
        },
        {
          id: "q-kwargs-unpack",
          type: "question",
          ideaId: "unpacking",
          kind: "choice",
          prompt: "What does `f(**{'x': 1, 'y': 2})` do when `def f(x, y):`?",
          options: [
            { id: "kwargs", text: "Calls f with x=1, y=2" },
            { id: "args", text: "Passes the dict as the first positional argument" },
            { id: "err", text: "TypeError: f() got an unexpected keyword" },
          ],
          answerId: "kwargs",
          why: "** unpacks a dict into keyword arguments. * would unpack a list into positional ones.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "list for ordered data you index or append to",
      "dict for lookups by key, counting, grouping, and merging with {**a, **b}",
      "set for membership tests, uniqueness and set algebra",
      "tuple for fixed records and anything that must be hashable",
      "Unpacking (a, b = ..., *rest) instead of indexing item by item",
    ],
    avoid: [
      "Using a list for key-based lookup in a loop; that is O(n) per lookup",
      "set() when order matters",
      "(x) expecting a tuple; the comma makes it one",
    ],
  },

  explain: {
    prompt: "Explain how you would choose between a list, dict, set and tuple for storing user records, and how unpacking helps.",
    modelAnswer:
      "It depends on the main operation. If you mostly iterate in order or index by position, use a list. If you look users up by id or email constantly, use a dict keyed by that value; scanning a list per lookup is O(n) and becomes O(n²) in loops, which is the classic performance bug. If you only need uniqueness or fast membership tests, use a set. If a record's shape is fixed and you might use it as a key, use a tuple. Unpacking then turns collections into names in one step: `user_id, *tags = row` reads better than indexing, and `{**defaults, **overrides}` merges configs without mutation. Remember sorted() returns a new list while sort() mutates, and that sets do not preserve order.",
  },

  reviewQuestions: [
    {
      id: "r-pick",
      ideaId: "pick-by-operation",
      kind: "choice",
      prompt: "You store 50,000 products and look each up by SKU thousands of times per request. Best structure?",
      options: [
        { id: "dict", text: "A dict mapping SKU to product" },
        { id: "list", text: "A list of products scanned for each lookup", misconceptionId: "list-for-lookup" },
        { id: "set", text: "A set of SKUs", misconceptionId: "set-order" },
      ],
      answerId: "dict",
      why: "Dict lookup is ~O(1); a list scan per lookup is O(n) each time. A set answers membership but not 'give me the product'.",
      difficulty: 1,
    },
    {
      id: "r-sorted",
      ideaId: "list-methods",
      kind: "predict",
      prompt: "What does this print?",
      code: `xs = [2, 1]
ys = sorted(xs)
xs.sort()
print(ys, xs)`,
      options: [
        { id: "same", text: "[1, 2] [1, 2]" },
        { id: "diff", text: "[2, 1] [1, 2]", misconceptionId: "sorted-mutates" },
        { id: "none", text: "None [1, 2]" },
      ],
      answerId: "same",
      why: "sorted() made ys a new sorted list; xs stayed [2, 1] until sort() ran on it. Both end up [1, 2].",
      difficulty: 1,
    },
    {
      id: "r-unpack-count",
      ideaId: "unpacking",
      kind: "predict",
      prompt: "What does this print?",
      code: `a, b = [1, 2, 3]`,
      options: [
        { id: "err", text: "ValueError: too many values to unpack (expected 2)" },
        { id: "ab", text: "a=1, b=2" },
        { id: "rest", text: "a=1, b=[2, 3]" },
      ],
      answerId: "err",
      why: "Without *rest the counts must match exactly.",
      difficulty: 1,
    },
    {
      id: "r-set-ops",
      ideaId: "set-algebra",
      kind: "predict",
      prompt: "What does this print?",
      code: `print({1, 2, 3} - {2})`,
      options: [
        { id: "diff", text: "{1, 3}" },
        { id: "inter", text: "{2}" },
        { id: "err", text: "TypeError" },
      ],
      answerId: "diff",
      why: "- is set difference: items in the left set that are not in the right.",
      difficulty: 1,
    },
  ],

  summary: [
    "Pick the collection by its main operation: position (list), key (dict), uniqueness (set), fixed record (tuple)",
    "List mutators return None; sorted() returns a new list",
    "Dict lookup is ~O(1); use get() with a default instead of d[key] when the key may be missing",
    "Sets deduplicate and do &, |, - algebra but do not keep order",
    "Unpacking (a, b = ..., first, *rest = ...) splits collections in one line",
  ],

  sources: [
    { label: "Python docs: Common sequence operations", url: "https://docs.python.org/3/library/stdtypes.html#common-sequence-operations" },
    { label: "Python docs: Mapping types — dict", url: "https://docs.python.org/3/library/stdtypes.html#mapping-types-dict" },
    { label: "Python docs: Set types", url: "https://docs.python.org/3/library/stdtypes.html#set-types-set-frozenset" },
    { label: "Python tutorial: Data structures", url: "https://docs.python.org/3/tutorial/datastructures.html" },
  ],
};
