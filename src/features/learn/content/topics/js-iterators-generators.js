// Same shape as react-code-splitting.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "js-iterators-generators",
  title: "Iterators and generators",
  mystery: "The function was never called, yet its body ran — one line at a time, only when asked. And the loop over it never ended. How can a loop over an endless thing finish?",
  minutes: 40,
  lang: "js",
  requires: ["js-array-methods", "js-closures"],

  shortAnswer:
    "An iterable is any object with Symbol.iterator that returns an iterator whose next() gives { value, done }. Iteration is pull-based: values are produced one at a time, only when asked. A generator function* writes a custom iterator with yield, pausing and resuming with its local state intact. ES2025 iterator helpers (map, filter, take, toArray…) chain lazily on any iterator.",

  ideas: [
    { id: "protocol", text: "for...of, spread and destructuring work on any iterable: Symbol.iterator returns an iterator with next() → { value, done }" },
    { id: "pull-lazy", text: "Iterators produce values on demand; nothing is computed until next() is called" },
    { id: "generator-state", text: "A generator pauses at yield and resumes where it stopped, keeping its local variables" },
    { id: "yield-values", text: "yield hands out { value, done: false }; finishing gives done: true, and next(arg) can send a value back in" },
    { id: "infinite", text: "Lazy iteration makes infinite sequences and paginated pulls practical; helpers like take bound them" },
    { id: "iterator-helpers", text: "ES2025 helpers map, filter, take, drop, toArray work lazily on any iterator; check Baseline" },
  ],

  misconceptions: [
    {
      id: "call-runs-body",
      belief: "calling a generator function runs its body",
      correction: "It only creates the iterator. The body doesn't run a single line until the first next().",
    },
    {
      id: "iterable-once",
      belief: "an iterator can be looped twice like an array",
      correction: "An iterator is single-use: once done is true it stays done. Arrays are re-iterable because each for...of asks for a fresh iterator via Symbol.iterator.",
    },
    {
      id: "helpers-eager",
      belief: "iterator helpers build an array like the array methods do",
      correction: "They stay lazy: each helper returns another iterator that pulls only as much as the consumer asks. toArray is the step that actually collects.",
    },
    {
      id: "spread-infinite",
      belief: "you can spread or Array.from any iterable safely",
      correction: "Spread and Array.from consume the whole iterator. On an infinite one they never finish — use take() or a manual loop with a break.",
    },
  ],

  sections: [
    {
      id: "protocol",
      title: "The iteration protocol",
      simpler:
        "A vending machine doesn't hand you everything at once. You insert coins and it gives you one item per press, until it says 'sold out'. for...of is the customer pressing the button.",
      blocks: [
        text(
          "protocol-1",
          `JavaScript doesn't ask \`for...of\` to know what it's looping over. It asks the object for an **iterator** through a well-known method, \`Symbol.iterator\`. That method must return an object with a \`next()\` method. Each \`next()\` returns an object \`{ value, done }\`:

- \`done: false\` — \`value\` is the next item.
- \`done: true\` — iteration is over; \`value\` is the return value, which \`for...of\` ignores.

Anything with that shape works with \`for...of\`, spread (\`[...x]\`), destructuring (\`const [a, b] = x\`), \`Array.from(x)\` and \`new Map(x)\`. Arrays, strings, Maps, Sets, NodeLists and more all implement it.

An object that has \`Symbol.iterator\` is **iterable**. The object it returns is an **iterator**. Arrays are both: they're iterable, and they also produce iterators. One subtlety — an iterator that also has \`Symbol.iterator\` returning *itself* can be looped directly; that's why you can write \`for (const x of array.values())\`.`,
        ),
        {
          id: "protocol-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A custom iterable that for...of can consume",
          source: `const range = {
  [Symbol.iterator]() {
    let i = 0;
    return {
      next() {
        i += 1;
        return i <= 3 ? { value: i * 10, done: false } : { value: undefined, done: true };
      },
    };
  },
};

for (const n of range) console.log(n);
console.log("spread:", [...range].join(","));
const [x, y] = range;
console.log("destructure:", x, y);`,
          output: ["10", "20", "30", "spread: 10,20,30", "destructure: 10 20"],
        },
        question(
          "q-protocol",
          "protocol",
          "What must an object provide to work with `for...of`?",
          {
            symbol: "A Symbol.iterator method that returns an iterator with next() → { value, done }",
            length: "A length property and numeric indexes",
            array: "It must be an Array",
          },
          "symbol",
          "for...of never checks for arrays. It calls obj[Symbol.iterator]() and then next() until done.",
        ),
        question(
          "q-done",
          "protocol",
          "What does this print?",
          {
            vals: '{"value":10,"done":false} {"value":20,"done":false} {"done":true}',
            nums: "10 20 undefined",
            err: "It throws — next() needs an argument",
          },
          "vals",
          "Each next() returns the result object. On the third call value is undefined and done is true — JSON.stringify drops undefined fields.",
          {
            kind: "predict",
            difficulty: 2,
            code: `const it = [10, 20][Symbol.iterator]();
console.log(JSON.stringify(it.next()));
console.log(JSON.stringify(it.next()));
console.log(JSON.stringify(it.next()));`,
          },
        ),
      ],
    },
    {
      id: "pull",
      title: "Pull, not push",
      simpler:
        "A playlist doesn't download every song before you press play. It fetches the next track when the current one ends. Iterators work the same way: compute on demand.",
      blocks: [
        text(
          "pull-1",
          `The key property of iterators is **laziness**. \`next()\` computes (or fetches) exactly one value, at the moment it's asked for. Nothing happens in advance.

That has two consequences:

- **Memory**: you can iterate a million items without holding a million items — only the current one exists at a time.
- **Infinity**: a sequence with no end is fine *as long as the consumer stops*. \`for...of\` over an infinite iterator only ends if you \`break\`; \`[...infinite]\` never returns.

It's the opposite of the eager model most array code assumes. \`map\` on an array runs over everything immediately and builds a new array. An iterator's \`map\` (the ES2025 helper) runs only as far as whoever consumes it.

You can also drive an iterator by hand: keep the iterator, call \`next()\` when you want the next piece — useful for paginating an API or parsing a stream.`,
        ),
        {
          id: "pull-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Only asked-for values are produced",
          source: `let produced = 0;
const it = {
  [Symbol.iterator]() {
    return this;
  },
  next() {
    produced += 1;
    return { value: produced, done: produced > 100 };
  },
};

for (const n of it) {
  if (n === 3) break;
}
console.log("produced:", produced);`,
          output: ["produced: 3"],
        },
        question(
          "q-lazy",
          "pull-lazy",
          "You call `const it = hugeList[Symbol.iterator]()` but never call next(). How much work happened?",
          {
            none: "None — iterators compute on demand, per next() call",
            all: "All of it — creating the iterator scans the list",
            half: "Half — the first next() is precomputed",
          },
          "none",
          "Creating an iterator is cheap. Each next() produces one value, only when asked.",
        ),
        question(
          "q-infinite-loop",
          "infinite",
          "What happens with `for (const x of infinite) console.log(x)` if infinite never sets done?",
          {
            forever: "It loops forever, printing values as fast as next() can produce them",
            error: "It throws a RangeError after a while",
            stop: "It stops at the last array element",
          },
          "forever",
          "for...of has no built-in limit. It trusts done. To bound an infinite sequence you break, return, or use a helper like take().",
          { difficulty: 1 },
        ),
      ],
    },
    {
      id: "generators",
      title: "Generators: iterators with a pause button",
      simpler:
        "A generator is a function that can freeze mid-sentence, keep everything it was holding, and pick up exactly where it left off when you say 'continue'.",
      blocks: [
        text(
          "generators-1",
          `Writing \`{ next() { ... } }\` by hand is verbose. A **generator function** — declared \`function*\` — gives you the same power with ordinary-looking code:

- The body **doesn't run when you call the function**. Calling it returns a generator object, which is an iterator.
- Each \`yield expr\` **pauses** the function and produces \`{ value: expr, done: false }\` to whoever called \`next()\`.
- The next \`next()\` **resumes** the function on the line after the yield, with all local variables intact.
- When the function returns (or falls off the end), \`next()\` gives \`{ value: <return value>, done: true }\`.
- \`next(arg)\` doesn't just resume — \`arg\` becomes the **result of the yield expression** inside the function. That's a two-way channel.
- \`return\` inside a generator (or \`.return()\` on it) finishes it early; \`try/finally\` still runs.

Under the hood a generator is an iterator whose \`next()\` drives a suspended computation — the function's state lives on the heap, not the call stack.`,
        ),
        {
          id: "generators-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "yield pauses; next(arg) sends a value back in",
          source: `function* dialogue() {
  const name = yield "who are you?";
  const mood = yield \`hi \${name}, how are you?\`;
  return \`\${name} feels \${mood}\`;
}

const chat = dialogue();
console.log(JSON.stringify(chat.next()));
console.log(JSON.stringify(chat.next("Ada")));
console.log(JSON.stringify(chat.next("great")));`,
          output: [
            '{"value":"who are you?","done":false}',
            '{"value":"hi Ada, how are you?","done":false}',
            '{"value":"Ada feels great","done":true}',
          ],
        },
        question(
          "q-no-run",
          "generator-state",
          "What does this print?",
          {
            order: "made it, then body ran",
            first: "body ran, then made it",
            never: "Only made it — generators never run",
          },
          "order",
          "Calling g() only builds the iterator. The body — including its first console.log — waits for the first next().",
          {
            kind: "predict",
            code: `function* g() {
  console.log("body ran");
  yield 1;
}
const it = g();
console.log("made it");
it.next();`,
          },
        ),
        question(
          "q-send-in",
          "yield-values",
          "In `const x = yield 5`, where does the value passed to the *next* next() call go?",
          {
            x: "It becomes the value of the yield expression, so x gets it",
            out: "It replaces the yielded 5 for the caller",
            lost: "It's ignored — yield only sends values out",
          },
          "x",
          "yield is two-way: it sends a value out and receives the next next() argument as its result. That's how coroutines talk.",
          { difficulty: 2 },
        ),
        compare(
          "generators-compare",
          `function countdown(n) {
  const out = [];
  for (let i = n; i > 0; i--) out.push(i);
  return out;
}
// builds the whole array up front`,
          `function* countdown(n) {
  for (let i = n; i > 0; i--) yield i;
}
// produces one number per next(), keeps i between calls`,
          "The left computes and stores everything before anyone can use it. The right suspends inside the loop: i survives between yields because the generator's frame is saved, not destroyed.",
        ),
      ],
    },
    {
      id: "uses",
      title: "What generators are for",
      simpler:
        "A generator is a bookmark inside a computation. You can pause a crawl at page 3, come back tomorrow, and it continues — or you can write a list of numbers that never ends, as long as the reader only takes what they need.",
      blocks: [
        text(
          "uses-1",
          `Generators earn their keep where eager arrays are the wrong shape:

- **Paginated APIs**: \`function* pages() { let cursor; do { const r = await fetch(...); yield r.items; cursor = r.next; } while (cursor); }\` — pull page by page instead of loading everything.
- **Infinite sequences**: counters, Fibonacci, ranges — bounded by the consumer.
- **Custom iterables**: trees (walk nodes depth-first), lines of a file, DOM NodeLists you transform lazily.
- **Coroutines / cooperative multitasking**: the \`next(arg)\` channel lets two generators pass control and data back and forth — the basis of old-school cooperative scheduling and of \`async\` generators.
- **Testing**: feed a generator a fixed script of inputs and assert on each step.

The pattern to remember: if you can describe the data as *a sequence produced step by step*, a generator is usually the smallest honest implementation.`,
        ),
        {
          id: "uses-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "An infinite sequence, bounded by the consumer",
          source: `function* naturals() {
  let n = 1;
  while (true) yield n++;
}

const it = naturals();
const firstFive = [];
for (let i = 0; i < 5; i++) firstFive.push(it.next().value);
console.log("first five:", firstFive.join(","));
console.log("still alive:", it.next().value);`,
          output: ["first five: 1,2,3,4,5", "still alive: 6"],
        },
        realCase(
          "uses-case",
          "The export that never finished",
          "A reporting job read a 40-million-row table into an array, then mapped it into DTOs, then filtered it.",
          "The worker was OOM-killed every night at 3 AM.",
          "Three eager passes meant three full copies of 40M rows in memory at once — the source array, the mapped array, and the filtered result.",
          "Each stage became a lazy iterator chained to the next; only one batch of rows was in memory at a time, and the job finished in a fraction of the memory.",
        ),
        question(
          "q-paginate",
          "infinite",
          "You're paging through an API where each response gives `items` and a `nextCursor`. What's the cleanest shape?",
          {
            gen: "A generator that fetches the next page on each next() and yields its items",
            all: "Fetch every page up front, then loop",
            recur: "A recursive function that returns nested promises",
          },
          "gen",
          "A generator pauses between pages: yield the items, resume to fetch the next cursor — memory stays flat and the loop reads top to bottom.",
        ),
        realCase(
          "uses-case-2",
          "The retry that replayed the whole crawl",
          "A crawler used a generator to walk links depth-first, yielding each URL. A network error mid-crawl crashed the run, and the retry started from the beginning.",
          "Every retry re-fetched hundreds of already-seen pages, tripping rate limits.",
          "Generator state lived only in memory; once the process died, the position inside the walk was gone.",
          "The crawler now checkpoints the frontier (visited set + stack) to disk, so a restart rebuilds an equivalent generator instead of starting over.",
        ),
      ],
    },
    {
      id: "helpers",
      title: "Iterator helpers (ES2025)",
      simpler:
        "Array methods are a production line that must finish before you see the first box. Iterator helpers are the same machines, but each box rolls out as it's made — you only pay for what you take.",
      blocks: [
        text(
          "helpers-1",
          `ES2025 put the familiar array verbs **on iterators themselves**. Any iterator (and any iterable, via \`Iterator.from\`) gains:

\`map\`, \`filter\`, \`take\`, \`drop\`, \`flatMap\`, \`reduce\`, \`forEach\`, \`some\`, \`every\`, \`find\`, \`findLast\`, \`toArray\`, \`toSorted\` isn't one — sorting needs everything anyway.

The contract:

- **Lazy**: \`it.map(f).filter(g)\` builds a pipeline; nothing runs until you pull. \`take(3)\` stops the upstream after 3 — the rest is never computed.
- **One-shot**: like any iterator, a helper chain is consumed once.
- \`Iterator.from(x)\` wraps any iterable (or a sync/async iterator) so helpers apply everywhere.
- These are **new**: check Baseline before shipping to browsers. Node 22+ has them.

Reach for them when the source is lazy or huge — logs, streams, paginated APIs, infinite sequences. For a plain array, \`arr.map\` is still simpler and eager is fine.`,
        ),
        {
          id: "helpers-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Lazy pipeline over an infinite generator",
          source: `function* naturals() {
  let n = 1;
  while (true) yield n++;
}

const result = naturals()
  .map((n) => n * n)
  .filter((sq) => sq % 2 === 1)
  .take(4)
  .toArray();

console.log("odd squares:", result.join(","));`,
          output: ["odd squares: 1,9,25,49"],
        },
        question(
          "q-helper-lazy",
          "iterator-helpers",
          "What does `naturals().map(f).filter(g)` compute before you call next() or toArray()?",
          {
            nothing: "Nothing — it builds a lazy pipeline; work happens per pull",
            all: "map over every natural — it never ends",
            first: "Just the first mapped value",
          },
          "nothing",
          "Helpers return iterators, not arrays. Each stage pulls from the one before only as far as the consumer asks.",
        ),
        question(
          "q-take",
          "iterator-helpers",
          "Why does `.take(4).toArray()` finish on an infinite generator while `[...naturals()]` hangs?",
          {
            stop: "take() stops pulling after 4, so the infinite source is never exhausted; spread tries to consume everything",
            buffer: "take pre-allocates only 4 slots",
            async: "take runs the generator in a worker",
          },
          "stop",
          "Laziness cuts both ways: the consumer decides how much is produced. take(4) is a consumer that says 'enough'.",
          { kind: "find-bug", difficulty: 2 },
        ),
        compare(
          "helpers-compare",
          `const big = readHugeFile(); // array of 10M lines
const out = big
  .map(parse)
  .filter(isValid)
  .slice(0, 100); // three full arrays in memory`,
          `const out = Iterator.from(readLines()) // lazy iterator
  .map(parse)
  .filter(isValid)
  .take(100)
  .toArray(); // only ~100 valid lines ever exist at once`,
          "The left materializes the file, the parsed array and the filtered array before slicing. The right pulls line by line and stops at 100 — memory is bounded no matter the file size.",
        ),
      ],
    },
    {
      id: "mistakes",
      title: "Common mistakes",
      simpler:
        "Three habits prevent most iterator bugs: treat iterators as one-shot, remember that calling a generator does nothing, and never spread something that might not end.",
      blocks: [
        text(
          "mistakes-1",
          `**Reusing an exhausted iterator.** Once \`done\` is true it stays true. If you need to loop twice, get a fresh iterator — for arrays that's automatic (\`arr[Symbol.iterator]()\` again), for a generator you must call the generator function again.

**Expecting the body to run on call.** \`const g = gen()\` produces nothing. The first \`next()\` — usually inside a \`for...of\` — is what starts it.

**Spreading or Array.from-ing an unbounded source.** \`[...gen()]\` on an infinite or huge sequence hangs or exhausts memory. Bound it first: \`.take(n)\`, a manual loop with \`break\`, or process in a \`for...of\` that exits early.

**Confusing iterable and iterator.** \`for...of\` wants an *iterable* (has \`Symbol.iterator\`). An iterator works directly only if it returns itself from \`Symbol.iterator\` — generators do, hand-rolled ones often don't. When in doubt, \`Iterator.from(x)\` normalizes either.`,
        ),
        question(
          "q-reuse",
          "protocol",
          "What does this print?",
          {
            ab: "ab then ab",
            a: "ab then an empty line",
            err: "ab then an error",
          },
          "a",
          "The first spread consumes the iterator to done. The second gets an already-finished iterator — zero items. Call once() again for a fresh one.",
          {
            kind: "predict",
            code: `function* once() {
  yield "a";
  yield "b";
}
const it = once();
console.log([...it].join(""));
console.log([...it].join(""));`,
          },
        ),
        question(
          "q-from",
          "protocol",
          "You have a bare iterator (only next(), no Symbol.iterator). How do you give it the helper methods?",
          {
            from: "Iterator.from(it) wraps it so helpers apply",
            proto: "Add methods to Iterator.prototype yourself",
            arr: "Convert with Array.from first, losing laziness",
          },
          "from",
          "Iterator.from accepts any iterator or iterable and returns a full iterator with the helper methods — it's the normalization step.",
          { difficulty: 2 },
        ),
        realCase(
          "mistakes-case",
          "The dashboard that loaded the whole audit log",
          "A page showed 'latest 50 events' by doing `Array.from(eventStream).slice(-50)` on a generator fed by the API.",
          "Opening the page fetched and held the entire event history — gigabytes on busy accounts.",
          "Array.from consumes everything before slice keeps 50. The laziness of the generator was thrown away at the boundary.",
          "The code now walks the generator backwards with a bounded buffer (or uses take/drop on a reversed view), holding only the 50 needed events.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Generators for sequences produced step by step: pagination, streams, infinite ranges, custom iterables",
      "Iterator helpers for lazy pipelines over big or unbounded sources",
      "Manual next() when you need fine control — backpressure, resumable parsing",
      "for...of/spread/destructuring on any iterable, not just arrays",
    ],
    avoid: [
      "Spreading or Array.from on unbounded iterables",
      "Reusing an iterator after done — get a fresh one",
      "Array methods' mental model for helpers: they are lazy and one-shot",
      "Iterator helpers where Baseline/browser support isn't verified",
    ],
  },

  explain: {
    prompt: "How does the iteration protocol work, what does a generator add on top of it, and when are iterator helpers better than array methods?",
    modelAnswer:
      "for...of doesn't know arrays — it calls obj[Symbol.iterator]() to get an iterator, then repeatedly calls next() which returns { value, done } until done is true. That makes iteration pull-based: one value per request, computed lazily. A generator function* is syntactic sugar for writing such an iterator: calling it returns a paused computation, each yield sends a value out and suspends, the next next() resumes with local state intact, and the argument to next() becomes the yield's result — a two-way channel. Generators are the right tool for paginated APIs, infinite sequences and custom iterables. ES2025 iterator helpers put map, filter, take, drop and toArray on iterators themselves; they stay lazy, so take(100) on an infinite source finishes where an array pipeline would hang — but they're new enough to need a Baseline check.",
  },

  reviewQuestions: [
    reviewQuestion("r-protocol", "protocol", "What does for...of call on an object to start iterating?", { len: "length", sym: "obj[Symbol.iterator]() to get an iterator, then next() until done", next: "next() directly on the object" }, "sym", "The protocol is Symbol.iterator → iterator → next() → { value, done }."),
    reviewQuestion("r-call", "generator-state", "What happens when you call a generator function?", { run: "Its body runs to the first yield", iter: "It returns an iterator; the body hasn't run yet", arr: "It returns an array of yielded values" }, "iter", "Generators are lazy — the first next() starts the body."),
    reviewQuestion("r-twice", "protocol", "Can you for...of the same generator object twice?", { yes: "Yes, generators restart", no: "No — it's done forever; call the function again for a fresh iterator", arr: "Only if it yields arrays" }, "no", "Iterators are single-use. Arrays feel reusable because each loop asks for a new iterator."),
    reviewQuestion("r-lazy", "pull-lazy", "What does take(5) on an infinite iterator prove about helpers?", { eager: "Helpers precompute everything", lazy: "They pull only what the consumer asks, so bounded consumers terminate", sync: "They run in parallel" }, "lazy", "Laziness means the consumer controls how much work happens."),
    reviewQuestion("r-send", "yield-values", "In `const got = yield 1`, what is `got`?", { one: "1", arg: "The argument passed to the next next() call", undef: "undefined always" }, "arg", "yield sends a value out and receives the next next() argument as its result."),
    reviewQuestion("r-spread", "infinite", "Why does [...infiniteGen()] hang?", { bug: "It's a bug in spread", all: "Spread consumes the entire iterator; an infinite one never reports done", slow: "Spread is slow on generators" }, "all", "Bound it first with take() or a manual loop."),
  ],

  summary: [
    "Any object with Symbol.iterator → next() → { value, done } works with for...of, spread, destructuring",
    "Iterators are pull-based: one value per next(), computed on demand",
    "function* pauses at yield, keeps local state, resumes on next()",
    "next(arg) sends a value back into the generator — yield is two-way",
    "Iterators are single-use; call the generator function again for a fresh one",
    "ES2025 helpers (map, filter, take, toArray) are lazy; check Baseline",
  ],

  sources: [
    { label: "MDN: Iteration protocols", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols" },
    { label: "MDN: Iterators and generators", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Iterators_and_generators" },
    { label: "MDN: function*", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/function*" },
    { label: "MDN: Iterator helpers", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator" },
    { label: "TC39: Iterator helpers proposal", url: "https://github.com/tc39/proposal-iterator-helpers" },
    { label: "javascript.info: Generators", url: "https://javascript.info/generators" },
    { label: "web.dev: Baseline", url: "https://web.dev/baseline" },
  ],
};
