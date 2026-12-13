// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-collections-module",
  title: "collections, heapq and bisect: beyond the basics",
  mystery: "A task queue processed jobs in arrival order while 'urgent' jobs waited behind 10,000 routine ones. The fix imported one module and added two lines. Which data structure was hiding in the standard library all along?",
  minutes: 30,
  lang: "python",
  requires: ["py-core-collections"],

  shortAnswer:
    "The collections module adds specialized containers: deque for fast ends, Counter for counting, defaultdict for auto-vivifying keys. heapq turns a list into a min-heap for priority queues, and bisect finds insertion points in sorted lists in O(log n).",

  ideas: [
    { id: "deque-ends", text: "deque supports O(1) append/pop at BOTH ends — lists are O(1) only at the right end" },
    { id: "counter-tally", text: "Counter is a dict subclass for counting; most_common(n) gives the top items" },
    { id: "defaultdict-autoviv", text: "defaultdict(factory) auto-creates missing keys — replaces the get(key, 0) + assignment dance" },
    { id: "heapq-priority", text: "heapq maintains a list as a min-heap: heappush/heappop give the smallest item in O(log n)" },
    { id: "bisect-sorted", text: "bisect.insort/bisect_left keep a sorted list sorted and find positions in O(log n) — but insertion is still O(n)" },
  ],

  misconceptions: [
    {
      id: "deque-is-list",
      belief: "deque is just a fancier list",
      correction: "deque is optimized for both ends: popleft() is O(1) where list.pop(0) is O(n). For queues, stacks and sliding windows it's the right tool; for random access lists win.",
    },
    {
      id: "heap-is-sorted",
      belief: "heapq keeps the list fully sorted",
      correction: "A heap is only partially ordered — the smallest is always at index 0, but the rest is heap-ordered, not sorted. heappop returns items in sorted order without the list ever being sorted.",
    },
    {
      id: "bisect-sorts",
      belief: "bisect.insort sorts an unsorted list",
      correction: "bisect assumes the list is ALREADY sorted — it finds the insertion point via binary search. On unsorted data it inserts at a wrong position silently.",
    },
  ],

  sections: [
    {
      id: "deque",
      title: "deque: fast ends, queues and sliding windows",
      simpler:
        "A list is fast at the right end and slow at the left. A deque (double-ended queue) is fast at both — that's what makes it the right structure for queues, stacks and sliding windows.",
      blocks: [
        {
          id: "deque-1",
          type: "text",
          body: `\`collections.deque\` is a doubly-linked list of blocks. Both ends support O(1) operations:

- \`append\`/\`pop\` — right end (like list)
- \`appendleft\`/\`popleft\` — left end (O(1), unlike \`list.pop(0)\` which is O(n))
- \`maxlen=n\` — bounded deque that auto-discards the oldest item (perfect for sliding windows)
- Indexing works but is O(n) in the middle — deques are not for random access

Use it for: FIFO queues (popleft), LIFO stacks (pop), recent-items lists (maxlen), and BFS frontier queues.`,
        },
        {
          id: "deque-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from collections import deque

# FIFO queue — O(1) both ends
q = deque()
q.append("job1"); q.append("job2")
print(q.popleft())   # prints: job1 — O(1)! list.pop(0) would be O(n)

# sliding window of last 3 scores
window = deque(maxlen=3)
for s in [10, 20, 30, 40]:
    window.append(s)
print(list(window))  # prints: [20, 30, 40] — 10 auto-evicted`,
        },
        {
          id: "deque-case",
          type: "realCase",
          title: "The queue that slowed to a crawl",
          situation: "A worker pool used a plain list as its job queue: jobs.append() to add, jobs.pop(0) to take the oldest.",
          problem: "Throughput collapsed as the backlog grew — every dequeue shifted thousands of items.",
          cause: "list.pop(0) is O(n): it memmoves every remaining element. A 10k-job backlog meant 10k moves per job.",
          fix: "deque.popleft() is O(1) regardless of size. Same API shape, pointer instead of array.",
        },
        {
          id: "q-deque",
          type: "question",
          ideaId: "deque-ends",
          kind: "choice",
          prompt: "Why is deque better than list for a FIFO queue?",
          options: [
            { id: "o1", text: "popleft() is O(1); list.pop(0) is O(n)" },
            { id: "sorted", text: "deque keeps items sorted" },
            { id: "thread", text: "deque is thread-safe" },
          ],
          answerId: "o1",
          why: "Both ends of a deque are O(1); removing from the front of a list shifts every element.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "counter-defaultdict",
      title: "Counter and defaultdict",
      simpler:
        "Counter counts things for you — words, votes, statuses. defaultdict builds missing keys on demand — no more `if key not in d` guards everywhere.",
      blocks: [
        {
          id: "cd-1",
          type: "text",
          body: `**Counter** is a dict subclass tuned for counting:

- \`Counter(iterable)\` tallies items: \`Counter('aab')\` → \`{'a': 2, 'b': 1}\`
- \`c.most_common(n)\` → top n as (item, count) pairs
- \`c[key]\` returns 0 for missing keys (no KeyError)
- Arithmetic: \`c1 + c2\` adds counts, \`c1 - c2\` subtracts (drops non-positive), \`c & c2\` intersects

**defaultdict(factory)** auto-creates missing keys using the factory: \`defaultdict(list)\` gives you \`d[k].append(v)\` with no setup; \`defaultdict(int)\` gives counting without \`get(k, 0)\`.`,
        },
        {
          id: "cd-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from collections import Counter, defaultdict

votes = Counter(["yes", "no", "yes", "yes", "maybe"])
print(votes.most_common(2))   # prints: [('yes', 3), ('no', 1)]
print(votes["abstain"])       # prints: 0 — no KeyError!

# grouping without setdefault boilerplate
groups = defaultdict(list)
for name, dept in [("ada", "eng"), ("bob", "ops"), ("cy", "eng")]:
    groups[dept].append(name)
print(groups["eng"])          # prints: ['ada', 'cy']`,
        },
        {
          id: "cd-counter-arith",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from collections import Counter

a = Counter("aab")
b = Counter("abc")
print(a + b)   # prints: Counter({'a': 3, 'b': 2, 'c': 1})  (adds, drops <=0)
print(a & b)   # prints: Counter({'a': 1, 'b': 1})          (min counts)
print(a - b)   # prints: Counter({'a': 1, 'b': 0...})       (drops non-positive)`,
        },
        {
          id: "q-counter",
          type: "question",
          ideaId: "counter-tally",
          kind: "choice",
          prompt: "You need the 5 most common error types from a log. Best tool?",
          options: [
            { id: "counter", text: "Counter(errors).most_common(5)" },
            { id: "sort", text: "sorted(set(errors))[:5]" },
            { id: "dict", text: "A manual dict tally" },
          ],
          answerId: "counter",
          why: "Counter tallies and most_common(n) returns the top n directly — one line, no manual sort.",
          difficulty: 1,
        },
        {
          id: "q-defaultdict",
          type: "question",
          ideaId: "defaultdict-autoviv",
          kind: "predict",
          prompt: "d = defaultdict(list); d['new'].append(1); print(d['missing'])?",
          options: [
            { id: "emptylist", text: "[] — a fresh list was auto-created" },
            { id: "err", text: "KeyError" },
            { id: "none", text: "None" },
          ],
          answerId: "emptylist",
          why: "defaultdict(list) calls list() for any missing key — d['missing'] returns a new empty list (and stores it).",
          difficulty: 1,
        },
      ],
    },
    {
      id: "heapq",
      title: "heapq: priority queues on a plain list",
      simpler:
        "A heap keeps the smallest item at index 0 at all times, in O(log n) per push/pop. You don't sort the list — you just always know the minimum is first.",
      blocks: [
        {
          id: "heap-1",
          type: "text",
          body: `\`heapq\` turns a regular list into a **min-heap**: index 0 always holds the smallest item, and parents are <= children. Operations:

- \`heapify(list)\` — turn an existing list into a heap in O(n)
- \`heappush(heap, item)\` — push and restore heap order, O(log n)
- \`heappop(heap)\` — remove and return the smallest, O(log n)
- \`heap[0]\` — peek the smallest without removing, O(1)
- \`heappushpop\`, \`heapreplace\` — combined push+pop in one sift

For max-heap behavior, push negated values (\`heappush(h, -x)\`) or wrap items. For (priority, item) pairs the tuple ordering does it naturally — but keep priorities unique or add a tiebreaker, since tuples compare second elements on ties.`,
        },
        {
          id: "heap-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import heapq

h = []
heapq.heappush(h, 5)
heapq.heappush(h, 1)
heapq.heappush(h, 3)
print(h[0])              # prints: 1 — smallest always at front
print(heapq.heappop(h))  # prints: 1
print(heapq.heappop(h))  # prints: 3 — sorted order WITHOUT sorting the list

# (priority, item) pairs — lowest priority number wins
pq = [(2, "write docs"), (1, "fix outage"), (3, "refactor")]
heapq.heapify(pq)
print(heapq.heappop(pq))   # prints: (1, 'fix outage')`,
        },
        {
          id: "heap-tie",
          type: "code",
          lang: "python",
          runnable: false,
          source: `import heapq, itertools

# ties on priority compare the SECOND tuple element —
# if items aren't comparable you get TypeError.
# Fix: add a unique counter as tiebreaker
counter = itertools.count()
pq = []
heapq.heappush(pq, (1, next(counter), {"task": "a"}))
heapq.heappush(pq, (1, next(counter), {"task": "b"}))
print(heapq.heappop(pq)[2])   # dicts never compared — counter breaks ties`,
        },
        {
          id: "q-heap",
          type: "question",
          ideaId: "heapq-priority",
          kind: "choice",
          prompt: "You need 'always process the highest-priority job next' with pushes and pops. Best structure?",
          options: [
            { id: "heap", text: "heapq with (priority, seq, job) tuples" },
            { id: "sort", text: "A list re-sorted on every pop" },
            { id: "queue", text: "A deque" },
          ],
          answerId: "heap",
          why: "heappush/heappop are O(log n) and always yield the min — re-sorting a list per pop is O(n log n) each time.",
          difficulty: 2,
        },
        {
          id: "q-nsmallest",
          type: "question",
          ideaId: "heapq-priority",
          kind: "choice",
          prompt: "You need the 10 smallest of a million items, once. Best approach?",
          options: [
            { id: "nsmallest", text: "heapq.nsmallest(10, items)" },
            { id: "sort", text: "sorted(items)[:10]" },
            { id: "heapall", text: "heapify everything then pop 10" },
          ],
          answerId: "nsmallest",
          why: "nsmallest keeps only a size-10 heap internally — O(n log k), far better than sorting a million items.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "bisect",
      title: "bisect: insertion points in sorted lists",
      simpler:
        "bisect finds WHERE an item would go in a sorted list using binary search — O(log n) to locate, though inserting still costs O(n) to shift. Keep the list sorted with insort and lookups stay fast.",
      blocks: [
        {
          id: "bisect-1",
          type: "text",
          body: `\`bisect\` does binary search on a sorted list:

- \`bisect_left(a, x)\` / \`bisect_right(a, x)\` → index where x would insert (left = before existing equals, right = after)
- \`insort_left(a, x)\` / \`insort_right(a, x)\` → insert at that position, keeping sorted
- \`bisect_left(a, x, lo, hi)\` — restrict the search window

The catch: the list MUST already be sorted — bisect never checks. And insertion is O(n) because list elements shift; bisect makes SEARCH fast, not mutation. For frequent inserts, a sorted list is still the wrong structure (that's what trees/B-trees are for).`,
        },
        {
          id: "bisect-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from bisect import bisect_left, insort

scores = [10, 20, 30, 40]
print(bisect_left(scores, 25))   # prints: 2 — would insert before 30
insort(scores, 25)
print(scores)                    # prints: [10, 20, 25, 30, 40]

# membership test on sorted data:
i = bisect_left(scores, 30)
print(scores[i] == 30)           # prints: True — found`,
        },
        {
          id: "bisect-case",
          type: "realCase",
          title: "The leaderboard that stayed sorted",
          situation: "A game kept a sorted list of top scores and inserted each new score with bisect.insort, then displayed the top 10.",
          problem: "With 500k players the insert slowed to a crawl — each insort shifted hundreds of thousands of floats.",
          cause: "bisect finds the position in O(log n) but list insertion is O(n) — the shift dominates at scale.",
          fix: "For high-volume inserts use a heap (top-k via heappushpop) or a B-tree (sortedcontainers.SortedList). bisect is right for mostly-static sorted data with occasional inserts.",
        },
        {
          id: "q-bisect",
          type: "question",
          ideaId: "bisect-sorted",
          kind: "find-bug",
          prompt: "AI used insort on an UNSORTED list 'for convenience'. What happens?",
          options: [
            { id: "wrongpos", text: "It inserts at a binary-search position that's wrong for unsorted data — silently corrupting order" },
            { id: "sorts", text: "It sorts the list first automatically" },
            { id: "err", text: "ValueError: list not sorted" },
          ],
          answerId: "wrongpos",
          why: "bisect assumes sorted input and never verifies. On unsorted data it returns a plausible-looking but wrong index.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "deque for FIFO queues, LIFO stacks, sliding windows (maxlen)",
      "Counter for tallies and most_common; defaultdict to auto-create keys",
      "heapq for priority queues and top-k problems",
      "bisect.insort for maintaining a sorted list with infrequent inserts",
    ],
    avoid: [
      "list.pop(0) for queues — O(n) per dequeue; use deque",
      "heapq when you need the full sorted order — sort() once is simpler",
      "bisect on unsorted data or with frequent inserts — wrong tool",
      "Counter arithmetic forgetting it drops non-positive counts",
    ],
  },

  explain: {
    prompt: "Compare deque, Counter/defaultdict, heapq and bisect: what problem does each solve that plain list/dict can't?",
    modelAnswer:
      "deque solves end-access: popleft() is O(1) where list.pop(0) is O(n), and maxlen gives sliding windows. Counter solves counting: tallies any iterable and most_common(n) returns leaders directly. defaultdict solves missing keys: the factory auto-creates them, removing get()+assign boilerplate. heapq solves 'always the minimum next': heappush/heappop are O(log n) and maintain heap order without sorting. bisect solves position-finding in sorted lists: binary search O(log n) for where an item belongs — but insertion itself stays O(n), so it's for mostly-static sorted data, not high-churn queues.",
  },

  reviewQuestions: [
    {
      id: "r-deque",
      ideaId: "deque-ends",
      kind: "choice",
      prompt: "Best structure for a sliding window of the last N items?",
      options: [
        { id: "deque", text: "deque(maxlen=N)" },
        { id: "list", text: "A list with pop(0)" },
        { id: "set", text: "A set" },
      ],
      answerId: "deque",
      why: "maxlen auto-evicts oldest on append — O(1) both ends, built for this.",
      difficulty: 1,
    },
    {
      id: "r-counter",
      ideaId: "counter-tally",
      kind: "predict",
      prompt: "Counter('aab')['c'] returns?",
      options: [
        { id: "zero", text: "0" },
        { id: "err", text: "KeyError" },
        { id: "none", text: "None" },
      ],
      answerId: "zero",
      why: "Counter returns 0 for missing keys — it's a dict subclass tuned for counting.",
      difficulty: 1,
    },
    {
      id: "r-heap",
      ideaId: "heapq-priority",
      kind: "choice",
      prompt: "heappop on a heapified list returns?",
      options: [
        { id: "min", text: "The smallest item, in O(log n)" },
        { id: "first", text: "items[0] whatever it is" },
        { id: "max", text: "The largest item" },
      ],
      answerId: "min",
      why: "heapq is a min-heap: heappop always yields the minimum.",
      difficulty: 1,
    },
    {
      id: "r-bisect",
      ideaId: "bisect-sorted",
      kind: "choice",
      prompt: "bisect.insort keeps a list sorted by:",
      options: [
        { id: "binary", text: "Binary-searching the insertion point, then inserting" },
        { id: "resort", text: "Re-sorting after each insert" },
        { id: "append", text: "Appending then sorting lazily" },
      ],
      answerId: "binary",
      why: "bisect finds the position in O(log n); the insert shift is O(n) — search is fast, mutation isn't.",
      difficulty: 2,
    },
  ],

  summary: [
    "deque: O(1) both ends — queues, stacks, maxlen sliding windows",
    "Counter tallies + most_common; defaultdict auto-creates keys via factory",
    "heapq: min-heap on a list — heappush/heappop O(log n), peek at [0]",
    "bisect: O(log n) position in sorted lists; insert still O(n)",
    "Each replaces a manual pattern the stdlib already optimized",
  ],

  sources: [
    { label: "Python docs: collections — Container datatypes", url: "https://docs.python.org/3/library/collections.html" },
    { label: "Python docs: heapq — Heap queue algorithm", url: "https://docs.python.org/3/library/heapq.html" },
    { label: "Python docs: bisect — Array bisection", url: "https://docs.python.org/3/library/bisect.html" },
    { label: "Real Python: Deques and Dictionaries", url: "https://realpython.com/python-deques/" },
  ],
};
