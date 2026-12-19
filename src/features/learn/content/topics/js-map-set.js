// Same shape as react-code-splitting.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "js-map-set",
  title: "Map, Set and weak collections",
  mystery: "Two caches look identical in code. One grows until the tab freezes; the other stays flat. The only difference is which collection holds the keys. Why does that decide whether memory is ever freed?",
  minutes: 35,
  lang: "js",
  requires: ["js-data-types", "js-array-methods"],

  shortAnswer:
    "Map is a key-value store where keys can be any value, compared with SameValueZero, kept in insertion order. Set stores each value once. WeakMap and WeakSet hold object keys without stopping garbage collection, so their entries can vanish. ES2025 added set methods like union and intersection that return new Sets.",

  ideas: [
    { id: "map-any-key", text: "Map keys can be any value, including objects and NaN, compared with SameValueZero" },
    { id: "object-limits", text: "A plain object stringifies its keys and reorders integer-like ones, so it is a poor map" },
    { id: "set-unique", text: "Set keeps each value once, in insertion order, with has, add, delete and size" },
    { id: "weak-ephemeral", text: "WeakMap and WeakSet don't keep their keys alive, so entries can disappear; they can't be iterated" },
    { id: "weakref-cleanup", text: "WeakRef and FinalizationRegistry observe collection; cleanup timing isn't guaranteed" },
    { id: "set-methods-es2025", text: "ES2025 Set methods return new Sets and don't mutate; check Baseline before relying on them" },
  ],

  misconceptions: [
    {
      id: "object-as-map",
      belief: "a plain object works fine as a map",
      correction: "Keys become strings, so 1 and \"1\" collide, and keys like __proto__ or constructor hit inherited properties. Integer-like keys also jump to the front when you iterate.",
    },
    {
      id: "map-always-faster",
      belief: "Map is always faster than an object",
      correction: "For a small, fixed set of string keys, an object literal is fine and simpler. Map earns its place with any-type keys, frequent additions and deletions, guaranteed order, or a size you need.",
    },
    {
      id: "weak-iterable",
      belief: "you can loop over a WeakMap like a Map",
      correction: "WeakMap has no keys, values, entries, forEach or size. Entries can be collected at any time, so iteration would give an answer that changes mid-loop.",
    },
    {
      id: "weakref-keeps-alive",
      belief: "holding a WeakRef keeps the object alive",
      correction: "A WeakRef never keeps its target alive; that's the point. Only the object returned by deref() is a strong reference while you hold it.",
    },
    {
      id: "set-methods-mutate",
      belief: "union and friends change the original Set",
      correction: "Every set method returns a new Set. The original is untouched, which is why they chain.",
    },
  ],

  sections: [
    {
      id: "objects-vs-map",
      title: "Why not a plain object",
      simpler:
        "A coat check gives you a numbered ticket for each item. Numbers are easy to sort, so the rack reorders itself. A Map is a coat check that keeps tickets in the order you got them, and accepts any kind of ticket.",
      blocks: [
        text(
          "objects-vs-map-1",
          `JavaScript objects were the first key-value store, and they still work for configuration and fixed shapes. But an object was designed to hold **properties of one thing**, not to be a general dictionary. Three rules make that awkward:

- **Keys are strings or symbols.** \`obj[1]\` and \`obj["1"]\` are the same slot, and \`obj[{}]\` stores the key \`"[object Object]"\`. Two different objects collide.
- **Integer-like keys jump the queue.** Keys that are canonical numeric strings ("1", "2", but not "01" or "1.5") are iterated first, in ascending numeric order, before all string keys in insertion order.
- **Inherited properties get in the way.** \`"__proto__"\`, \`"constructor"\` and \`"toString"\` already exist on every object, so \`if (cache[key])\` can be true for a key you never stored.

A **Map** fixes all three. Its keys can be anything — numbers, objects, \`NaN\` — compared with **SameValueZero**, the same rule \`Set\` uses: \`NaN\` equals \`NaN\`, and \`+0\` equals \`-0\`. It keeps **insertion order**, has a real \`size\`, and \`has(key)\` checks existence without being fooled by inherited names.`,
        ),
        {
          id: "objects-vs-map-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Integer-like keys come first, in numeric order",
          source: `const scores = {};
scores["b"] = 1;
scores["10"] = 2;
scores["2"] = 3;
scores["a"] = 4;

console.log("object order:", Object.keys(scores).join(","));

const map = new Map();
map.set("b", 1);
map.set("10", 2);
map.set("2", 3);
map.set("a", 4);

console.log("map order:", [...map.keys()].join(","));`,
          output: ["object order: 2,10,b,a", "map order: b,10,2,a"],
        },
        question(
          "q-int-keys",
          "object-limits",
          "What does `Object.keys` return for an object filled in this order: `o[\"b\"]=1; o[\"10\"]=2; o[\"2\"]=3; o[\"a\"]=4`?",
          {
            insertion: "b,10,2,a — objects keep insertion order",
            numeric: "2,10,b,a — integer-like keys come first, sorted as numbers",
            reverse: "a,2,10,b — newest first",
          },
          "numeric",
          "Canonical integer keys are special: they iterate first, ascending, before string keys. A Map has no such exception.",
        ),
        question(
          "q-proto",
          "object-limits",
          "AI wrote this cache. A lookup for the key \"constructor\" returns something truthy even though nothing was stored. Why?",
          {
            proto: "Every object inherits properties like constructor and toString, and a plain truthiness check can't tell them from stored values",
            slow: "The cache is too slow to have stored it",
            hash: ["Objects can't store the key \"constructor\"", "object-as-map"],
          },
          "proto",
          "Use Map.has() or Object.hasOwn() — or better, a Map, where has() checks only what you set.",
          { kind: "find-bug", code: `const cache = {};
const get = (key) => (cache[key] ? cache[key] : load(key));` },
        ),
        realCase(
          "objects-case",
          "The signup that said \"name taken\"",
          "A profile page stored users in a plain object keyed by username: `users[name] = profile`. The \"is this name free?\" check was `if (users[name])`.",
          "One visitor tried to register as \"constructor\" and got \"name already taken\", though nobody had that name.",
          "`users[\"constructor\"]` returns the inherited Object constructor — a function, which is truthy — so the check believed the name was taken.",
          "The lookup now uses `Object.hasOwn(users, name)` or a `Map`, whose `has()` only sees keys you actually set.",
        ),
      ],
    },
    {
      id: "map-basics",
      title: "Map in practice",
      simpler:
        "A Map is a ledger. set writes a line, get reads it, has asks whether the line exists, delete tears it out. Lines stay in the order you wrote them.",
      blocks: [
        text(
          "map-basics-1",
          `The API is small:

- \`set(key, value)\` writes or overwrites; \`get(key)\` reads, returning \`undefined\` when absent — which is why \`has(key)\` exists, for when \`undefined\` is a real value.
- \`delete(key)\` removes and returns whether it existed; \`clear()\` empties; \`size\` counts.
- Iteration covers \`keys()\`, \`values()\`, \`entries()\` (\`[key, value]\` pairs) and \`forEach\`. All follow **insertion order**, and re-setting an existing key keeps its original position.
- You can build one from an array of pairs: \`new Map([[k1, v1], [k2, v2]])\`, and spread it back: \`[...map]\` gives the pairs.

Two SameValueZero details are worth remembering: \`NaN\` is a valid, findable key (in an object it stringifies to \`"NaN"\` like any other string), and \`+0\` and \`-0\` are the same key.`,
        ),
        {
          id: "map-basics-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Object keys, NaN, and insertion order",
          source: `const byId = new Map();
const user = { id: 7 };

byId.set(user, "Ada");
byId.set(NaN, "not a number");
byId.set("7", "string seven");
byId.set(7, "number seven");

console.log("object key:", byId.get(user));
console.log("NaN key:", byId.get(NaN));
console.log("7 vs \\"7\\":", byId.get(7), "/", byId.get("7"));
console.log("has missing:", byId.has("missing"));
console.log("size:", byId.size);
console.log("order:", [...byId.keys()].map(String).join(", "));`,
          output: [
            "object key: Ada",
            "NaN key: not a number",
            "7 vs \"7\": number seven / string seven",
            "has missing: false",
            "size: 4",
            "order: [object Object], NaN, 7, 7",
          ],
        },
        question(
          "q-nan",
          "map-any-key",
          "What does this print?",
          {
            found: "found true",
            undef: "undefined false",
            string: "found false — NaN was stored as a string",
          },
          "found",
          "SameValueZero treats NaN as equal to NaN, so it works as a key and has() finds it.",
          {
            kind: "predict",
            code: `const m = new Map();
m.set(NaN, "found");
console.log(m.get(NaN), m.has(NaN));`,
          },
        ),
        question(
          "q-has",
          "map-any-key",
          "A Map stores `m.set(\"theme\", undefined)`. How do you check whether \"theme\" was set?",
          {
            get: "m.get(\"theme\") !== undefined",
            has: "m.has(\"theme\")",
            keys: "Check [...m.keys()].includes(\"theme\")",
          },
          "has",
          "get returns undefined both for a missing key and for a stored undefined. has() answers the real question.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "set",
      title: "Set: values that appear once",
      simpler:
        "A Set is a guest list. You can add a name once; adding it again changes nothing. The list keeps the order people arrived.",
      blocks: [
        text(
          "set-1",
          `A **Set** stores unique values — no keys, just members. \`add\` inserts (or does nothing if present), \`has\` checks, \`delete\` removes, \`size\` counts, and iteration — \`values()\`, \`keys()\` (an alias), \`entries()\` (\`[value, value]\`), \`forEach\` — follows insertion order.

Membership uses the same **SameValueZero** rule as Map: \`NaN\` counts once, and \`+0\`/\`-0\` are the same member. Duplicates are dropped quietly — \`new Set([1, 1, 2]).size\` is 2.

The classic uses: removing duplicates from a list, fast \`has\` membership tests (\`includes\` on an array is a linear scan; \`Set.has\` is roughly constant time), and tracking "seen" ids while processing events.`,
        ),
        {
          id: "set-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Deduplication and membership",
          source: `const tags = ["js", "web", "js", "node", "web", "js"];
const unique = new Set(tags);
console.log("unique:", [...unique].join(", "));

const seen = new Set();
for (const id of ["a", "b", "a", "c", "b"]) {
  if (seen.has(id)) continue;
  seen.add(id);
  console.log("first time:", id);
}

console.log("has a:", seen.has("a"), "| has z:", seen.has("z"));`,
          output: ["unique: js, web, node", "first time: a", "first time: b", "first time: c", "has a: true | has z: false"],
        },
        question(
          "q-set-size",
          "set-unique",
          "What is `new Set([1, \"1\", NaN, NaN, -0, 0]).size`?",
          {
            four: "4",
            five: "5 — -0 and 0 are different",
            six: "6 — a Set keeps everything",
          },
          "four",
          "The members are 1, \"1\", NaN and 0: the second NaN is a duplicate, and -0 equals +0 under SameValueZero.",
          { kind: "predict", difficulty: 2 },
        ),
        question(
          "q-set-order",
          "set-unique",
          "You add \"b\", then \"a\", then \"b\" again to a Set. What order do you get when iterating?",
          {
            sorted: "a, b — Sets sort their members",
            insertion: "b, a — first insertion order, and re-adding changes nothing",
            last: "b, a, b — every add appends",
          },
          "insertion",
          "A Set is ordered by first insertion. Adding an existing member is a no-op, so no duplicate and no new position.",
        ),
      ],
    },
    {
      id: "weak",
      title: "WeakMap and WeakSet",
      simpler:
        "A normal Map is a safety deposit box: it holds the key itself, so the key can never be thrown away. A WeakMap only borrows the key — when nobody else needs it, both can be collected together.",
      blocks: [
        text(
          "weak-1",
          `A regular Map **strongly references** its keys: as long as the Map lives, every key lives. That's wrong for data attached to objects you don't own the lifetime of — DOM nodes, for example. If a component renders ten thousand nodes and stores state on each in a Map, the Map keeps every removed node alive forever. That's a memory leak.

**WeakMap** and **WeakSet** fix this with *ephemeron* semantics: the collection holds its keys **weakly**. When the only references left to a key are from the weak collection itself, the key — and its entry — can be garbage-collected. No iteration, no \`size\`, no \`clear()\`: you can't observe entries that might vanish at any moment.

The rules:

- Keys must be **objects** (or symbols in some engines, but treat them as objects only). Primitives throw a TypeError.
- You still use \`get\`, \`set\`, \`has\`, \`delete\` — same API surface as Map for the operations that make sense.
- The **value** in a WeakMap entry is held strongly *as long as the key lives*. If the value references the key, that's fine — the pair is collected together.

Typical uses: metadata on DOM nodes or class instances you can't add fields to, and private-ish per-object state.`,
        ),
        {
          id: "weak-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "WeakMap: object keys only",
          source: `const meta = new WeakMap();
const nodeA = { id: "a" };
const nodeB = { id: "b" };

meta.set(nodeA, { clicks: 3 });
meta.set(nodeB, { clicks: 1 });

console.log("a clicks:", meta.get(nodeA).clicks);
console.log("has b:", meta.has(nodeB));

try {
  meta.set("not-an-object", 1);
} catch (err) {
  console.log("primitive key:", err.constructor.name);
}

// meta.size and meta.keys do not exist — entries can vanish anytime.`,
          output: ["a clicks: 3", "has b: true", "primitive key: TypeError"],
        },
        realCase(
          "weak-case",
          "The dashboard that ate a gigabyte",
          "A charting page kept per-node state — colors, expanded flags — in a `Map` keyed by the rendered DOM node.",
          "After an hour of filtering and re-rendering, the tab hit 1.2 GB and the machine swapped.",
          "Every filter created new nodes, but the Map still held the old ones as keys, so removed nodes could never be collected.",
          "The Map became a WeakMap keyed by the node. When a node leaves the DOM and nothing else references it, its entry is collected with it.",
        ),
        question(
          "q-weak-key",
          "weak-ephemeral",
          "What does `new WeakMap().set(\"user-1\", { role: \"admin\" })` do?",
          {
            throw: "Throws a TypeError — WeakMap keys must be objects",
            works: "Stores it fine, like a Map",
            string: "Stores \"user-1\" as a string key",
          },
          "throw",
          "Weak collections exist to attach data to objects' lifetimes. A primitive has no identity to collect, so it's rejected.",
          { kind: "predict" },
        ),
        question(
          "q-weak-loop",
          "weak-ephemeral",
          "Why can't you write `for (const [k, v] of weakMap)`?",
          {
            anygc: "Entries may be collected between iterations, so the spec gives weak collections no iteration or size at all",
            slow: "It would be too slow",
            private: "WeakMap is private data and can't be read in bulk",
          },
          "anygc",
          "The engine is free to drop entries whenever it collects garbage. Any enumeration would be a lie the moment it's read.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "weakref",
      title: "WeakRef and FinalizationRegistry",
      simpler:
        "A WeakRef is a note that says \"something was here\" without keeping it here. A FinalizationRegistry is a callback the engine calls later, when the thing is gone — like a forwarding address for recycled mail.",
      blocks: [
        text(
          "weakref-1",
          `Sometimes you need to *observe* collection rather than prevent it. Two tools exist, both **Baseline** (widely available in browsers and Node):

**WeakRef** wraps an object. \`ref.deref()\` returns the object if it's still alive, or \`undefined\` after collection. The catch: collection can happen **between any two turns of the event loop**, so you must \`deref()\` and use the result immediately — never cache it and assume it stays.

**FinalizationRegistry** lets you register a cleanup callback for an object:

\`\`\`js
const registry = new FinalizationRegistry((heldValue) => {
  releaseResource(heldValue);
});
registry.register(target, heldValue);
\`\`\`

When \`target\` is collected, the callback fires with \`heldValue\` — later, on an arbitrary schedule, possibly never if the page closes first. The held value **must not reference the target**, or the pair keeps itself alive. And the callback runs in its own turn: don't resurrect objects or touch the DOM blindly.

The real use is releasing things JavaScript can't see — file handles, GPU buffers, native resources — not bookkeeping you could do yourself.`,
        ),
        {
          id: "weakref-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "deref() while the target is alive",
          source: `let target = { id: "session" };
const ref = new WeakRef(target);

console.log("alive:", ref.deref() === target);

// While target is still referenced here, deref returns the object.
target = null;
// After collection (timing is not guaranteed), deref() returns undefined.
console.log("typeof deref:", typeof ref.deref());`,
          output: ["alive: true", "typeof deref: object"],
        },
        question(
          "q-deref",
          "weakref-cleanup",
          "Why shouldn't you do `const obj = ref.deref(); setTimeout(() => use(obj), 1000)`?",
          {
            timing: "deref only protects the object during the current turn; the engine may collect it before the timeout fires",
            slow: "deref is slow and times out",
            private: ["WeakRef objects are private", "weakref-keeps-alive"],
          },
          "timing",
          "A WeakRef never keeps its target alive. Holding the deref() result is a strong reference, but only until you drop it — and the timing of collection is deliberately unpredictable.",
          { kind: "find-bug", difficulty: 3 },
        ),
        question(
          "q-registry",
          "weakref-cleanup",
          "In `registry.register(target, target.data)`, what goes wrong if `heldValue` contains a reference back to `target`?",
          {
            leak: "The held value keeps the target alive, so the pair is never collected and the callback never runs",
            early: "The callback fires immediately",
            dup: "The target gets registered twice",
          },
          "leak",
          "FinalizationRegistry holds heldValue strongly. If it points back to the target, nothing is ever collectable — a leak you built on purpose.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "set-methods",
      title: "Set methods: union, intersection, difference",
      simpler:
        "Instead of comparing guest lists by hand, you hand both lists to a machine that prints the union, the overlap, or the guests only on one list. It hands back a new list and leaves yours alone.",
      blocks: [
        text(
          "set-methods-1",
          `Doing set math with loops is error-prone, so **ES2025** added methods to \`Set.prototype\`. Each takes another Set (or any set-like object) and returns a **new Set** — the original is never mutated, so calls chain:

- \`union(other)\` — members of either
- \`intersection(other)\` — members of both
- \`difference(other)\` — members of this, not the other
- \`symmetricDifference(other)\` — members of exactly one
- \`isSubsetOf(other)\`, \`isSupersetOf(other)\`, \`isDisjointFrom(other)\` — boolean checks

These are new enough that you should check **Baseline** before relying on them in a product that supports older browsers; in Node they need a recent version (Node 22+ has them). When support is a question, the old loop still works — these are convenience, not capability.`,
        ),
        {
          id: "set-methods-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Set math without loops",
          source: `const a = new Set([1, 2, 3]);
const b = new Set([3, 4]);

console.log("union:", [...a.union(b)].join(","));
console.log("intersection:", [...a.intersection(b)].join(","));
console.log("difference:", [...a.difference(b)].join(","));
console.log("symdiff:", [...a.symmetricDifference(b)].join(","));
console.log("a subset of union:", a.isSubsetOf(a.union(b)));
console.log("a unchanged:", [...a].join(","));`,
          output: [
            "union: 1,2,3,4",
            "intersection: 3",
            "difference: 1,2",
            "symdiff: 1,2,4",
            "a subset of union: true",
            "a unchanged: 1,2,3",
          ],
        },
        question(
          "q-union-mutate",
          "set-methods-es2025",
          "What does this print?",
          {
            newset: "2 1,2,3 — union returns a new Set",
            mutate: "3 1,2,3 — a absorbed the new members",
            same: "2 1,2 — union returns the original",
          },
          "newset",
          "Every set method returns a new Set; the receiver is only read.",
          {
            kind: "predict",
            code: `const a = new Set([1, 2]);
const b = a.union([2, 3]);
console.log(a.size, [...b].join(","));`,
          },
        ),
        question(
          "q-baseline",
          "set-methods-es2025",
          "A teammate wants to use `Set.prototype.intersection` in a page that must run on slightly older browsers. What's the right move?",
          {
            check: "Check Baseline/browser support first, and keep a loop-based fallback or avoid the method where support is missing",
            always: "It works everywhere — Set methods are part of ES5",
            node: "It only works in Node, never browsers",
          },
          "check",
          "Set methods are an ES2025 addition. Engines shipped them through 2024, but coverage isn't universal — verify before shipping.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "choosing",
      title: "Choosing and common mistakes",
      simpler:
        "Use an object for a thing's fixed properties, a Map for a dictionary you grow and shrink, a Set for membership, and a weak collection when the keys' lifetime belongs to someone else.",
      blocks: [
        text(
          "choosing-1",
          `A quick decision guide:

- **Object**: a fixed shape you read by name — a config, a DTO, \`user.name\`. JSON-serializable, cheap, familiar.
- **Map**: a dictionary that grows and shrinks at runtime, needs \`size\`, non-string keys, or guaranteed insertion order.
- **Set**: membership tests and deduplication.
- **WeakMap/WeakSet**: data whose lifetime should match an object you don't control — DOM nodes, third-party instances.
- **Array**: ordered lists you index or search; \`includes\` is fine for small lists, but for repeated membership on big data, build a Set once.

Common traps:

**Rebuilding a Set inside a loop.** \`items.filter((x) => !seen.has(x))\` is fine; creating \`new Set(items)\` on every iteration is quadratic. Build it once.

**Expecting a WeakMap entry to persist.** If the only strong reference to a key is yours, it can be collected between turns — that's the feature, but it surprises people who cache lookups.

**Serializing a Map or Set with JSON.stringify.** You get \`{}\`. Convert with \`Object.fromEntries(map)\` or \`[...set]\` first.`,
        ),
        compare(
          "choosing-compare",
          `// dictionary that grows at runtime
const cache = {};
cache[key] = value;
if (cache[key]) hit();
for (const k in cache) scan(k);`,
          `const cache = new Map();
cache.set(key, value);
if (cache.has(key)) hit();
for (const k of cache.keys()) scan(k);`,
          "On the left, keys are stringified, inherited names like \"constructor\" read as truthy, integer-like keys reorder, and there is no size. On the right, any key type works, has() is exact, and iteration is insertion-ordered.",
        ),
        question(
          "q-pick",
          "object-limits",
          "You need fast \"have I seen this id?\" checks while streaming 100k events. What's the best structure?",
          {
            set: "A Set you add ids to as they arrive",
            array: "An array you check with includes()",
            object: "An object keyed by the id",
          },
          "set",
          "Set.has is roughly constant time. includes() on an array scans every element — 100k events would be quadratic.",
        ),
        realCase(
          "choosing-case",
          "The filter that checked the same list twice",
          "An admin page filtered audit events twice: once to drop duplicates and once per render to check membership, each time doing `list.includes(id)`.",
          "With 40k events the page froze for seconds on every filter change.",
          "includes() scans the whole array, and it ran inside nested loops — quadratic work on every render.",
          "Duplicates are removed once with `new Set(events.map((e) => e.id))`, and membership checks go through a Set built alongside the list.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Map for runtime dictionaries: non-string keys, frequent add/delete, guaranteed order, or a size you need",
      "Set for deduplication and repeated membership checks",
      "WeakMap/WeakSet for metadata whose lifetime should match an object you don't own",
      "Set methods (union, intersection, difference) for set math on modern targets",
    ],
    avoid: [
      "Plain objects as general-purpose dictionaries — keys stringify and inherited names bite",
      "Arrays with includes() for membership checks on large or repeated data",
      "WeakRef/FinalizationRegistry for ordinary bookkeeping; timing is unpredictable",
      "Set methods without a Baseline check when older browsers are in scope",
    ],
  },

  explain: {
    prompt: "When should you use a Map instead of a plain object, when does a Set beat an array for membership, and what do weak collections actually guarantee?",
    modelAnswer:
      "A Map is the right dictionary when keys aren't strings, when I add and delete often, when I need size, or when insertion order must be guaranteed — plain objects stringify keys, reorder integer-like ones, and inherit names like constructor that break truthiness checks. A Set beats an array for membership because has is roughly constant time while includes scans; it also dedupes for free under SameValueZero. WeakMap and WeakSet hold their keys weakly, so entries are collected with the key — that's how you attach data to DOM nodes without leaking them, at the cost of no iteration, no size, and object-only keys. WeakRef and FinalizationRegistry only observe collection, with unpredictable timing, so they're for releasing resources JavaScript can't see. ES2025 set methods like union and intersection return new Sets without mutating, but they're new enough to need a Baseline check.",
  },

  reviewQuestions: [
    reviewQuestion("r-any-key", "map-any-key", "Which can be a Map key?", { str: "Only strings", any: "Anything — numbers, objects, even NaN", sym: "Only symbols" }, "any", "Map keys can be any value, compared with SameValueZero."),
    reviewQuestion("r-has", "map-any-key", "A Map stores a key with value undefined. How do you detect the key exists?", { get: "get() !== undefined", has: "has(key)", size: "size > 0" }, "has", "get returns undefined for missing keys too; only has() is exact."),
    reviewQuestion("r-weak", "weak-ephemeral", "Why use a WeakMap instead of a Map for per-DOM-node state?", { fast: "It's faster", gc: "The Map would keep removed nodes alive forever; the WeakMap lets them be collected with their entries", small: "It uses less memory per entry" }, "gc", "A Map strongly references its keys — a leak when keys are disposable objects."),
    reviewQuestion("r-set", "set-unique", "new Set([1, \"1\", NaN, NaN]).size is?", { two: "2", three: "3", four: "4" }, "three", "1 and \"1\" differ, the second NaN is a duplicate: members are 1, \"1\", NaN."),
    reviewQuestion("r-union", "set-methods-es2025", "What does a.union(b) do to a?", { mut: "Adds b's members to a", newset: "Returns a new Set; a is unchanged", err: "Throws — Sets can't combine" }, "newset", "Set methods are non-mutating and chainable."),
    reviewQuestion("r-order", "object-limits", "An object has keys set in order \"b\", \"10\", \"2\", \"a\". What order does for...in yield?", { ins: "b,10,2,a", num: "2,10,b,a", alpha: "a,b,2,10" }, "num", "Integer-like keys iterate first in numeric order; Map keeps pure insertion order."),
  ],

  summary: [
    "Map: any key type, SameValueZero, insertion order, real size, has() for exact checks",
    "Plain objects stringify keys and reorder integer-like ones — weak as dictionaries",
    "Set stores each value once; has() beats includes() for membership",
    "WeakMap/WeakSet don't keep keys alive and can't be iterated",
    "WeakRef/FinalizationRegistry observe collection; timing is unpredictable",
    "ES2025 Set methods return new Sets; check Baseline for browser support",
  ],

  sources: [
    { label: "MDN: Map", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map" },
    { label: "MDN: Set", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set" },
    { label: "MDN: WeakMap and WeakSet", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Keyed_collections" },
    { label: "MDN: WeakRef", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakRef" },
    { label: "MDN: FinalizationRegistry", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/FinalizationRegistry" },
    { label: "MDN: Set methods (union, intersection…)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set" },
    { label: "TC39: Set methods proposal", url: "https://github.com/tc39/proposal-set-methods" },
    { label: "web.dev: Baseline", url: "https://web.dev/baseline" },
  ],
};
