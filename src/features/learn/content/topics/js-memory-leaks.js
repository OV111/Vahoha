import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, runnable, source, outputOrCaption, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable,
  ...(Array.isArray(outputOrCaption) ? { output: outputOrCaption } : { caption: outputOrCaption }),
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "js-memory-leaks",
  title: "Memory leaks and V8 performance",
  mystery:
    "Your Node server has been up for nine days. RSS climbs 40 MB every hour, steady as a metronome, until it dies at the memory limit. Restarting 'fixes' it for a day. What is it holding onto?",
  minutes: 25,
  lang: "js",
  requires: ["js-engine"],

  shortAnswer:
    "JavaScript can't leak memory by accident the way C can — the garbage collector reclaims what nothing references. Leaks happen when something keeps a reference alive that shouldn't be: forgotten listeners, caches with no eviction, closures over big objects. V8 performance tips are mostly about helping its hidden classes and inline caches stay fast.",

  ideas: [
    { id: "gc-basics", text: "V8 reclaims unreachable objects automatically; leaks mean something is still reachable" },
    { id: "leak-patterns", text: "Classic leaks: listeners never removed, growing caches, closures retaining scope, detached DOM" },
    { id: "weak-refs", text: "WeakMap/WeakSet/WeakRef let you reference objects without preventing collection" },
    { id: "hidden-classes", text: "V8 optimizes objects with stable shapes; adding/deleting properties deopts them" },
    { id: "measure-first", text: "Profile before optimizing — --inspect, heap snapshots, performance.memory" },
  ],

  misconceptions: [
    {
      id: "gc-leaks",
      belief: "Garbage collection means JavaScript can't have memory leaks",
      correction: "GC only collects unreachable objects. Anything still referenced — a listener, a cache, a closure — stays alive forever. Leaks are reference leaks.",
    },
    {
      id: "null-frees",
      belief: "Setting a variable to null frees the object immediately",
      correction: "null drops your reference, but GC runs on its own schedule. And if anything else still references the object, it survives anyway.",
    },
    {
      id: "optimize-blind",
      belief: "Micro-optimizations make JavaScript fast",
      correction: "V8 already optimizes hot paths. The wins come from algorithmic choices and stable object shapes — not hand-tuned tricks.",
    },
    {
      id: "leak-is-slow",
      belief: "Memory leaks only matter for long-running servers",
      correction: "SPAs leak too — every route change that forgets a listener or retains a component's state accumulates until the tab crawls.",
    },
  ],

  sections: [
    {
      id: "gc",
      title: "How V8 decides what to keep",
      simpler:
        "The garbage collector is a night janitor: it walks the building following every door that leads somewhere, and anything unreachable gets swept. A leak is a door someone propped open.",
      blocks: [
        text(
          "gc-1",
          `V8 uses **generational garbage collection**: new objects live in a small 'new space' collected frequently (they mostly die young); survivors get promoted to 'old space' collected less often. Reachability is the only question: can any root — a variable, a global, an event listener's closure — still reach the object?

So a 'leak' is never the GC failing. It's **your code keeping a reference it forgot about**: a listener on an element you removed, a module-level cache that only grows, a closure capturing a huge object for a tiny callback.`,
        ),
        code(
          "gc-code",
          "js",
          true,
          `// Two closures — same work, different memory fate
function makeLeak() {
  const huge = new Array(100000).fill("data"); // ~captured forever
  return () => huge.length; // closure keeps 'huge' reachable
}
const leaked = makeLeak();

function makeClean() {
  let count = 0;
  return () => ++count; // captures only a number
}
const clean = makeClean();

console.log("leaked closure keeps array alive:", leaked() > 0);
console.log("clean closure captures a number:", clean() === 1);`,
          ["leaked closure keeps array alive: true", "clean closure captures a number: true"],
          "Closures capture variables, not values — what you close over stays alive",
        ),
        question(
          "gc-q",
          "gc-basics",
          "A closure returns () => config.value where config is a 50 MB object used once. After the function is stored globally, what happens to config?",
          {
            alive: "It stays alive — the closure keeps it reachable",
            freed: "It's collected — only the return value matters",
            partial: "Only the .value property survives",
          },
          "alive",
          "Closures capture the whole binding. As long as the closure is reachable, everything it references is reachable — GC can't take half of it.",
        ),
      ],
    },
    {
      id: "patterns",
      title: "The classic leak patterns",
      simpler:
        "Leaks are almost always the same few mistakes: forgetting to unsubscribe, caches with no exit, timers that never clear, and DOM nodes kept alive by stray references.",
      blocks: [
        text(
          "patterns-1",
          `The repeat offenders:

- **Event listeners**: \`addEventListener\` on an element or window, never \`removeEventListener\` — in SPAs every mounted component adds another.
- **Timers**: \`setInterval\`/\`setTimeout\` chains that keep running after their owner is gone.
- **Caches**: Maps/Sets that only grow — need size limits or TTL eviction.
- **Detached DOM**: a JS reference to a removed element keeps its whole subtree alive.
- **Closures over big objects**: a tiny callback holding a huge scope.
- **Global registries**: arrays/objects used as 'logs' that never truncate.`,
        ),
        code(
          "patterns-code",
          "js",
          true,
          `// A cache with no eviction = a slow leak
const cache = new Map();
const get = (key) => {
  if (!cache.has(key)) cache.set(key, key);
  return cache.get(key);
};
for (let i = 0; i < 5; i++) get("key-" + i);
console.log("cache size:", cache.size, "— grows forever with unique keys");

// bounded version
const bounded = new Map();
const MAX = 3;
const getBounded = (key) => {
  if (!bounded.has(key)) {
    if (bounded.size >= MAX) bounded.delete(bounded.keys().next().value);
    bounded.set(key, key);
  }
  return bounded.get(key);
};
for (let i = 0; i < 5; i++) getBounded("k" + i);
console.log("bounded size:", bounded.size);`,
          ["cache size: 5 — grows forever with unique keys", "bounded size: 3"],
          "Unbounded caches are leaks with good PR descriptions",
        ),
        compare(
          "patterns-compare",
          `element.addEventListener("click", onClick);
// component unmounts — listener still registered
// on a detached element: whole subtree stays in memory`,
          `const onClick = () => {...};
element.addEventListener("click", onClick);
// cleanup:
element.removeEventListener("click", onClick);`,
          "removeEventListener needs the same function reference — anonymous arrows can't be removed, which is why named handlers matter.",
        ),
        question(
          "patterns-q",
          "leak-patterns",
          "A SPA route mounts a component that adds a window resize listener and never removes it. After visiting the route 50 times…",
          {
            fifty: "50 listeners fire per resize — memory and CPU both leak",
            one: "Only one listener survives — the browser dedupes",
            none: "Nothing — listeners don't retain components",
          },
          "fifty",
          "Each mount adds another listener closure retaining its component. Nothing removes them, so all 50 stay subscribed forever.",
        ),
      ],
    },
    {
      id: "weak",
      title: "WeakRef, WeakMap, WeakSet: references that don't count",
      simpler:
        "A weak reference is a note that says 'this thing existed' without keeping it alive — like a library card catalog entry that doesn't own the book.",
      blocks: [
        text(
          "weak-1",
          `Normal references are strong: reachable means alive. **WeakMap/WeakSet** hold keys weakly — if the only reference to a key is inside the weak collection, GC can collect it and the entry vanishes. **WeakRef** gives you \`deref()\` access that may return undefined after collection.

The canonical use: metadata attached to objects without preventing their collection — caches keyed by DOM nodes, per-object caches, registries that shouldn't leak. You can't iterate a WeakMap (no keys() method) — that's the price of GC-friendliness.`,
        ),
        realCase(
          "dom-registry",
          "The element registry that ate the tab",
          "A charting library kept a Map of every rendered element for lookup. Long sessions accumulated thousands of entries for elements long removed from the DOM.",
          "Tab memory grew monotonically; GC couldn't help because the Map held strong references.",
          "A strong Map used as a lookup registry retains every key forever — the elements never become unreachable.",
          "Switched the registry to a WeakMap keyed by element: entries evaporate when the element is collected, no manual cleanup needed.",
        ),
        question(
          "weak-q",
          "weak-refs",
          "Why can't you iterate a WeakMap's keys?",
          {
            gc: "Iteration would require strong references, defeating the weak guarantee",
            spec: "The spec authors forgot",
            slow: "It would be too slow",
          },
          "gc",
          "Enumerating keys would pin them alive during iteration — exactly what weak collections exist to avoid.",
        ),
      ],
    },
    {
      id: "v8-tips",
      title: "Helping V8 stay fast",
      simpler:
        "V8 guesses your object's shape like a locksmith guessing a key. Give every object the same shape — same properties in the same order — and the guess is always right.",
      blocks: [
        text(
          "v8-1",
          `V8 optimizes objects with **hidden classes**: objects created the same way share a 'map' describing their layout, enabling inline property access. Deopts happen when:

- Properties are added/deleted after creation (shape changes)
- Objects have wildly different shapes in the same array (polymorphism)
- You use \`delete\` or computed keys that change shape

Practical rules:
- Initialize all properties in the constructor, in the same order.
- Prefer object literals with consistent shapes over ad-hoc assembly.
- Avoid \`delete obj.prop\` on hot objects — set it to undefined instead.
- Keep arrays homogeneous (same element types).
- Don't over-optimize: measure with --inspect/heap snapshots first.`,
        ),
        code(
          "v8-code",
          "js",
          true,
          `// Consistent shape: fast hidden class
function Point(x, y) {
  this.x = x; this.y = y; this.z = 0;
}
const pts = [new Point(1, 2), new Point(3, 4), new Point(5, 6)];
let sum = 0;
for (const p of pts) sum += p.x + p.y;
console.log("consistent shape sum:", sum);

// Inconsistent shape: hidden-class churn
const odd = [{ a: 1 }, { b: 2 }, { a: 3, c: 4 }];
console.log("mixed-shape array length:", odd.length);`,
          ["consistent shape sum: 21", "mixed-shape array length: 3"],
          "Same-shape objects share a hidden class — property access stays inline",
        ),
        question(
          "v8-q",
          "hidden-classes",
          "Which change most likely deoptimizes a hot object's property access?",
          {
            delete: "delete obj.optionalField inside a loop",
            read: "Reading obj.field repeatedly",
            const: "Declaring obj with const",
          },
          "delete",
          "delete transitions the object to a new hidden class (dictionary mode) — every subsequent access gets slower. Setting undefined keeps the shape.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "RSS climbing on a long-running server or tab",
      "Writing cache/registry code that must not retain objects",
      "Reviewing hot paths where object shapes matter",
    ],
    avoid: [
      "Premature optimization of code that isn't measurably slow",
      "Native addon or WASM memory — different rules entirely",
    ],
  },

  explain: {
    prompt: "Explain why a 'memory leak' in JavaScript is different from a C leak, and name three classic JS leak patterns.",
    modelAnswer:
      "JS can't leak by forgetting free() — the GC reclaims anything unreachable. Leaks happen when code keeps references alive that should die: unremoved event listeners, unbounded caches, closures retaining large scopes, and timers that outlive their owner. The fix is always the same: find what's still reachable and drop the reference — or use WeakRef/WeakMap when the reference itself shouldn't count.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-gc",
      "gc-basics",
      "When does V8 collect an object?",
      {
        unreachable: "When nothing reachable can reference it anymore",
        scope: "When the variable that held it goes out of scope",
        null: "When it's set to null",
      },
      "unreachable",
      "GC is reachability-based — scope exit and null-assignment only matter if they remove the last reference.",
    ),
    reviewQuestion(
      "rq-leak",
      "leak-patterns",
      "Which is a classic JS memory leak?",
      {
        listener: "addEventListener without a matching removeEventListener",
        const: "Using const for a temporary value",
        arrow: "Using arrow functions",
      },
      "listener",
      "Listeners, timers, unbounded caches, and detached DOM refs are the repeat offenders.",
    ),
    reviewQuestion(
      "rq-weak",
      "weak-refs",
      "When should you reach for WeakMap?",
      {
        meta: "Attaching metadata to objects without preventing their collection",
        cache: "When you need fast iteration over all entries",
        order: "When insertion order matters",
      },
      "meta",
      "WeakMap is for GC-friendly associations; it can't be iterated — that's the trade for not pinning keys.",
    ),
    reviewQuestion(
      "rq-shape",
      "hidden-classes",
      "What's the V8-friendly way to make a property 'optional'?",
      {
        undef: "Always create it and set undefined when unused",
        delete: "delete obj.prop when unused",
        add: "Add it later only when needed",
      },
      "undef",
      "Consistent shape = stable hidden class. delete and late-add both transition the map and deopt access.",
    ),
    reviewQuestion(
      "rq-measure",
      "measure-first",
      "Before micro-optimizing JS, you should…",
      {
        profile: "Profile with heap snapshots / --inspect to find the real hotspot",
        guess: "Optimize the function you think is slow",
        lint: "Run a linter",
      },
      "profile",
      "V8 already optimizes hot paths — measure first or you optimize the wrong thing.",
    ),
  ],

  summary: [
    "GC reclaims unreachable objects; leaks are references your code forgot to drop.",
    "Classic leaks: unremoved listeners, unbounded caches, orphaned timers, detached DOM, closures over big objects.",
    "WeakMap/WeakSet/WeakRef reference without preventing collection — for metadata, not iteration.",
    "V8 hidden classes reward consistent object shapes; delete and ad-hoc properties deopt.",
    "Measure with heap snapshots and --inspect before optimizing.",
    "null-ing a variable doesn't free memory — it only drops one reference, and GC runs on its own schedule.",
  ],

  sources: [
    { label: "MDN — Memory management", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Memory_management" },
    { label: "MDN — WeakRef and WeakMap", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakRef" },
    { label: "v8.dev — Garbage collection", url: "https://v8.dev/blog/trash-talk" },
    { label: "v8.dev — Fast properties", url: "https://v8.dev/blog/fast-properties" },
    { label: "Node.js — Diagnostics: heap snapshots", url: "https://nodejs.org/api/cli.html#--inspect" },
    { label: "web.dev — Memory leaks", url: "https://web.dev/articles/detached-window-observers" },
  ],
};
