// Same shape as react-state.js (learn_topics).
import { compare, jsx, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-memoization",
  title: "useMemo and useCallback",
  mystery: "The row was wrapped in memo, and its label prop never changed. Every keystroke still re-rendered all 200 rows. The prop did not change. What did?",
  minutes: 30,
  lang: "jsx",
  requires: ["react-rendering", "react-props"],

  shortAnswer:
    "By default a component renders whenever its parent renders. memo skips a render when its props are shallowly equal, but a new object, array or function is a new value on every render, so it fails. useMemo keeps a computed value and useCallback keeps a function between renders while their dependencies do not change. Memoization costs a comparison, so use it where renders are expensive and props are actually stable.",

  ideas: [
    { id: "default", text: "A child renders whenever its parent renders, unless its props are memoized as equal" },
    { id: "shallow", text: "memo compares props shallowly: a new object, array or function counts as a change" },
    { id: "stable", text: "useMemo and useCallback keep the same reference while their dependencies are unchanged" },
    { id: "cost", text: "Memoization costs a comparison and memory, so it pays only when the render is expensive" },
    { id: "hint", text: "useMemo is a performance hint React may drop, so never depend on it for correctness" },
  ],

  misconceptions: [
    {
      id: "deep-compare",
      belief: "memo compares props deeply, so an equal object is fine",
      correction: "The comparison is shallow. A nested object or an inline function is compared by reference, and a new one on each render is a change.",
    },
    {
      id: "always-faster",
      belief: "wrapping a component in memo always makes it faster",
      correction: "If its props change on every render, memo only adds a comparison and keeps the render. Measure before wrapping.",
    },
    {
      id: "cached-forever",
      belief: "useMemo computes the value once and keeps it forever",
      correction: "It is a cache with dependencies that React may discard. The value must be the same with or without it, or a missing dependency shows stale data.",
    },
  ],

  sections: [
    {
      id: "default",
      title: "Why the child renders",
      simpler:
        "When the manager walks through the room, everyone stands up, even those whose task did not change. memo is a note that says: if your task is the same, stay seated.",
      blocks: [
        text(
          "default-1",
          `By default, when a component renders, React renders its children too. The parent might have new data for one child, but React does not know which ones changed until they run:\n\n\`\`\`jsx\nfunction App() {\n  const [text, setText] = useState("");\n  return (\n    <div>\n      <input value={text} onChange={(e) => setText(e.target.value)} />\n      <ExpensiveList items={items} onPick={pick} />\n    </div>\n  );\n}\n\`\`\`\n\nEvery keystroke changes \`text\`, so App renders, so \`ExpensiveList\` renders. For 200 rows that each do real work, typing feels slow.\n\nRendering is not the same as changing the DOM: React still diffs the result. But calling every component and comparing the output still runs, and for a heavy list that is the cost.`,
        ),
        jsx(
          "default-code",
          "A search box re-renders a heavy list on every keystroke",
          `function Row({ label }) {
  return <li>{label}</li>;
}

function List({ items }) {
  return (
    <ul>
      {items.map((item) => (
        <Row key={item} label={item} />
      ))}
    </ul>
  );
}

function App() {
  const [text, setText] = useState("");
  const items = ["alpha", "beta", "gamma"];
  return (
    <div>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <List items={items} />
    </div>
  );
}`,
        ),
        question(
          "q-default",
          "default",
          "The parent re-renders but a child's props are the same. Does the child render?",
          {
            no: "No, React skips it",
            yes: "Yes, by default a child renders when its parent renders",
            only: "Only if it has state",
          },
          "yes",
          "memo is what lets React skip it, and only on a shallow-equal result.",
        ),
        question(
          "q-when",
          "default",
          "When is memo worth trying?",
          {
            cheap: "On every component, to be safe",
            heavy: "On a component that is expensive to render and often gets the same props",
            never: "Never, memo is always slower",
          },
          "heavy",
          "Measure: if the render is cheap, the comparison can cost more than it saves.",
        ),
      ],
    },
    {
      id: "shallow",
      title: "memo compares references",
      simpler:
        "Two parcels look identical, but they are different boxes. The guard checks the label on the box, not what is inside. A new box is always a new delivery.",
      blocks: [
        text(
          "shallow-1",
          `\`memo\` compares each prop with \`Object.is\`. Strings and numbers compare by value; objects, arrays and functions compare by **reference**.\n\n\`\`\`jsx\nconst Row = memo(function Row({ item, onPick }) {\n  return <li onClick={() => onPick(item.id)}>{item.name}</li>;\n});\n\n<Row item={{ id: 1, name: "Ada" }} onPick={(id) => pick(id)} />\n\`\`\`\n\nBoth props are new on every parent render: the object literal and the arrow function. memo compares, sees two new references, and renders the row anyway.\n\nTo make memo pay off, the props must be stable:\n\n- pass a primitive, or the same object from state;\n- wrap a callback in \`useCallback\`;\n- compute a derived object with \`useMemo\`.\n\nThe mystery is this: the **label** was the same string, but another prop, an inline handler, was a new function every time.`,
        ),
        {
          id: "shallow-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Shallow equality compares the fields, not what is inside them",
          source: `function shallowEqual(a, b) {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => Object.is(a[key], b[key]));
}

const item = { id: 1 };
console.log("same object:", shallowEqual({ item }, { item }));
console.log("new equal object:", shallowEqual({ item: { id: 1 } }, { item: { id: 1 } }));
console.log("new function:", shallowEqual({ onPick: () => {} }, { onPick: () => {} }));`,
          output: ["same object: true", "new equal object: false", "new function: false"],
        },
        question(
          "q-shallow",
          "shallow",
          "AI wrote this. Why does memo never skip the row?",
          {
            inline: "The item object is created inline, so it is a new reference on every render",
            deep: [["memo only compares strings", "deep-compare"]],
            key: "The component has no key",
          },
          "inline",
          "Pass the same object from state, or memoise the object with useMemo.",
          {
            kind: "find-bug",
            code: `const Row = memo(function Row({ item }) {\n  return <li>{item.name}</li>;\n});\n\nfunction List() {\n  return <Row item={{ id: 1, name: "Ada" }} />;\n}`,
          },
        ),
        question(
          "q-props",
          "shallow",
          "Which prop lets memo actually skip the render?",
          {
            fn: "onClick={() => pick(id)}",
            stable: "onClick={handlePick} where handlePick is wrapped in useCallback",
            object: "item={{ id }}",
          },
          "stable",
          "A stable reference is what memo can compare and find equal.",
          { difficulty: 2 },
        ),
        realCase(
          "shallow-case",
          "The memo that never skipped",
          "A product grid wrapped every card in memo to stop re-rendering 200 cards when a filter box changed.",
          "Typing in the filter still re-rendered every card, and the profiler showed memo never skipped one.",
          "Each card received an inline arrow for its add-to-cart handler, so every prop comparison found a new function.",
          "The handler became one useCallback in the grid, and the cards started skipping renders.",
        ),
      ],
    },
    {
      id: "stable",
      title: "useCallback and useMemo",
      simpler:
        "A workshop keeps one key on a hook instead of cutting a new key for every visitor. Same lock, same key, while the door has not changed.",
      blocks: [
        text(
          "stable-1",
          `\`useCallback(fn, deps)\` returns the **same function** between renders while \`deps\` are unchanged:\n\n\`\`\`jsx\nconst handlePick = useCallback((id) => {\n  setPicked(id);\n}, []);\n\`\`\`\n\n\`useMemo(factory, deps)\` returns the **same value**:\n\n\`\`\`jsx\nconst visible = useMemo(\n  () => products.filter((p) => p.name.includes(query)),\n  [products, query],\n);\n\`\`\`\n\nBoth take a dependency list, like an effect. Every value used inside must be listed. An empty list means "never recreate", which is only true if the function uses nothing that changes.\n\nThese hooks do different jobs:\n\n- \`useCallback\` is for **identity**, so a memoized child or an effect dependency stays stable.\n- \`useMemo\` is for **avoiding expensive work** or keeping an object reference stable.\n\nDon't wrap every function. A callback that is not passed to a memoized child or used as a dependency gains nothing from \`useCallback\`.`,
        ),
        {
          id: "stable-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The value is recomputed only when a dependency changes",
          source: `let cache = null;

function useMemo(factory, deps) {
  const same =
    cache &&
    deps.length === cache.deps.length &&
    deps.every((value, i) => Object.is(value, cache.deps[i]));
  if (!same) {
    console.log("computing");
    cache = { deps, value: factory() };
  }
  return cache.value;
}

const user = { name: "Ada" };
console.log("a:", useMemo(() => user.name.toUpperCase(), [user]));
console.log("b:", useMemo(() => user.name.toUpperCase(), [user]));
console.log("c:", useMemo(() => "other".toUpperCase(), ["other"]));`,
          output: ["computing", "a: ADA", "b: ADA", "computing", "c: OTHER"],
        },
        question(
          "q-callback",
          "stable",
          "When does useCallback help?",
          {
            always: "Every time you write a function in a component",
            memo: "When the function is passed to a memoized child or used as another hook's dependency",
            never: "Only with class components",
          },
          "memo",
          "A stable identity matters only where something compares it.",
        ),
        question(
          "q-deps",
          "stable",
          "A useCallback has an empty dependency list but reads `query`. What goes wrong?",
          {
            crash: "React throws an error",
            stale: "The callback keeps the first query value and sees stale data",
            slow: "It re-creates the function every render",
          },
          "stale",
          "Every value used inside must be listed, or the closure keeps an old copy.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "cost",
      title: "When it helps and when it hurts",
      simpler:
        "A guard who checks every visitor's badge costs time when the crowd is small and every badge is new. Put the guard where the queue is long and the visitors repeat.",
      blocks: [
        text(
          "cost-1",
          `Memoization is not free. Each \`memo\` compares props, each \`useMemo\` stores a value and a dependency list, and the code gets harder to read. If the props change on every render anyway, the comparison is pure cost.\n\nUse it when:\n\n- the component or calculation is **expensive**, and\n- its inputs are **often the same** between renders.\n\nMeasure first. React DevTools' Profiler shows which components render and how long they take. A list of 200 rows with a chart in each is a good candidate; a div with a label is not.\n\nDependencies are also a correctness risk. \`useMemo\` is a **hint**: React may throw the value away and compute it again. That is fine for performance, but never put a side effect in it or rely on it to run exactly once. If the result would be wrong without the cache, use state or an effect instead.`,
        ),
        compare(
          "cost-compare",
          `const Row = memo(function Row({ item, onPick }) {
  return <li onClick={() => onPick(item.id)}>{item.name}</li>;
});`,
          `const Row = memo(function Row({ item, onPick }) {
  return <li onClick={() => onPick(item.id)}>{item.name}</li>;
});

function List({ items }) {
  const handlePick = useCallback((id) => pick(id), []);
  return items.map((item) => (
    <Row key={item.id} item={item} onPick={handlePick} />
  ));
}`,
          "On the left, memo compares a new inline handler on every render and always renders. On the right, the handler is stable, so the rows can skip.",
        ),
        question(
          "q-cost",
          "cost",
          "A component renders in 0.1 ms and its props change every time. What does memo add?",
          {
            speed: "A big speed-up",
            compare: "A comparison that never skips, so it is pure overhead",
            nothing: "Nothing, memo is free",
          },
          "compare",
          "Memoization pays only when the render is expensive and the props repeat.",
        ),
        question(
          "q-hint",
          "hint",
          "You put a network request inside useMemo so it runs once. Why is that wrong?",
          {
            fine: "It is fine, useMemo runs exactly once",
            hint: "useMemo is a hint React may drop or recompute, so the request may run again or disappear",
            slow: "Requests are not allowed in React",
          },
          "hint",
          "Side effects belong in an effect. useMemo must stay pure.",
          { difficulty: 2 },
        ),
        realCase(
          "cost-case",
          "The memo that showed yesterday's price",
          "A checkout used useMemo to compute the total tax from a cart, but the dependency list left out the cart's country.",
          "Changing the delivery country updated the address but kept the old tax until a full reload.",
          "useMemo kept the first result because its dependencies had not changed, so the calculation never saw the new country.",
          "The country joined the dependency list, and a test changes the country and checks the new total.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "A memoized child whose props are often the same between renders",
      "An expensive calculation that depends on a few values",
      "A stable callback passed to a memoized child or used as a hook dependency",
    ],
    avoid: [
      "Wrapping every component or function by default",
      "memo with inline object, array or function props",
      "Side effects or correctness inside useMemo",
    ],
  },

  explain: {
    prompt: "Why does a child re-render when its parent does, when does memo skip it, and what do useMemo and useCallback change?",
    modelAnswer:
      "By default, when a parent renders, React renders its children too, because it only learns what changed by running them. memo lets React skip a child when its props are shallowly equal, but shallow means each prop is compared by Object.is, so a new object, array or inline function on every render always counts as a change. useCallback returns the same function between renders while its dependencies are unchanged, and useMemo returns the same computed value, so both keep a reference stable for memo or for another hook's dependency list. Memoization costs a comparison and memory, so I use it only where the render is expensive and the props often repeat, and I measure first. useMemo is a performance hint, so I never rely on it to run once or to produce a correct result.",
  },

  reviewQuestions: [
    reviewQuestion("r-default", "default", "When does a child component render?", { never: "Only when its own state changes", parent: "When its parent renders, unless a memo comparison skips it", props: "Only when its props change" }, "parent", "React renders children with the parent by default."),
    reviewQuestion("r-shallow", "shallow", "How does memo compare props?", { deep: "Deeply, field by field", shallow: "Shallowly, with Object.is on each prop", never: "It does not compare" }, "shallow", "A new object or function is a new reference and a change."),
    reviewQuestion("r-callback", "stable", "What does useCallback return?", { value: "A computed value", fn: "The same function while its dependencies are unchanged", promise: "A promise" }, "fn", "It keeps a function's identity stable between renders."),
    reviewQuestion("r-hint", "hint", "Can you rely on useMemo to run only once?", { yes: "Yes, always", no: "No, React may discard or recompute it", once: "Only in production" }, "no", "It is a performance hint, not a guarantee.", { difficulty: 2 }),
  ],

  summary: [
    "A child renders when its parent renders, unless memo skips it",
    "memo compares props shallowly, so new objects and functions are changes",
    "useCallback keeps a function stable; useMemo keeps a value stable",
    "Memoization costs a comparison, so use it for expensive, repeated renders",
    "useMemo is a hint, never a place for side effects or guarantees",
  ],

  sources: [
    { label: "React: memo", url: "https://react.dev/reference/react/memo" },
    { label: "React: useMemo", url: "https://react.dev/reference/react/useMemo" },
    { label: "React: useCallback", url: "https://react.dev/reference/react/useCallback" },
  ],
};
