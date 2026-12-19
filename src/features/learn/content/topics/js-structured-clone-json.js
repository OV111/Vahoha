// Same shape as react-code-splitting.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "js-structured-clone-json",
  title: "JSON and structuredClone",
  mystery: "The settings object was copied with JSON.parse(JSON.stringify(settings)) — and every Date became a string, every undefined key vanished, and a Map turned into {}. The 'copy' looked right until the code read it. What should have been used instead?",
  minutes: 30,
  lang: "js",
  requires: ["js-data-types"],

  shortAnswer:
    "JSON.stringify/parse converts to text and back, but only knows objects, arrays, strings, numbers, booleans and null — Dates become strings, undefined and functions vanish, Maps and Sets become {}. structuredClone() makes a real deep copy in memory: Dates stay Dates, Maps stay Maps, cycles are handled. Use JSON for storage and transport, structuredClone for in-memory copies.",

  ideas: [
    { id: "json-lossy", text: "JSON only round-trips plain data: Dates→strings, undefined/functions/symbols dropped, Maps/Sets→{}" },
    { id: "json-strings", text: "JSON.stringify produces text; toJSON() customizes it, and a replacer or reviver can transform values" },
    { id: "clone-faithful", text: "structuredClone deep-copies real values: Date, Map, Set, ArrayBuffer, typed arrays, cycles — but not functions or DOM nodes" },
    { id: "clone-vs-assign", text: "Assignment copies references; structuredClone copies the whole graph so mutations don't leak between copies" },
    { id: "when-each", text: "JSON for storage/transport (text), structuredClone for in-memory copies; pick by what the data must become" },
  ],

  misconceptions: [
    {
      id: "json-deep-copy",
      belief: "JSON.parse(JSON.stringify(x)) makes a faithful deep copy",
      correction: "It only preserves JSON-shaped data. Dates become strings, undefined keys disappear, Maps and Sets become {}, and NaN/Infinity become null.",
    },
    {
      id: "clone-everything",
      belief: "structuredClone can copy anything, including functions and DOM nodes",
      correction: "It throws DataCloneError on functions, DOM nodes and some host objects. It's for data, not behavior.",
    },
    {
      id: "assign-copies",
      belief: "const copy = obj copies the object",
      correction: "It copies the reference. copy === obj — mutating one mutates the other. Deep copies need structuredClone or manual recursion.",
    },
    {
      id: "json-keeps-keys",
      belief: "JSON keeps every key, including ones with undefined values",
      correction: "undefined values, functions and symbols are dropped entirely — the key disappears, not just the value.",
    },
  ],

  sections: [
    {
      id: "json-lossy",
      title: "What JSON actually keeps",
      simpler:
        "JSON is a shipping crate, not a photocopier. It flattens everything into text that survives a trip — but only the shapes it knows how to label. Anything else gets repacked as something simpler, or left on the dock.",
      blocks: [
        text(
          "json-lossy-1",
          `\`JSON.stringify(value)\` produces a **string**; \`JSON.parse(text)\` turns it back. That's why people reach for \`JSON.parse(JSON.stringify(x))\` as a quick deep copy. It works — until the data isn't plain.

The JSON data model is deliberately small: objects, arrays, strings, numbers, booleans, null. Everything else is converted or lost:

- \`Date\` → an ISO **string** (no way back to a Date on parse)
- \`undefined\`, functions, symbols → **dropped**: object keys vanish, array slots become \`null\`
- \`Map\`, \`Set\`, \`RegExp\`, typed arrays → \`{}\` or mangled shapes
- \`NaN\`, \`Infinity\`, \`-Infinity\` → \`null\`
- **Circular references** → \`TypeError: Converting circular structure to JSON\`
- BigInt → throws

JSON is perfect for its real job — text you can store, send over HTTP, or put in localStorage. It's just the wrong tool when the copy must stay a faithful in-memory object.`,
        ),
        {
          id: "json-lossy-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The round trip loses types",
          source: `const settings = {
  theme: "dark",
  volume: 0,
  muted: undefined,
  updated: new Date("2026-01-01"),
  tags: new Set(["a", "b"]),
  scores: [NaN, Infinity],
};

const copy = JSON.parse(JSON.stringify(settings));
console.log("theme:", copy.theme);
console.log("muted key exists:", "muted" in copy);
console.log("updated type:", typeof copy.updated);
console.log("tags:", JSON.stringify(copy.tags));
console.log("scores:", copy.scores.join(","));`,
          output: [
            "theme: dark",
            "muted key exists: false",
            "updated type: string",
            "tags: {}",
            "scores: ,",
          ],
        },
        question(
          "q-date",
          "json-lossy",
          "What does `JSON.parse(JSON.stringify({ d: new Date(0) })).d` give you?",
          {
            str: "A string like \"1970-01-01T00:00:00.000Z\", not a Date",
            date: "A Date object — JSON preserves types",
            num: "A number — the timestamp",
          },
          "str",
          "JSON has no Date type. It serializes via toJSON() to an ISO string, and parse gives back a plain string.",
          { kind: "predict" },
        ),
        question(
          "q-undef",
          "json-lossy",
          "`JSON.stringify({ a: undefined, b: () => 1, c: [undefined, 1] })` produces?",
          {
            keys: '{"c":[null,1]} — undefined keys drop, array slots become null',
            same: '{"a":null,"b":null,"c":[null,1]} — everything becomes null',
            err: "It throws on functions",
          },
          "keys",
          "Object properties with undefined/function/symbol values are omitted entirely; in arrays the slot becomes null.",
          { difficulty: 2 },
        ),
        realCase(
          "json-case",
          "The report that lost its dates",
          "An analytics export copied job results with `JSON.parse(JSON.stringify(results))` before aggregating them.",
          "Every 'group by day' produced one giant 'Invalid Date' bucket.",
          "The copy turned Date objects into strings; the grouping code called getDate() on what was now a string.",
          "The copy now uses structuredClone, so Dates survive as Dates — or the code parses the strings back explicitly if JSON was truly needed.",
        ),
      ],
    },
    {
      id: "json-power",
      title: "JSON's power features",
      simpler:
        "JSON.stringify isn't just 'to text'. You can hand it a guest list — a replacer — that decides what gets packed, and a name tag — toJSON — that says how a special object should pack itself.",
      blocks: [
        text(
          "json-power-1",
          `Two escape hatches make JSON more capable:

**\`toJSON()\`** — if an object (or Date, which has one built in) defines \`toJSON(key)\`, stringify calls it and serializes the result instead. Custom classes use it to control their wire shape.

**The replacer** — \`JSON.stringify(value, replacer)\` where replacer is a function \`(key, value) => newValue\` called for every property, top-down. Return \`undefined\` to drop a key. A common use: stripping secrets or converting types on the way out.

**The reviver** — \`JSON.parse(text, reviver)\` runs \`(key, value) => newValue\` bottom-up on every parsed value. This is how you *rebuild* types JSON can't represent: detect ISO-date strings and return \`new Date(value)\`, revive \`"__type": "map"\` markers into Maps.

\`\`\`js
const json = JSON.stringify({ when: new Date(0) });
const back = JSON.parse(json, (k, v) =>
  typeof v === "string" && /^\\d{4}-\\d{2}-\\d{2}T/.test(v) ? new Date(v) : v
);
back.when instanceof Date; // true
\`\`\`\n\nNone of this changes the core limitation: JSON is text. If the data never leaves the process, you're paying serialize+parse cost for nothing — that's what structuredClone is for.`,
        ),
        {
          id: "json-power-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A replacer strips a secret before stringify",
          source: `const user = { name: "Ada", password: "hunter2", role: "admin" };

const safe = JSON.stringify(user, (key, value) =>
  key === "password" ? undefined : value
);

const parsed = JSON.parse(safe);
console.log("keys:", Object.keys(parsed).join(","));
console.log("has password:", "password" in parsed);`,
          output: ['keys: name,role', "has password: false"],
        },
        question(
          "q-reviver",
          "json-strings",
          "JSON has no Date type. How do teams usually get Date objects back after parse?",
          {
            reviver: "A reviver function in JSON.parse that detects date-shaped strings and returns new Date(v)",
            auto: "parse revives them automatically",
            tojson: "They store timestamps as numbers instead",
          },
          "reviver",
          "The reviver runs on every value bottom-up; matching ISO strings and wrapping them in Date rebuilds the type JSON can't carry.",
        ),
        question(
          "q-replacer",
          "json-strings",
          "What does the replacer function in JSON.stringify do?",
          {
            visit: "Runs top-down on every key/value; returning undefined drops that property",
            bottom: "Runs bottom-up like a reviver",
            format: "Only controls whitespace",
          },
          "visit",
          "The replacer is stringify's filter/transform hook — it's how you strip fields or reshape values before they hit the text.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "clone",
      title: "structuredClone — the real deep copy",
      simpler:
        "structuredClone is a fax machine for objects: it reproduces the whole thing faithfully — photos, dates stamped correctly, even if a page references an earlier page — but it can't copy things that aren't data, like instructions or furniture.",
      blocks: [
        text(
          "clone-1",
          `\`structuredClone(value)\` (Baseline since 2022, Node 17+) creates a **deep copy in memory** — no text, no serialization. What's preserved that JSON loses:

- \`Date\` stays a Date, \`RegExp\` a RegExp
- \`Map\`, \`Set\`, typed arrays, \`ArrayBuffer\`, \`DataView\` survive intact
- \`undefined\` survives (as a value — object keys with undefined are kept)
- **Circular references** clone correctly: the cycle is preserved in the copy
- Shared references stay shared — if two keys point at the same object, the copy's keys point at the same copied object

What it **can't** copy — it throws \`DataCloneError\`: functions, DOM nodes, class instances with behavior (only own enumerable properties... actually class instances lose their prototype — they clone as plain objects), symbols as values are dropped, and host objects like \`window\`.

Use it for: duplicating state before mutating (the classic \`setState(structuredClone(prev))\`... though for React, immutable updates are better), snapshotting config, cloning API payloads before caching.`,
        ),
        {
          id: "clone-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Types survive; the copy is independent",
          source: `const original = {
  when: new Date("2026-06-01"),
  tags: new Set(["x"]),
  meta: { nested: { count: 1 } },
};
original.self = original; // circular

const copy = structuredClone(original);

console.log("date is Date:", copy.when instanceof Date);
console.log("set is Set:", copy.tags instanceof Set);
console.log("cycle kept:", copy.self === copy);
console.log("independent:", copy.meta !== original.meta);

copy.meta.nested.count = 99;
console.log("original untouched:", original.meta.nested.count);`,
          output: [
            "date is Date: true",
            "set is Set: true",
            "cycle kept: true",
            "independent: true",
            "original untouched: 1",
          ],
        },
        question(
          "q-clone-date",
          "clone-faithful",
          "What happens to a Date inside structuredClone?",
          {
            date: "It stays a Date object — structuredClone preserves types, unlike JSON",
            str: "It becomes an ISO string, like JSON",
            err: "It throws DataCloneError",
          },
          "date",
          "structuredClone uses the structured clone algorithm, which knows how to copy platform types like Date, Map and Set.",
          { kind: "predict" },
        ),
        question(
          "q-clone-fn",
          "clone-faithful",
          "Why does `structuredClone({ fn: () => 1 })` throw?",
          {
            data: "Functions aren't data — they can't be serialized into a faithful copy, so the algorithm fails with DataCloneError",
            strict: "The object isn't frozen",
            size: "The function is too big",
          },
          "data",
          "structuredClone copies data, not behavior. Functions, DOM nodes and host objects are outside what it can reproduce.",
          { difficulty: 2 },
        ),
        realCase(
          "clone-case",
          "The undo stack that undid everything",
          "A canvas editor's undo pushed `JSON.parse(JSON.stringify(state))` snapshots onto a stack.",
          "After undo, images vanished, custom class instances broke, and 'empty' tool settings reappeared.",
          "JSON dropped the non-plain parts of the scene graph: typed arrays became {}, class instances lost their prototypes, undefined fields disappeared.",
          "Snapshots switched to structuredClone — types and prototypes survive, and the undo stack finally round-tripped faithfully.",
        ),
      ],
    },
    {
      id: "assign-vs-copy",
      title: "Assignment, shallow copy, deep copy",
      simpler:
        "Giving someone your house key isn't giving them a house — it's giving them access to the same house. A shallow copy hands over keys to the same rooms; only a deep copy builds a new house.",
      blocks: [
        text(
          "assign-1",
          `Three levels of 'copy' behave very differently:

- \`const b = a\` — **same object**. \`b === a\`. Mutating through either name changes the one object.
- \`const b = { ...a }\` or \`Object.assign({}, a)\` or \`a.slice()\` — **shallow copy**: new top level, but nested objects/arrays are still *shared references*. Change \`b.nested.x\` and \`a.nested.x\` changes too.
- \`structuredClone(a)\` — **deep copy**: every level duplicated; nothing shared.

The shallow-copy trap is the classic bug: \`const next = { ...state, user: { ...state.user, name } }\` copies correctly *only if you copy each level you touch*. Miss one level and you mutate shared state.

JSON's deep copy is the same idea with the type losses from before. structuredClone is the faithful version. There's also manual recursion for special cases (class instances, Maps needing custom handling), but reach for structuredClone first.`,
        ),
        {
          id: "assign-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Shallow copies still share nested objects",
          source: `const state = { user: { name: "Ada", prefs: { theme: "dark" } } };

const same = state;
const shallow = { ...state };
const deep = structuredClone(state);

shallow.user.prefs.theme = "light";
console.log("after shallow edit:");
console.log("  original theme:", state.user.prefs.theme);

deep.user.prefs.theme = "blue";
console.log("  original still:", state.user.prefs.theme);
console.log("  deep theme:", deep.user.prefs.theme);
console.log("same === state:", same === state);`,
          output: [
            "after shallow edit:",
            "  original theme: light",
            "  original still: light",
            "  deep theme: blue",
            "same === state: true",
          ],
        },
        question(
          "q-shallow",
          "clone-vs-assign",
          "`const copy = { ...original }; copy.nested.x = 1` — what happens to original.nested.x?",
          {
            leak: "It becomes 1 — the shallow copy shares nested objects with the original",
            safe: "Nothing — the spread copied everything deeply",
            err: "It throws — nested objects can't be copied",
          },
          "leak",
          "Spread copies only the top level. nested is the same object reference in both, so editing through either path hits the same memory.",
          { kind: "predict", difficulty: 2 },
        ),
        compare(
          "assign-compare",
          `const snapshot = JSON.parse(JSON.stringify(state));
// Dates→strings, Maps→{}, undefined keys gone, throws on cycles`,
          `const snapshot = structuredClone(state);
// Dates stay Dates, Maps stay Maps, cycles preserved, throws only on functions/DOM`,
          "Both deep-copy, but JSON round-trips through text and loses every non-plain type. structuredClone copies the object graph directly — faithful for data, in memory, no parse cost.",
        ),
      ],
    },
    {
      id: "choose",
      title: "Choosing between them",
      simpler:
        "Ask what the data must become. Text for a trip? JSON. A faithful twin still in memory? structuredClone. A new object sharing nothing? structuredClone or careful manual copying.",
      blocks: [
        text(
          "choose-1",
          `The decision is about the **destination**, not the syntax:

- **JSON.stringify/parse** when data must become *text*: localStorage, request/response bodies, config files, caching to disk, postMessage payloads you control. Accept the type losses or handle them with toJSON/reviver.
- **structuredClone** when data must stay *objects in memory*: duplicating state before mutation, snapshotting for undo, cloning API payloads before caching, isolating a worker's copy of data.
- **Shallow copies** ({ ...obj }, slice, Object.assign) when you only replace top-level fields and never mutate nested ones — the React state pattern.
- **Manual recursion / libraries** (lodash cloneDeep and friends) when you need custom handling structuredClone can't do — class instances keeping prototypes, functions stripped selectively, partial deep copies.

Performance note: structuredClone is generally faster than JSON round-trip for large objects (no text encoding), but both are O(size of graph). For hot paths, immutable update patterns beat copying entirely.`,
        ),
        question(
          "q-choose",
          "when-each",
          "You fetch config from an API, want to mutate it locally, and also persist edits to localStorage. Which tools?",
          {
            both: "structuredClone for the working copy (keeps types), JSON.stringify only when writing to localStorage",
            json: "JSON round-trip for both — it's the same data",
            spread: "{ ...config } for everything",
          },
          "both",
          "In-memory work wants faithful types (structuredClone); storage wants text (JSON.stringify). They're not interchangeable — each does its own job.",
        ),
        question(
          "q-postmessage",
          "when-each",
          "postMessage between windows/workers uses which mechanism under the hood?",
          {
            structured: "The structured clone algorithm — same as structuredClone()",
            json: "JSON.stringify",
            ref: "Object references are shared directly",
          },
          "structured",
          "The platform's structured clone algorithm is exactly what structuredClone() exposes — that's why postMessage can send Maps, Dates and ArrayBuffers between contexts.",
          { difficulty: 3 },
        ),
        realCase(
          "choose-case",
          "The cache that returned live objects",
          "A service cached API responses and handed out the stored object directly: `return cache[key]`.",
          "Callers mutated the 'fetched' data — prices, filters — and every later request saw the mutated version.",
          "The cache stored references, not copies; there was no isolation between the cache and its consumers.",
          "The cache now stores structuredClone snapshots and returns clones to callers, so mutations never reach the stored original — or the API layer returns fresh parses per call.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "JSON for anything that must become text: storage, HTTP bodies, files, messages you serialize yourself",
      "JSON.parse reviver / toJSON when you must preserve types JSON can't carry (Dates, custom classes)",
      "structuredClone for faithful in-memory deep copies: state snapshots, undo, cache isolation",
      "Shallow copies ({ ...obj }) for top-level-only updates, the React state pattern",
    ],
    avoid: [
      "JSON.parse(JSON.stringify(x)) as a deep copy when x has Dates, Maps, Sets, undefined or cycles",
      "structuredClone on objects containing functions or DOM nodes — it throws DataCloneError",
      "Assignment (=) or spread when you need isolation past the top level",
      "Deep-copying on hot paths when immutable updates would avoid the copy entirely",
    ],
  },

  explain: {
    prompt: "When is JSON.parse(JSON.stringify(x)) an acceptable copy, when does it break, and what does structuredClone do differently?",
    modelAnswer:
      "JSON round-trip is acceptable only when the data is plain JSON-shaped: objects, arrays, strings, numbers, booleans, null. It breaks on Dates which become strings, undefined and functions which drop keys entirely, Maps and Sets which become {}, NaN and Infinity which become null, BigInt which throws, and circular references which throw outright. structuredClone uses the structured clone algorithm instead of text: it preserves Date, RegExp, Map, Set, typed arrays and ArrayBuffers, keeps undefined, handles cycles, and keeps shared references shared — but it throws DataCloneError on functions, DOM nodes and host objects. So JSON is for data that must become text — storage, transport, files — while structuredClone is for faithful in-memory copies. For shallow top-level copies, spread is enough and cheaper.",
  },

  reviewQuestions: [
    reviewQuestion("r-lossy", "json-lossy", "JSON.stringify({ d: new Date() }) gives?", { str: "An ISO string — JSON has no Date type", date: "A Date", err: "It throws" }, "str", "Dates serialize via toJSON to strings; parse returns a string."),
    reviewQuestion("r-map", "json-lossy", "What does a Map become after a JSON round trip?", { map: "Still a Map", empty: "{} — Maps aren't JSON data", arr: "An array of entries" }, "empty", "JSON only knows plain objects/arrays/primitives."),
    reviewQuestion("r-clone", "clone-faithful", "structuredClone preserves which of these?", { date: "Date objects stay Dates", fn: "Functions are copied too", dom: "DOM nodes clone fine" }, "date", "It copies data types faithfully; functions and DOM nodes throw DataCloneError."),
    reviewQuestion("r-shallow", "clone-vs-assign", "const c = { ...o }; c.nested.x = 1 affects o.nested.x because?", { shared: "Spread copies only the top level; nested is still a shared reference", deep: "Spread is always deep", freeze: "o was frozen" }, "shared", "Shallow copies share everything below the first level."),
    reviewQuestion("r-reviver", "json-strings", "How do you get Date objects back from JSON.parse?", { reviver: "A reviver function that wraps date-shaped strings in new Date()", auto: "Automatically — parse knows dates", tojson: "Define toJSON on String" }, "reviver", "The reviver hook rebuilds types JSON can't represent."),
    reviewQuestion("r-choose", "when-each", "postMessage between a page and a worker uses?", { json: "JSON.stringify under the hood", clone: "The structured clone algorithm — same as structuredClone()", ref: "Shared references" }, "clone", "That's why postMessage can send Maps, Dates and ArrayBuffers."),
  ],

  summary: [
    "JSON keeps only plain data: Dates→strings, undefined/functions dropped, Maps/Sets→{}, NaN/Infinity→null, cycles throw",
    "toJSON and the replacer/reviver hooks customize JSON's shape — but it's still text",
    "structuredClone deep-copies faithfully: Date, Map, Set, typed arrays, cycles, shared refs",
    "structuredClone throws on functions and DOM nodes — it's for data, not behavior",
    "Assignment shares, spread shares nested levels, structuredClone isolates the whole graph",
    "JSON for text/storage/transport; structuredClone for in-memory copies",
  ],

  sources: [
    { label: "MDN: JSON.stringify()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify" },
    { label: "MDN: JSON.parse()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse" },
    { label: "MDN: structuredClone()", url: "https://developer.mozilla.org/en-US/docs/Web/API/structuredClone" },
    { label: "MDN: Structured clone algorithm", url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm" },
    { label: "javascript.info: JSON methods", url: "https://javascript.info/json" },
  ],
};
