// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-comprehensions",
  title: "Comprehensions and generator expressions",
  mystery: "A reviewer asked why the codebase had zero for-loops building lists — and why one 'optimized' rewrite with map() ran slower. What does a comprehension actually do differently?",
  minutes: 30,
  lang: "python",
  requires: ["py-iterators-generators"],

  shortAnswer:
    "[expr for x in xs] builds a list, {k: v for ...} a dict, {x for ...} a set — all in one expression, faster than the equivalent loop because the iteration runs at C speed. (expr for x in xs) without brackets is a generator expression: lazy, single-use, O(1) memory.",

  ideas: [
    { id: "three-forms", text: "list/dict/set comprehensions build collections in one expression; the bracket type decides the result" },
    { id: "for-if", text: "Trailing `for ... if ...` clauses filter and transform — read left to right as nested loops" },
    { id: "genexp-lazy", text: "(expr for x in xs) is a generator expression — lazy, single-use, constant memory" },
    { id: "c-speed", text: "Comprehensions run their loop at interpreter C level — typically faster than an explicit Python for-loop" },
    { id: "readability-limit", text: "One transformation + one or two clauses is readable; nested multi-clause comprehensions should be loops" },
  ],

  misconceptions: [
    {
      id: "comprehension-is-map",
      belief: "Comprehensions are just syntactic sugar for map() and are slower",
      correction: "Comprehensions are faster than map+lambda for typical cases (no function call overhead per item) and more readable. map() still wins when the transform is already a named function.",
    },
    {
      id: "genexp-is-list",
      belief: "(x for x in xs) returns a list like [x for x in xs]",
      correction: "Without brackets it's a generator expression — lazy, single-use, no len(). Wrap in list() to materialize.",
    },
    {
      id: "comprehension-always-better",
      belief: "Any loop that builds a collection should be a comprehension",
      correction: "Deeply nested or multi-step comprehensions hurt readability. A plain loop with a descriptive name often beats a clever one-liner.",
    },
  ],

  sections: [
    {
      id: "forms",
      title: "The three bracket forms",
      simpler:
        "The brackets tell Python what to build: [] makes a list, {} makes a set (or dict with k: v), and () makes a lazy generator. Inside, you write the value first, then the loop.",
      blocks: [
        {
          id: "forms-1",
          type: "text",
          body: `The syntax is always \`<expression> for <var> in <iterable>\`, wrapped in brackets that choose the output:

- \`[x * 2 for x in xs]\` → **list**
- \`{x * 2 for x in xs}\` → **set** (dedupes!)
- \`{k: v for k, v in pairs}\` → **dict** (the \`k: v\` form)
- \`(x * 2 for x in xs)\` → **generator expression** (lazy)

Add \`if cond\` after the for to filter, and chain multiple for/if clauses left-to-right — they behave like nested loops, not simultaneous conditions.`,
        },
        {
          id: "forms-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `nums = [1, 2, 3, 4]

squares = [n * n for n in nums]           # [1, 4, 9, 16]
evens   = [n for n in nums if n % 2 == 0] # [2, 4]
unique  = {len(w) for w in ["a", "bb", "cc"]}  # {1, 2} — a set
lookup  = {w: len(w) for w in ["a", "bb"]}     # {'a': 1, 'bb': 2} — a dict`,
        },
        {
          id: "forms-chained",
          type: "code",
          lang: "python",
          runnable: false,
          source: `pairs = [(1, 'a'), (2, 'b'), (3, 'c')]

# multiple for clauses = nested loops
flat = [x for pair in pairs for x in pair]
print(flat)   # prints: [1, 'a', 2, 'b', 3, 'c']

# if clauses filter at their own level
matrix = [[1, 0], [0, 1]]
ones = [x for row in matrix for x in row if x == 1]
print(ones)   # prints: [1, 1]`,
        },
        {
          id: "q-dict-comp",
          type: "question",
          ideaId: "three-forms",
          kind: "predict",
          prompt: "What does `{x: x*x for x in [1,2,2]}` produce?",
          options: [
            { id: "dict", text: "{1: 1, 2: 4}" },
            { id: "set", text: "{1, 4}" },
            { id: "list", text: "[1, 4, 4]" },
          ],
          answerId: "dict",
          why: "The k: v form builds a dict; duplicate keys collapse — the second 2 overwrites the first, giving {1:1, 2:4}.",
          difficulty: 1,
        },
        {
          id: "q-set-dedupe",
          type: "question",
          ideaId: "three-forms",
          kind: "choice",
          prompt: "You need unique word lengths from a list of words. Cleanest comprehension?",
          options: [
            { id: "set", text: "{len(w) for w in words}" },
            { id: "list", text: "[len(w) for w in words]" },
            { id: "dict", text: "{w: len(w) for w in words}" },
          ],
          answerId: "set",
          why: "The {} form without colons builds a set — duplicates removed automatically.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "filters",
      title: "if clauses and nested loops",
      simpler:
        "Each `for` starts a new inner loop and each `if` filters at its own level — read the comprehension left to right exactly like you'd read nested loops.",
      blocks: [
        {
          id: "filters-1",
          type: "text",
          body: `Clauses after the expression evaluate left to right, like nested loops:

\`\`\`python
[x for a in A for b in B if cond(a, b)]
\`\`\`

means: for each a in A → for each b in B → keep x if cond. An \`if\` binds to the \`for\` immediately before it... actually it filters the INNERMOST loop's items at that point — put it where you mean it.

Common shape — flatten and filter a matrix:

\`\`\`python
[v for row in matrix for v in row if v > 0]
\`\`\`

And 'dict from list of pairs, skipping bad ones': \`{k: v for k, v in pairs if valid(k)}\`.`,
        },
        {
          id: "filters-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `users = [
    {"name": "ada", "age": 36, "admin": True},
    {"name": "bob", "age": 17, "admin": False},
    {"name": "cy",  "age": 41, "admin": True},
]

names = [u["name"] for u in users if u["age"] >= 18]
print(names)   # prints: ['ada', 'cy']

admins = {u["name"]: u["age"] for u in users if u["admin"]}
print(admins)  # prints: {'ada': 36, 'cy': 41}`,
        },
        {
          id: "filters-trap",
          type: "compare",
          wrong: `# WRONG: filters rows, not cells
cells = [row for row in matrix if 0 in row]
# keeps whole ROWS containing a 0, not the nonzero cells`,
          right: `# RIGHT: filter at the innermost level
cells = [x for row in matrix for x in row if x != 0]`,
          why: "An if after a for filters that loop's items. To filter cells you need the second for first, then the if.",
        },
        {
          id: "q-if-scope",
          type: "question",
          ideaId: "for-if",
          kind: "predict",
          prompt: "What does `[x for x in range(5) for y in [x] if y > 2]` produce?",
          options: [
            { id: "vals", text: "[3, 4]" },
            { id: "pairs", text: "[(3,3), (4,4)]" },
            { id: "all", text: "[0,1,2,3,4]" },
          ],
          answerId: "vals",
          why: "For each x, the inner loop binds y to the single-item list [x], so y == x. The if keeps x where x > 2, giving [3, 4] — the expression emitted is x, not y.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "genexp",
      title: "Generator expressions: lazy comprehensions",
      simpler:
        "Drop the brackets entirely — (x for x in xs) — and you get a generator: same syntax, but values are produced one at a time, only when pulled.",
      blocks: [
        {
          id: "genexp-1",
          type: "text",
          body: `A **generator expression** is a comprehension without the collecting brackets: \`(f(x) for x in xs)\`. It builds a generator — lazy, single-use, O(1) memory.

When to prefer it over a list comprehension:

- The consumer only needs to iterate once (sum, any, join, for-loop)
- The input is huge or infinite — never materialize
- You're chaining into another lazy stage

When you need the list anyway (len(), indexing, multiple passes), the list comprehension is honest about the cost. Note: a genexp as the SOLE argument can drop its own parens — \`sum(x*x for x in xs)\` not \`sum((x*x for x in xs))\`.`,
        },
        {
          id: "genexp-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `nums = range(10**9)   # a billion — never materialize

squares_sum = sum(x * x for x in nums)   # genexp: O(1) memory
print(type(x * x for x in nums))          # prints: <class 'generator'>

# vs the eager version:
# squares = [x*x for x in nums]           # would try to build 1e9 items -> MemoryError`,
        },
        {
          id: "genexp-join",
          type: "code",
          lang: "python",
          runnable: false,
          source: `words = ["a", "bb", "ccc"]

print(",".join(w.upper() for w in words))   # prints: A,BB,CCC
# join accepts any iterable — the genexp streams words in

has_long = any(len(w) > 5 for w in words)
print(has_long)                            # prints: False`,
        },
        {
          id: "q-genexp-memory",
          type: "question",
          ideaId: "genexp-lazy",
          kind: "choice",
          prompt: "sum(x*x for x in range(10**9)) works without MemoryError because:",
          options: [
            { id: "lazy", text: "The genexp produces squares one at a time; only the running sum is stored" },
            { id: "int", text: "Python ints are lazy" },
            { id: "range", text: "range() compresses the data" },
          ],
          answerId: "lazy",
          why: "Generator expressions are lazy — each x*x exists only momentarily. sum() consumes the stream; nothing materializes a billion items.",
          difficulty: 2,
        },
        {
          id: "q-genexp-type",
          type: "question",
          ideaId: "genexp-lazy",
          kind: "predict",
          prompt: "What is type((x for x in [1,2]))?",
          options: [
            { id: "gen", text: "<class 'generator'>" },
            { id: "listcomp", text: "list" },
            { id: "tuple", text: "tuple" },
          ],
          answerId: "gen",
          why: "Parenthesized comprehension = generator expression → a generator object, not a collection.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "speed",
      title: "Why comprehensions are faster — and when loops win",
      simpler:
        "A comprehension's loop runs inside the interpreter's optimized bytecode loop; an explicit Python for-loop pays per-iteration overhead for loop variable handling. The gap is real but small — readability decides most ties.",
      blocks: [
        {
          id: "speed-1",
          type: "text",
          body: `Comprehensions typically beat the equivalent \`for\` + \`append\` loop by ~10-30% because:

- The iteration runs in a tight bytecode path (\`FOR_ITER\` + \`LIST_APPEND\`) without per-iteration Python-level bookkeeping
- \`list.append\` is looked up once, not per item
- No temporary loop variable leaks into scope (comprehension vars stay inside in Py3)

But the honest comparison: for complex bodies, named intermediate variables, error handling or side effects, an explicit loop is clearer and the speed difference is noise. Premature comprehension-ification is a readability bug.`,
        },
        {
          id: "speed-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `# explicit loop
out = []
for x in range(1000):
    if x % 2 == 0:
        out.append(x * x)

# comprehension — same result, less code, slightly faster
out2 = [x * x for x in range(1000) if x % 2 == 0]

print(out == out2)   # prints: True`,
        },
        {
          id: "speed-case",
          type: "realCase",
          title: "The 'optimization' that wasn't",
          situation: "A data pipeline built lists with comprehensions everywhere. A reviewer 'optimized' hot paths by rewriting them as for-loops 'for speed'.",
          problem: "Benchmarks showed the loops were SLOWER; the change added lines and bugs for negative gain.",
          cause: "The belief that explicit loops are faster is backwards — comprehensions are the optimized form. The loops also re-introduced append-per-iteration overhead.",
          fix: "Keep comprehensions for simple transforms; profile before 'optimizing' — cProfile shows where time actually goes.",
        },
        {
          id: "q-leak",
          type: "question",
          ideaId: "c-speed",
          kind: "predict",
          prompt: "After `[x for x in [1,2]]`, what is x in the enclosing scope?",
          options: [
            { id: "leak", text: "2 — the loop variable leaks" },
            { id: "nameerr", text: "NameError — comprehension vars don't leak in Py3" },
            { id: "one", text: "1" },
          ],
          answerId: "nameerr",
          why: "Python 3 comprehensions have their own scope — x doesn't leak (unlike Python 2, where it did).",
          difficulty: 2,
        },
        {
          id: "q-loop-win",
          type: "question",
          ideaId: "readability-limit",
          kind: "choice",
          prompt: "When is an explicit for-loop BETTER than a comprehension?",
          options: [
            { id: "complex", text: "When the body has multiple steps, error handling or side effects" },
            { id: "never", text: "Never — comprehensions are always better" },
            { id: "speed", text: "When speed is critical" },
          ],
          answerId: "complex",
          why: "Comprehensions excel at simple transform+filter. Complex logic belongs in a readable loop; the speed edge doesn't justify cryptic code.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "[expr for x in xs] for simple list building — faster and clearer than append loops",
      "{k: v for ...} for dict building, {x for ...} for dedup via set",
      "(expr for x in xs) genexps feeding sum/any/join or huge inputs",
      "if clauses for filtering; chained fors for flattening",
    ],
    avoid: [
      "Materializing genexps with list() when a list comprehension was the intent",
      "Deeply nested comprehensions — extract to a loop or helper",
      "Comprehensions with side effects (appending elsewhere, printing) — use a loop",
      "Assuming comprehensions are always faster — profile real code",
    ],
  },

  explain: {
    prompt: "Explain the difference between [x for x in xs], {x for x in xs}, {k:v for ...} and (x for x in xs), and when to choose the lazy form.",
    modelAnswer:
      "The brackets decide the container: [] builds a list eagerly, {} without a colon builds a set (deduplicating), {} with k: v builds a dict, and () builds a generator expression — a lazy single-use iterator. Comprehensions run their loop at C speed, beating equivalent for+append loops slightly, and their variables don't leak into the enclosing scope. Choose the genexp when the consumer iterates once (sum, any, join, for) or the input is too big to materialize; choose the list comp when you need len(), indexing or multiple passes.",
  },

  reviewQuestions: [
    {
      id: "r-form",
      ideaId: "three-forms",
      kind: "choice",
      prompt: "Which produces a dict?",
      options: [
        { id: "kv", text: "{k: v for k, v in pairs}" },
        { id: "set", text: "{k for k, v in pairs}" },
        { id: "list", text: "[k: v for k, v in pairs]" },
      ],
      answerId: "kv",
      why: "The k: v form inside {} builds a dict; {} alone builds a set.",
      difficulty: 1,
    },
    {
      id: "r-genexp-type",
      ideaId: "genexp-lazy",
      kind: "predict",
      prompt: "type((n for n in [1])) is:",
      options: [
        { id: "gen", text: "generator" },
        { id: "list", text: "list" },
        { id: "tuple", text: "tuple" },
      ],
      answerId: "gen",
      why: "Parenthesized comprehension = generator expression.",
      difficulty: 1,
    },
    {
      id: "r-if-scope",
      ideaId: "for-if",
      kind: "predict",
      prompt: "What does `[x for x in [1,2,3] if x > 1]` produce?",
      options: [
        { id: "vals", text: "[2, 3]" },
        { id: "all", text: "[1, 2, 3]" },
        { id: "err", text: "SyntaxError" },
      ],
      answerId: "vals",
      why: "if filters items after the for.",
      difficulty: 1,
    },
    {
      id: "r-scope-leak",
      ideaId: "c-speed",
      kind: "predict",
      prompt: "[x for x in [5]]; then print(x) — result?",
      options: [
        { id: "nameerr", text: "NameError — comprehension vars don't leak" },
        { id: "five", text: "5" },
        { id: "list", text: "[5]" },
      ],
      answerId: "nameerr",
      why: "Py3 comprehensions have their own scope.",
      difficulty: 2,
    },
  ],

  summary: [
    "[] → list, {} → set, {k:v} → dict, () → lazy generator expression",
    "if filters, chained fors nest — read left to right",
    "Genexps are O(1)-memory single-use; materialize only when needed",
    "Comprehensions beat for+append slightly and keep vars scoped",
    "Keep comprehensions simple; complex logic belongs in a loop",
  ],

  sources: [
    { label: "Python docs: 5. Data structures — list comprehensions", url: "https://docs.python.org/3/tutorial/datastructures.html#list-comprehensions" },
    { label: "Python docs: 6.9. Generator expressions", url: "https://docs.python.org/3/tutorial/classes.html#generator-expressions" },
    { label: "Real Python: Python List Comprehensions: Use Cases and Best Practices", url: "https://realpython.com/list-comprehension-python/" },
    { label: "PEP 289 — Generator Expressions", url: "https://peps.python.org/pep-0289/" },
  ],
};
