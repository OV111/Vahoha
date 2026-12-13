// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-iterators-generators",
  title: "Iterators and generators: the iteration protocol",
  mystery: "A pipeline processed a 10-million-line log file using 40 MB of RAM. The 'impossible' part: it never loaded the file. What was actually flowing through memory?",
  minutes: 35,
  lang: "python",
  requires: ["py-core-collections"],

  shortAnswer:
    "for x in thing works because thing supports iteration: iter(thing) returns an iterator, and next() pulls one item at a time until StopIteration. A generator is a function with yield — calling it returns an iterator that produces values lazily, one per next(), remembering its position between calls.",

  ideas: [
    { id: "iter-next", text: "iter(x) gets an iterator; next(it) returns the next item or raises StopIteration; for loops are sugar for this pair" },
    { id: "lazy-evaluation", text: "Iterators produce values on demand — memory stays flat no matter how big the source" },
    { id: "yield-freezes", text: "yield suspends the function, returns the value, and resumes exactly where it stopped on the next next()" },
    { id: "generator-is-iterator", text: "Calling a generator function returns a generator — itself an iterator you can only traverse once" },
    { id: "send-close", text: "gen.send(v) injects a value at the yield point; gen.close() raises GeneratorExit inside it" },
  ],

  misconceptions: [
    {
      id: "generator-runs-on-def",
      belief: "A generator function's body runs when you call it",
      correction: "Calling a generator function returns a generator object instantly — the body doesn't run until the first next(). The call itself is lazy.",
    },
    {
      id: "generator-reusable",
      belief: "You can loop over a generator twice like a list",
      correction: "A generator is an iterator: once exhausted it stays exhausted. To reuse, call the function again for a fresh generator, or materialize with list().",
    },
    {
      id: "yield-is-return",
      belief: "yield returns a value and ends the function like return does",
      correction: "yield pauses and produces a value; the function resumes on the next next(). return (or falling off the end) raises StopIteration and ends iteration.",
    },
  ],

  sections: [
    {
      id: "protocol",
      title: "The iteration protocol",
      simpler:
        "A for loop is two calls repeated: 'give me an iterator' then 'next item, please' until the iterator says 'that's all'. Anything that supports those two calls can be looped over.",
      blocks: [
        {
          id: "proto-1",
          type: "text",
          body: `The protocol has exactly two operations:

- \`iter(x)\` → returns an **iterator**: an object with \`__iter__\` (returning itself) and \`__next__\`
- \`next(it)\` → returns the next item, or raises \`StopIteration\` when done

\`for x in xs\` is sugar for \`it = iter(xs); while True: try: x = next(it) except StopIteration: break\`. Lists, tuples, dicts, strings, files, ranges and generators all implement it — which is why \`for\` works on all of them uniformly.

An **iterable** can produce a fresh iterator each time (lists can); an **iterator** produces items until exhaustion and can't rewind.`,
        },
        {
          id: "proto-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `xs = [10, 20, 30]
it = iter(xs)
print(next(it))   # prints: 10
print(next(it))   # prints: 20

# manual loop == for loop
for x in xs:
    print(x * 2)   # prints: 20 40 60 — but xs was already consumed? NO:
# lists are re-iterable: iter(xs) makes a NEW iterator each for loop`,
        },
        {
          id: "proto-manual",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def countdown(n):
    while n > 0:
        yield n
        n -= 1

gen = countdown(3)
print(type(gen))          # prints: <class 'generator'>
print(next(gen))          # prints: 3
print(next(gen))          # prints: 2
print(list(gen))          # prints: [1] — resumes where it stopped!`,
        },
        {
          id: "q-iter",
          type: "question",
          ideaId: "iter-next",
          kind: "choice",
          prompt: "What does `for x in xs` desugar to, roughly?",
          options: [
            { id: "iter-next", text: "it = iter(xs); repeatedly x = next(it) until StopIteration" },
            { id: "index", text: "for i in range(len(xs)): x = xs[i]" },
            { id: "copy", text: "Copy xs then iterate the copy" },
          ],
          answerId: "iter-next",
          why: "for uses the iteration protocol — iter() once, next() per item, StopIteration ends it. No indexing or copying involved.",
          difficulty: 1,
        },
        {
          id: "q-iterator-once",
          type: "question",
          ideaId: "lazy-evaluation",
          kind: "predict",
          prompt: "it = iter([1,2,3]); list(it); list(it). What does the second list(it) return?",
          options: [
            { id: "empty", text: "[]" },
            { id: "again", text: "[1, 2, 3]" },
          ],
          answerId: "empty",
          why: "iter() on a list returns a NEW iterator each call, but the iterator itself is single-use — once consumed it stays exhausted.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "yield",
      title: "yield: pause and resume",
      simpler:
        "yield is return that doesn't leave. The function hands back a value, freezes its entire local state, and picks up exactly there when asked for the next one.",
      blocks: [
        {
          id: "yield-1",
          type: "text",
          body: `A function containing \`yield\` is a **generator function**. Calling it does NOT run the body — it returns a generator object. Each \`next()\` runs the body until the next \`yield\`, returns that value, and freezes all locals (loop counters, accumulators, open files' positions).

When the function returns or runs off the end, the generator raises \`StopIteration\` internally — \`for\` loops and \`list()\` treat that as 'done'.

Generators compose beautifully: you can \`yield from\` another generator to delegate, and \`yield\` inside a loop produces a stream.`,
        },
        {
          id: "yield-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def fib():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b

g = fib()
print([next(g) for _ in range(7)])   # prints: [0, 1, 1, 2, 3, 5, 8]
# infinite, yet uses O(1) memory — values made on demand`,
        },
        {
          id: "yield-from",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def inner():
    yield 1
    yield 2

def outer():
    yield 0
    yield from inner()   # delegates: yields 1, then 2
    yield 3

print(list(outer()))   # prints: [0, 1, 2, 3]`,
        },
        {
          id: "yield-send",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def echo():
    while True:
        received = yield          # yields None, receives sent value
        print("got:", received)

e = echo()
next(e)          # prime it (runs to first yield)
e.send("hello")  # prints: got: hello
# send() is how coroutines and advanced generators exchange values —
# asyncio is built on this mechanism`,
        },
        {
          id: "q-yield-lazy",
          type: "question",
          ideaId: "yield-freezes",
          kind: "predict",
          prompt: "def g(): x=1; yield x; x=99; yield x. list(g()) returns?",
          options: [
            { id: "both", text: "[1, 99]" },
            { id: "same", text: "[1, 1]" },
            { id: "err", text: "SyntaxError" },
          ],
          answerId: "both",
          why: "Each yield produces the CURRENT value of x. Between yields the function resumes and x=99 runs before the second yield.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "use-cases",
      title: "Where generators earn their keep",
      simpler:
        "Anywhere the data is bigger than memory, arrives over time, or is infinite: logs, streams, pipelines, paginated APIs. The generator is the conveyor belt; consumers pull items as needed.",
      blocks: [
        {
          id: "use-1",
          type: "text",
          body: `Generators are the right tool when:

- **Data exceeds memory**: process a 10GB log line-by-line with \`for line in open(path)\` — files ARE iterators
- **Infinite sequences**: \`count()\`, \`cycle()\`, custom generators — take what you need, never materialize
- **Pipelines**: chain stages — each stage is a generator transforming the previous one's stream
- **Lazy attributes**: compute expensive values only when pulled

The pipeline pattern is the killer app: \`lines → parse → filter → aggregate\` where each stage is a generator and memory stays flat regardless of input size.`,
        },
        {
          id: "use-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def read_log(path):
    with open(path) as f:
        for line in f:          # file object is an iterator
            yield line.strip()

def errors(lines):
    for line in lines:
        if "ERROR" in line:
            yield line

def summarize(errs):
    count = 0
    for _ in errs:
        count += 1
    yield count

# whole pipeline stays lazy — O(1) memory on a 10GB file
total = next(summarize(errors(read_log("app.log"))))
print(total)   # prints: <error count>`,
        },
        {
          id: "use-case",
          type: "realCase",
          title: "The ETL that ate the server",
          situation: "A nightly job read a 12GB CSV with csv.reader into a list, then filtered and aggregated.",
          problem: "The job needed 30GB RAM and got OOM-killed on the 16GB box — every night.",
          cause: "Materializing the whole file as a list of lists multiplied memory ~2.5x. Nothing about the task needed random access.",
          fix: "Pipe it: csv.reader(f) → generator filter → generator aggregate. Memory dropped to ~50MB — same output, streamed.",
        },
        {
          id: "q-pipeline",
          type: "question",
          ideaId: "lazy-evaluation",
          kind: "choice",
          prompt: "Why does chaining generators keep memory flat on huge inputs?",
          options: [
            { id: "pull", text: "Each stage pulls items on demand; nothing materializes the full sequence" },
            { id: "gc", text: "Generators trigger faster garbage collection" },
            { id: "swap", text: "Python swaps them to disk automatically" },
          ],
          answerId: "pull",
          why: "Lazy evaluation means each generator holds only its current position — items flow through one at a time.",
          difficulty: 2,
        },
        {
          id: "q-file-iter",
          type: "question",
          ideaId: "iter-next",
          kind: "choice",
          prompt: "Why is `for line in open(path)` memory-efficient on huge files?",
          options: [
            { id: "lazy", text: "File objects are iterators — lines are read on demand, not all at once" },
            { id: "buffer", text: "Python buffers the whole file invisibly" },
            { id: "mmap", text: "for loops use mmap automatically" },
          ],
          answerId: "lazy",
          why: "TextIOWrapper implements the iterator protocol — each next() reads one line. read() would slurp everything; iteration doesn't.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "iter-tools",
      title: "Iterating safely: exhaustion and cleanup",
      simpler:
        "Iterators are stateful — once spent, they're spent. Two safety habits: materialize with list() when you need to reuse, and use context managers (with) so files and generators clean up.",
      blocks: [
        {
          id: "safe-1",
          type: "text",
          body: `Iterator pitfalls and their fixes:

- **Exhaustion**: after \`for x in gen\`, \`gen\` is spent. Need it twice? \`items = list(gen)\` first, or call the generator function again.
- **Partial consumption**: \`next(gen)\` a few times then abandon — the generator's finally blocks (and the file it holds open) don't run until GC. Prefer \`with\` or explicit \`gen.close()\`.
- **Re-iteration**: \`for\` over a list makes a fresh iterator each loop; over a generator it continues from where it stopped (usually empty).
- **len() doesn't work**: iterators have no length — \`sum(1 for _ in gen)\` counts by consuming it.`,
        },
        {
          id: "safe-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def tokens(text):
    for word in text.split():
        yield word.upper()

g = tokens("a b c")
print(next(g))          # prints: A
for t in g:             # resumes at 'B' — NOT from the start
    print(t)            # prints: B C`,
        },
        {
          id: "safe-close",
          type: "code",
          lang: "python",
          runnable: false,
          source: `def stream():
    try:
        yield 1
        yield 2
    finally:
        print("cleanup ran")

g = stream()
next(g)
g.close()        # prints: cleanup ran — GeneratorExit triggers finally
# without close(), cleanup waits for garbage collection`,
        },
        {
          id: "q-exhaust",
          type: "question",
          ideaId: "generator-is-iterator",
          kind: "predict",
          prompt: "g = (x*x for x in range(3)). print(list(g), list(g))?",
          options: [
            { id: "then-empty", text: "[0, 1, 4] then []" },
            { id: "twice", text: "[0, 1, 4] then [0, 1, 4]" },
          ],
          answerId: "then-empty",
          why: "Generator expressions are single-use iterators — second traversal sees an exhausted generator.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "for line in file for line-by-line processing of any size file",
      "yield for streaming pipelines, infinite sequences, lazy computation",
      "yield from to delegate to sub-generators",
      "list(gen) to materialize when you need len(), indexing or reuse",
      "with open(...) so file iterators clean up deterministically",
    ],
    avoid: [
      "Iterating a generator twice expecting fresh data",
      "Building giant lists when a generator pipeline suffices",
      "Abandoning generators holding resources without close()",
      "len() on iterators — it doesn't exist",
    ],
  },

  explain: {
    prompt: "Explain why a generator lets a program process data larger than memory, and what happens to its state between yields.",
    modelAnswer:
      "A generator is an iterator that produces values lazily: calling the function returns a generator object without running the body; each next() executes until the next yield, returns that value, and suspends — freezing all local variables, the instruction pointer and any open resources. Because only one value exists at a time, memory stays flat regardless of input size, which is why `for line in open(bigfile)` streams a 10GB log in 40MB. Between yields the generator is a paused computation: it resumes exactly where it stopped, which is also why it can't be rewound — once exhausted, only calling the function again makes a fresh one.",
  },

  reviewQuestions: [
    {
      id: "r-protocol",
      ideaId: "iter-next",
      kind: "choice",
      prompt: "What two methods make an object an iterator?",
      options: [
        { id: "iter-next", text: "__iter__ and __next__" },
        { id: "getitem", text: "__getitem__ and __len__" },
        { id: "enter", text: "__enter__ and __exit__" },
      ],
      answerId: "iter-next",
      why: "The iterator protocol is __iter__ (return self) + __next__ (produce or StopIteration).",
      difficulty: 1,
    },
    {
      id: "r-yield-state",
      ideaId: "yield-freezes",
      kind: "predict",
      prompt: "def g(): a=1; yield a; a=2; yield a. What are the two yielded values?",
      options: [
        { id: "12", text: "1 then 2" },
        { id: "22", text: "2 then 2" },
        { id: "11", text: "1 then 1" },
      ],
      answerId: "12",
      why: "yield produces the current value and suspends; a=2 runs on resume before the second yield.",
      difficulty: 1,
    },
    {
      id: "r-reuse",
      ideaId: "generator-is-iterator",
      kind: "choice",
      prompt: "You need to iterate a generator's output twice. Best approach?",
      options: [
        { id: "list", text: "items = list(gen) once, then iterate items" },
        { id: "again", text: "Just loop over gen again" },
        { id: "reset", text: "Call iter(gen) again" },
      ],
      answerId: "list",
      why: "Generators are single-use; materialize with list() if you need multiple passes (and the data fits in memory).",
      difficulty: 1,
    },
    {
      id: "r-send",
      ideaId: "send-close",
      kind: "choice",
      prompt: "What does gen.send(value) do?",
      options: [
        { id: "inject", text: "Resumes the generator, delivering value as the result of the suspended yield expression" },
        { id: "email", text: "Sends an email" },
        { id: "close", text: "Closes the generator" },
      ],
      answerId: "inject",
      why: "send() is the two-way channel: yield produces out, send() delivers in — the mechanism coroutines use.",
      difficulty: 2,
    },
  ],

  summary: [
    "Iteration protocol: iter() → iterator, next() → item or StopIteration; for is sugar",
    "Iterators are lazy and single-use; lists are re-iterable",
    "yield suspends a function, returns a value, resumes on next() with state intact",
    "Generators enable O(1)-memory pipelines over huge or infinite data",
    "Materialize with list() for reuse; close() runs finally blocks deterministically",
  ],

  sources: [
    { label: "Python docs: 4.8. Iterators", url: "https://docs.python.org/3/tutorial/classes.html#iterators" },
    { label: "Python docs: 6.10. Generators", url: "https://docs.python.org/3/tutorial/classes.html#generators" },
    { label: "PEP 342 — Coroutines via enhanced generators", url: "https://peps.python.org/pep-0342/" },
    { label: "Real Python: Python Generators Explained", url: "https://realpython.com/introduction-to-python-generators/" },
  ],
};
