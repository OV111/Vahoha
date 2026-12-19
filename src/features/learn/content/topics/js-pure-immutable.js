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
  topicId: "js-pure-immutable",
  title: "Pure functions and immutability",
  mystery:
    "Two functions receive the same cart object. One returns a new cart and the old one is untouched; the other edits the cart in place and a 'saved' snapshot silently changes. Same input, different world — which one is lying to you?",
  minutes: 25,
  lang: "js",
  requires: ["js-array-methods"],

  shortAnswer:
    "A pure function returns the same output for the same input and touches nothing outside itself — no mutation, no I/O, no hidden state. Immutability is the practice of never changing existing data: update by copying. Together they make code predictable, cacheable, and safe to share between renders and threads.",

  ideas: [
    { id: "pure-definition", text: "Pure = same input gives same output, and no observable side effects" },
    { id: "why-pure", text: "Purity buys predictability, testability, and safe caching/memoization" },
    { id: "immutability", text: "Update by copying, never by mutation — the old value stays intact" },
    { id: "copy-cost", text: "Structural sharing copies only what changed; deep copies are the expensive naive version" },
    { id: "ui-state", text: "Immutable state updates are what React and Redux rely on to detect change" },
  ],

  misconceptions: [
    {
      id: "pure-means-simple",
      belief: "Pure functions are just simple functions",
      correction: "Purity is about guarantees, not size. A 200-line reducer can be pure; a one-liner that mutates a global is not.",
    },
    {
      id: "const-is-immutable",
      belief: "const makes an object immutable",
      correction: "const only stops rebinding the variable. The object's properties still mutate freely — you need copies or freezing for real immutability.",
    },
    {
      id: "copy-everything",
      belief: "Immutability means deep-copying everything on every update",
      correction: "Naive deep copies are O(n) per update. Structural sharing copies only the changed path — that's how Redux stays fast.",
    },
    {
      id: "mutate-privately",
      belief: "Mutating a local object inside a function is fine since it's private",
      correction: "If the object came from outside (props, state, a shared cache) mutation leaks. Purity means don't mutate anything you didn't create.",
    },
  ],

  sections: [
    {
      id: "pure",
      title: "What 'pure' actually guarantees",
      simpler:
        "A pure function is a coffee machine with fixed settings: same beans in, same cup out, and it never moves your furniture while brewing.",
      blocks: [
        text(
          "pure-1",
          `Two rules make a function pure:

1. **Deterministic** — same arguments, same return value, every time. No \`Date.now()\`, \`Math.random()\`, or reading variables that change.
2. **No side effects** — it doesn't mutate its inputs or anything reachable, doesn't do I/O, doesn't log to shared state.

Why care: pure functions are trivially testable (no setup), safely cacheable (memoize on inputs), parallelizable, and their bugs reproduce identically. React's render phase and Redux reducers demand purity — violations cause 'impossible' UI states.`,
        ),
        code(
          "pure-code",
          "js",
          true,
          `// impure: depends on outside state
let taxRate = 0.2;
const withTaxImpure = (price) => price * (1 + taxRate);

// pure: everything it needs arrives as an argument
const withTaxPure = (price, rate) => price * (1 + rate);

console.log(withTaxPure(100, 0.2));
console.log(withTaxPure(100, 0.2)); // same input, same output — always
taxRate = 0.5; // the impure one silently changes; the pure one can't
console.log(withTaxImpure(100), withTaxPure(100, 0.2));`,
          ["120", "120", "150 120"],
          "The pure function's result can't drift when the world changes",
        ),
        question(
          "pure-q",
          "pure-definition",
          "Which function is pure?",
          {
            a: "const double = (n) => n * 2",
            b: "const stamp = () => Date.now()",
            c: "const save = (u) => { db.write(u); return u; }",
          },
          "a",
          "double is deterministic and side-effect-free. stamp reads the clock (non-deterministic); save does I/O (side effect).",
        ),
      ],
    },
    {
      id: "immutability",
      title: "Immutability: the old value never dies",
      simpler:
        "Instead of editing the document, you photocopy the page, change the copy, and file it. The original stays as evidence — which is exactly what undo, diffing, and change detection need.",
      blocks: [
        text(
          "immut-1",
          `Mutation destroys information: once you change \`user.name\`, nothing remembers it was 'Ann'. Immutability keeps every version alive — each update produces a **new** object, and old references still see old data.

In JS you get this for free on the read side: \`map\`, \`filter\`, \`reduce\`, spread, and \`toSorted()/toReversed()\` all return new arrays/objects. The trap is the mutating methods — \`push\`, \`splice\`, \`sort\`, direct property assignment — which edit in place.

Rule of thumb: treat state as read-only. To change it, build the next version.`,
        ),
        compare(
          "immut-compare",
          `const cart = { items: ["a"], total: 10 };
cart.items.push("b");       // mutates the array
cart.total += 5;            // mutates the object
// anything holding 'cart' sees the change — including 'saved' snapshots`,
          `const cart = { items: ["a"], total: 10 };
const next = {
  ...cart,
  items: [...cart.items, "b"],
  total: cart.total + 5,
};
// cart is untouched; next is the new version`,
          "Spread creates a shallow copy — enough for top-level changes; nested objects still need their own copies along the changed path.",
        ),
        code(
          "immut-code",
          "js",
          true,
          `const state = { user: { name: "Ann", tags: ["a"] } };

// shallow copy is NOT enough for nested changes
const bad = { ...state };
bad.user.name = "Bo"; // oops — bad.user IS state.user

// copy along the changed path instead
const good = {
  ...state,
  user: { ...state.user, name: "Bo" },
};
console.log(state.user.name); // still Ann
console.log(good.user.name);  // Bo`,
          ["Ann", "Bo"],
          "Each level you touch gets its own copy — untouched branches are shared, not cloned",
        ),
        question(
          "immut-q",
          "immutability",
          "const next = { ...cart, items: cart.items.concat(\"b\") } — is cart.items mutated?",
          {
            no: "No — concat returns a new array; cart.items is untouched",
            yes: "Yes — spread copies are shallow so items is shared",
            maybe: "Depends on the JS engine",
          },
          "no",
          "concat creates a new array, so items points at fresh data. The shallow spread shares other untouched fields — which is fine because they weren't changed.",
        ),
      ],
    },
    {
      id: "structural-sharing",
      title: "Structural sharing: cheap immutability",
      simpler:
        "Like revising a book: you don't reprint every page — you swap chapter 4 and keep the rest. Structural sharing copies only the path to what changed.",
      blocks: [
        text(
          "sharing-1",
          `Naive immutability deep-copies the whole tree per update — O(n) every keystroke. **Structural sharing** copies only the objects on the path to the change; everything else is referenced, not cloned.

That's why Redux-style updates look like nested spreads: each level copies itself and points at the same children except the one that changed. Old and new state share almost all their structure — memory stays flat and change detection (\`prev === next\`) works at every level.

Libraries like Immer give you this ergonomically: you write mutating-looking code and it produces the immutable copy via proxies.`,
        ),
        code(
          "sharing-code",
          "js",
          true,
          `const tree = {
  a: { value: 1, child: { deep: "x" } },
  b: { value: 2, child: { deep: "y" } },
};

// change only tree.a.value — copy a and root, share b entirely
const next = {
  ...tree,
  a: { ...tree.a, value: 10 },
};

console.log(next.a.value);            // 10
console.log(next.b === tree.b);       // true — shared, not copied
console.log(tree.a.value);            // 1 — original intact`,
          ["10", "true", "1"],
          "b is the same object in both trees — zero cost for unchanged branches",
        ),
        realCase(
          "redux-mutation",
          "The selector that never updated",
          "A React app used Redux but a reducer did state.items.push(newItem) and returned state. Components subscribed to items never re-rendered.",
          "New items appeared in the store but the UI stayed stale until a full refresh.",
          "push mutated the existing array in place, so state.items kept the same reference. React-Redux compares references — same ref means 'no change'.",
          "Return a new array: state.items.concat(item) or [...state.items, item]. Reference changes, subscribers fire, UI updates.",
        ),
        question(
          "sharing-q",
          "copy-cost",
          "Why does { ...state, user: { ...state.user, name } } beat JSON.parse(JSON.stringify(state)) for updates?",
          {
            share: "It copies only the changed path and shares untouched branches",
            faster: "JSON is always slower, nothing else",
            safe: "Spread is safer against circular refs only",
          },
          "share",
          "Deep copies duplicate the entire tree per update; path-copying keeps memory flat and preserves reference equality for unchanged parts — which is what makes change detection work.",
        ),
      ],
    },
    {
      id: "ui-state",
      title: "Why React and Redux demand this",
      simpler:
            "React decides what to redraw by asking 'did this reference change?' Immutable updates give it a cheap, honest answer: new reference = changed, same reference = skip.",
      blocks: [
        text(
          "ui-1",
          `React re-renders when state **references** change (with Object.is comparison). If you mutate state in place, the reference is identical — React concludes nothing changed and skips the render. Your UI silently disagrees with your data.

The same rule powers time-travel debugging in Redux: because every state version is preserved, you can jump between them. Mutated state would make history a lie — all 'versions' would point at the same mutated object.

Practical patterns: reducer returns new state via spreads; React setState with new object/array; \`useImmer\` if you want mutating syntax with immutable results.`,
        ),
        question(
          "ui-q",
          "ui-state",
          "setItems(list => { list.push(item); return list; }) in React — what happens?",
          {
            skip: "React may skip the re-render — same array reference returned",
            render: "It always re-renders because state was set",
            crash: "It throws an error",
          },
          "skip",
          "push mutates the array in place; returning the same reference tells React nothing changed. Use [...list, item] or setItems(list => list.concat(item)).",
        ),
        realCase(
          "time-travel-lie",
          "The debugger that showed the future",
          "A team enabled Redux DevTools time-travel on a mutated-state app. Scrubbing backward showed 'old' states that already contained the newest data.",
          "Developers lost trust in the tool and reverted to console.log debugging.",
          "Reducers mutated state, so every history entry referenced the same mutated object — past and present collapsed into one.",
          "Rewrite reducers to return new state via spreads/Immer; only then does each history entry hold a distinct immutable snapshot.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Writing reducers, selectors, or any state update",
      "Deciding whether a helper may mutate its arguments",
      "Debugging 'state changed but UI didn't' React issues",
    ],
    avoid: [
      "Performance-critical numeric code where mutation is intentional and contained",
      "Framework internals — this is the pattern, not a library tutorial",
    ],
  },

  explain: {
    prompt: "Explain why Redux requires immutable updates and what breaks if a reducer mutates state.",
    modelAnswer:
      "Redux detects changes by reference: a reducer must return a new state object for subscribers to fire. Mutating state keeps the same reference, so React-Redux sees 'no change' and skips renders. Worse, time-travel debugging breaks because every history entry points at the same mutated object — past and present become identical.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-pure",
      "pure-definition",
      "Which makes a function impure?",
      {
        clock: "Reading Date.now() — non-deterministic",
        math: "Multiplying two arguments",
        return: "Returning a new object each call",
      },
      "clock",
      "Purity needs determinism AND no side effects; the clock breaks determinism.",
    ),
    reviewQuestion(
      "rq-const",
      "immutability",
      "const user = { name: 'A' }; user.name = 'B' — what happened?",
      {
        mutated: "The property mutated — const only blocks rebinding",
        error: "A TypeError was thrown",
        frozen: "The object was frozen automatically",
      },
      "mutated",
      "const prevents reassigning the variable, not mutating the object's contents.",
    ),
    reviewQuestion(
      "rq-nested",
      "immutability",
      "const next = { ...state, user: state.user }; next.user.name = 'Bo' — did state change?",
      {
        yes: "Yes — user is shared, so the mutation leaks into state",
        no: "No — the spread protected it",
        copy: "Only if user was frozen",
      },
      "yes",
      "Shallow spread shares nested objects; mutating next.user mutates state.user. Copy each level you touch.",
    ),
    reviewQuestion(
      "rq-sharing",
      "copy-cost",
      "Structural sharing means…",
      {
        path: "Only the path to a change is copied; untouched branches are shared by reference",
        deep: "Everything is deep-copied every update",
        freeze: "Objects are frozen to prevent mutation",
      },
      "path",
      "Path-copying keeps memory flat and preserves reference equality for unchanged parts.",
    ),
    reviewQuestion(
      "rq-react",
      "ui-state",
      "Why does mutating React state in place break re-rendering?",
      {
        ref: "React compares references — same reference means 'no change'",
        async: "Mutation is always asynchronous",
        strict: "React forbids all mutation syntactically",
      },
      "ref",
      "Object.is comparison on state references is React's change signal; in-place mutation keeps the reference identical.",
    ),
  ],

  summary: [
    "Pure = deterministic + no side effects; purity buys testability, caching, and predictability.",
    "const doesn't make objects immutable — mutation still works on properties.",
    "Update by copying along the changed path; share untouched branches (structural sharing).",
    "Shallow spread is not enough for nested changes — copy each level you touch.",
    "React/Redux detect change by reference — in-place mutation means stale UI and broken time-travel.",
    "Immer gives mutating syntax with immutable results via proxies.",
  ],

  sources: [
    { label: "MDN — Immutability in JavaScript", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Immutability" },
    { label: "Redux — Immutability docs", url: "https://redux.js.org/usage/structuring-reducers/prerequisite-concepts" },
    { label: "Immer — documentation", url: "https://immerjs.github.io/immer/" },
    { label: "React — State: a component's memory", url: "https://react.dev/learn/state-a-components-memory" },
    { label: "Eric Elliott — Pure functions", url: "https://medium.com/javascript-scene/master-the-javascript-interview-data-structures-algorithms-a9e786d8269c" },
    { label: "TC39 — change array by copy proposal", url: "https://github.com/tc39/proposal-change-array-by-copy" },
  ],
};
