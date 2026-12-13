// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-itertools",
  title: "itertools: iterator algebra",
  mystery: "A script needed 'every 10th line of a 40GB log, forever'. The naive version did `lines[::10]` and the kernel killed it. The itertools version used 12 MB. Which two functions made the difference?",
  minutes: 30,
  lang: "python",
  requires: ["py-comprehensions"],

  shortAnswer:
    "itertools provides fast, lazy iterators for combining and consuming sequences: chain flattens iterables, islice takes windows without materializing, count/cycle/repeat make infinite streams, and combinations/permutations/product generate combinatorial spaces — all O(1) memory.",

  ideas: [
    { id: "lazy-tools", text: "itertools functions return iterators — they never build the whole result in memory" },
    { id: "chain-flat", text: "chain(*iterables) yields items from each in order — flatten one level without a nested loop" },
    { id: "islice-window", text: "islice(it, start, stop[, step]) slices an iterator lazily — the only way to 'slice' a stream" },
    { id: "infinite-iterators", text: "count(), cycle(), repeat() are infinite; pair them with islice to take what you need" },
    { id: "combinatorics", text: "combinations, permutations and product generate k-subsets, orderings and cartesian products lazily" },
  ],

  misconceptions: [
    {
      id: "itertools-eager",
      belief: "itertools functions return lists like the comprehensions do",
      correction: "They return iterators — lazy and single-use. list() them only if you need random access; most of the time feed them straight into the next stage.",
    },
    {
      id: "slice-iterator",
      belief: "you can slice any iterable with [::10] like a list",
      correction: "Slicing needs __getitem__ with step support — plain iterators don't have it. islice(it, 0, None, 10) is the iterator equivalent.",
    },
    {
      id: "combinatorics-order",
      belief: "combinations and permutations are interchangeable",
      correction: "combinations ignores order (AB == BA); permutations treats order as distinct. product is the cartesian product across iterables, with replacement by default via repeat.",
    },
  ],

  sections: [
    {
      id: "chain-islice",
      title: "chain and islice: flatten and window",
      simpler:
        "chain pours several streams into one. islice is a cookie-cutter for iterators — take the first N, skip K, or step by S — without ever holding the whole stream.",
      blocks: [
        {
          id: "ci-1",
          type: "text",
          body: `Two workhorses:

- \`itertools.chain(*iterables)\` — yields every item of iterable 1, then 2, ... Flattening nested lists one level deep is \`chain.from_iterable(list_of_lists)\` or just \`chain(*lists)\`.
- \`itertools.islice(iterable, start, stop[, step])\` — lazy slice. \`islice(it, 5)\` = first 5, \`islice(it, 10, 20)\` = items 10-19, \`islice(it, 0, None, 2)\` = every other. It accepts iterators that have no slicing at all.

Both return iterators — single-use, O(1) memory.`,
        },
        {
          id: "ci-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from itertools import chain, islice

lists = [[1, 2], [3], [4, 5]]
print(list(chain(*lists)))          # prints: [1, 2, 3, 4, 5]
print(list(chain.from_iterable(lists)))  # prints: [1, 2, 3, 4, 5]

big = iter(range(1000))
print(list(islice(big, 10, 15)))     # prints: [10, 11, 12, 13, 14]
# big has no [10:15] — iterators can't slice; islice can`,
        },
        {
          id: "ci-every-tenth",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import itertools

def every_tenth(path):
    with open(path) as f:
        for line in islice(f, 0, None, 10):   # lines 0,10,20,... lazily
            yield line.strip()

# on a 40GB log this holds ONE line in memory, not the file`,
        },
        {
          id: "q-islice",
          type: "question",
          ideaId: "islice-window",
          kind: "choice",
          prompt: "You have an iterator over a huge stream and need items 100-199. What do you use?",
          options: [
            { id: "islice", text: "islice(it, 100, 200)" },
            { id: "slice", text: "it[100:200]" },
            { id: "list", text: "list(it)[100:200]" },
          ],
          answerId: "islice",
          why: "Iterators don't support slicing; list(it) would materialize everything. islice consumes lazily up to the window.",
          difficulty: 1,
        },
        {
          id: "q-chain",
          type: "question",
          ideaId: "chain-flat",
          kind: "predict",
          prompt: "What does list(chain('ab', 'cd')) print?",
          options: [
            { id: "chars", text: "['a', 'b', 'c', 'd']" },
            { id: "lists", text: "[['a','b'], ['c','d']]" },
            { id: "err", text: "TypeError" },
          ],
          answerId: "chars",
          why: "chain flattens one level: it iterates each argument in turn. Strings are iterable, so their chars come out.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "infinite",
      title: "Infinite iterators: count, cycle, repeat",
      simpler:
        "count() counts forever, cycle() loops a sequence forever, repeat() repeats one value forever. They're dangerous alone — always pair with islice to take a finite window.",
      blocks: [
        {
          id: "inf-1",
          type: "text",
          body: `Three generators that never end:

- \`count(start=0, step=1)\` — 0, 1, 2, ... (like an infinite range, but lazy)
- \`cycle(iterable)\` — repeats the iterable's items forever: cycle('AB') → A, B, A, B, ...
- \`repeat(value[, n])\` — the same value forever, or n times if given

They produce values forever but store nothing — safe ONLY because they're lazy. \`list(count())\` never returns; the idiom is \`islice(count(), n)\` or \`islice(count(start, step), n)\`.`,
        },
        {
          id: "inf-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from itertools import count, cycle, repeat, islice

print(list(islice(count(10, 5), 4)))    # prints: [10, 15, 20, 25]
print(list(islice(cycle('AB'), 6)))     # prints: ['A', 'B', 'A', 'B', 'A', 'B']
print(list(repeat('x', 3)))             # prints: ['x', 'x', 'x']

# zip with count for line numbers:
for i, line in zip(count(1), open('app.log')):
    if 'ERROR' in line:
        print(i, line.strip())          # line numbers without enumerate state`,
        },
        {
          id: "inf-zend",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from itertools import count

# the classic: index while iterating — better than manual counters
names = ["ada", "bob", "cy"]
for n, name in zip(count(1), names):
    print(n, name)   # prints: 1 ada / 2 bob / 3 cy

# vs enumerate(names, 1) — same result; count() shines when zipped
# with MULTIPLE iterables needing independent counters`,
        },
        {
          id: "q-infinite-safe",
          type: "question",
          ideaId: "infinite-iterators",
          kind: "find-bug",
          prompt: "AI wrote `nums = list(count(1))`. What happens?",
          options: [
            { id: "hang", text: "It never finishes — count() is infinite and list() wants everything" },
            { id: "first", text: "Returns [1]" },
            { id: "err", text: "OverflowError immediately" },
          ],
          answerId: "hang",
          why: "count() produces forever; list() consumes until StopIteration which never comes. Bound it: list(islice(count(1), 10)).",
          difficulty: 1,
        },
      ],
    },
    {
      id: "combinatorics",
      title: "Combinatorial iterators",
      simpler:
        "combinations picks k items ignoring order, permutations picks k items where order matters, product gives every pairing. All lazy — the spaces they describe are astronomically large, but you only pay for what you pull.",
      blocks: [
        {
          id: "comb-1",
          type: "text",
          body: `The combinatorial generators:

- \`combinations(iterable, r)\` — all r-length subsets, order ignored: AB and BA are the same. \`combinations('ABC', 2)\` → AB, AC, BC.
- \`combinations_with_replacement\` — subsets allowing repeats.
- \`permutations(iterable, r)\` — orderings: AB and BA are DIFFERENT.
- \`product(*iterables, repeat=1)\` — cartesian product: every tuple picking one from each.

They return iterators — 10 choose 5 is 252 items, but 50 choose 25 is 1.2 trillion; laziness means you can stream through the space without storing it.`,
        },
        {
          id: "comb-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from itertools import combinations, permutations, product

print(list(combinations('ABC', 2)))     # [('A','B'), ('A','C'), ('B','C')]
print(list(permutations('AB', 2)))      # [('A','B'), ('B','A')]
print(list(product('AB', '12')))         # [('A','1'),('A','2'),('B','1'),('B','2')]`,
        },
        {
          id: "comb-real",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from itertools import combinations

# find pairs of files whose hashes collide — lazy over C(n,2)
def collision_pairs(hashes):
    for a, b in combinations(hashes, 2):
        if a[1] == b[1]:
            yield a[0], b[0]

# never builds the n² pair list — streams candidates one at a time`,
        },
        {
          id: "q-comb-vs-perm",
          type: "question",
          ideaId: "combinatorics",
          kind: "choice",
          prompt: "You need every way to seat 3 of 5 people where order matters. Which?",
          options: [
            { id: "perm", text: "permutations(people, 3)" },
            { id: "comb", text: "combinations(people, 3)" },
            { id: "product", text: "product(people, repeat=3)" },
          ],
          answerId: "perm",
          why: "Order matters → permutations. combinations would treat ABC and ACB as the same seating.",
          difficulty: 1,
        },
        {
          id: "q-product",
          type: "question",
          ideaId: "combinatorics",
          kind: "predict",
          prompt: "list(product('AB', repeat=2)) equals?",
          options: [
            { id: "grid", text: "[('A','A'),('A','B'),('B','A'),('B','B')]" },
            { id: "pairs", text: "[('A','B'),('B','A')]" },
            { id: "err", text: "TypeError" },
          ],
          answerId: "grid",
          why: "product with repeat=2 is the cartesian product of the iterable with itself — all 4 pairs including self-pairs.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "more-tools",
      title: "The rest of the toolbox",
      simpler:
        "groupby needs sorted input to group runs, accumulate is a running-total generator, pairwise gives sliding pairs, zip_longest pads the shorter iterable — small tools, big leverage.",
      blocks: [
        {
          id: "more-1",
          type: "text",
          body: `Worth knowing:

- \`groupby(iterable, key)\` — groups CONSECUTIVE equal keys; input MUST be sorted by the key first or groups scatter
- \`accumulate(iterable[, func])\` — running totals: accumulate([1,2,3]) → 1,3,6 (or custom func like max)
- \`pairwise(iterable)\` — sliding pairs: (a,b), (b,c), (c,d) — great for diffs
- \`zip_longest(*iterables, fillvalue)\` — zip that pads shorter inputs instead of truncating
- \`batched(iterable, n)\` (3.12+) — chunks into groups of n
- \`takewhile\` / \`dropwhile\` — prefix/suffix by predicate
- \`filterfalse\`, \`compress\`, \`starmap\` — filtering and mapping variants`,
        },
        {
          id: "more-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from itertools import groupby, accumulate, pairwise, batched

data = sorted([("a", 1), ("b", 2), ("a", 3)], key=lambda r: r[0])
for k, g in groupby(data, key=lambda r: r[0]):
    print(k, list(g))   # groups consecutive 'a's then 'b's

print(list(accumulate([1, 2, 3, 4])))        # [1, 3, 6, 10]
print(list(pairwise([1, 2, 3])))             # [(1, 2), (2, 3)]
print(list(batched(range(5), 2)))            # [(0,1),(2,3),(4,)] — 3.12+`,
        },
        {
          id: "more-groupby-trap",
          type: "compare",
          wrong: `for k, g in groupby(users, key=lambda u: u["dept"]):
    # users NOT sorted by dept -> same dept appears in MULTIPLE groups`,
          right: `for k, g in groupby(sorted(users, key=lambda u: u["dept"]),
                                    key=lambda u: u["dept"]):
    # sorted first -> one group per dept`,
          why: "groupby only merges CONSECUTIVE equal keys. Sort by the key first or you'll get fragmented groups.",
        },
        {
          id: "q-groupby",
          type: "question",
          ideaId: "lazy-tools",
          kind: "find-bug",
          prompt: "AI grouped sales by region but got the same region in several groups. Why?",
          options: [
            { id: "unsorted", text: "groupby needs input sorted by the key; rows weren't" },
            { id: "bug", text: "groupby is broken" },
            { id: "key", text: "The key function was wrong" },
          ],
          answerId: "unsorted",
          why: "groupby merges only consecutive runs of equal keys — sort by the key first for one group per key.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "chain to flatten one level; islice to window/slice any iterator",
      "count/cycle/repeat + islice for bounded infinite streams",
      "combinations/permutations/product for combinatorial search spaces",
      "groupby after sorting; accumulate for running totals; pairwise for diffs",
      "batched (3.12+) for chunking iterables",
    ],
    avoid: [
      "list(count()) or any unbounded consumption of infinite iterators",
      "Slicing iterators with [::n] — use islice",
      "groupby on unsorted data expecting global groups",
      "Materializing combinatorial spaces — stream and filter instead",
    ],
  },

  explain: {
    prompt: "Explain how itertools stays memory-efficient on huge or infinite inputs, and how islice replaces slicing for iterators.",
    modelAnswer:
      "Every itertools function returns an iterator: it pulls items from its inputs on demand and yields results one at a time, holding only its current position — O(1) memory regardless of input size. Infinite generators like count() are safe precisely because nothing materializes them; you bound them with islice(it, n) or zip. islice(iterable, start, stop, step) is the lazy equivalent of slicing: it consumes input up to the window and yields only that slice, which is the only way to 'slice' an iterator since iterators have no __getitem__. Combinatorial generators (combinations, permutations, product) apply the same laziness to astronomically large spaces — you stream candidates and stop early instead of building the space.",
  },

  reviewQuestions: [
    {
      id: "r-islice",
      ideaId: "islice-window",
      kind: "choice",
      prompt: "To get every 3rd item from an iterator, use:",
      options: [
        { id: "step", text: "islice(it, 0, None, 3)" },
        { id: "slice", text: "it[::3]" },
        { id: "manual", text: "A while loop with next() and a counter" },
      ],
      answerId: "step",
      why: "islice's step argument does striding lazily; iterators can't be sliced.",
      difficulty: 1,
    },
    {
      id: "r-count",
      ideaId: "infinite-iterators",
      kind: "predict",
      prompt: "list(islice(count(5, 2), 3)) =",
      options: [
        { id: "vals", text: "[5, 7, 9]" },
        { id: "err", text: "OverflowError" },
        { id: "hang", text: "Never returns" },
      ],
      answerId: "vals",
      why: "count(5,2) yields 5,7,9,...; islice bounds it to 3 items.",
      difficulty: 1,
    },
    {
      id: "r-comb",
      ideaId: "combinatorics",
      kind: "choice",
      prompt: "combinations('ABC', 2) yields which count?",
      options: [
        { id: "three", text: "3 — AB, AC, BC (order ignored)" },
        { id: "six", text: "6 — all orderings" },
        { id: "nine", text: "9" },
      ],
      answerId: "three",
      why: "combinations ignores order; permutations would give 6 (3P2).",
      difficulty: 1,
    },
    {
      id: "r-groupby",
      ideaId: "lazy-tools",
      kind: "choice",
      prompt: "groupby produced duplicate groups for the same key. The fix:",
      options: [
        { id: "sort", text: "Sort the iterable by the key first" },
        { id: "set", text: "Convert to a set first" },
        { id: "dict", text: "Use dict instead" },
      ],
      answerId: "sort",
      why: "groupby merges only consecutive runs — sorting groups all equal keys together.",
      difficulty: 2,
    },
  ],

  summary: [
    "itertools returns lazy iterators — O(1) memory on any input size",
    "chain flattens one level; islice is the only slicing iterators get",
    "count/cycle/repeat are infinite — always bound with islice",
    "combinations ignore order, permutations respect it, product is cartesian",
    "groupby needs sorted input; accumulate/pairwise/batched cover common needs",
  ],

  sources: [
    { label: "Python docs: itertools — Functions creating iterators", url: "https://docs.python.org/3/library/itertools.html" },
    { label: "Real Python: Itertools in Python: A Complete Guide", url: "https://realpython.com/python-itertools/" },
    { label: "Python docs: itertools.batched (3.12+)", url: "https://docs.python.org/3/library/itertools.html#itertools.batched" },
  ],
};
