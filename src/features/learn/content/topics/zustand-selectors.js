// Same shape as react-context.js (learn_topics). Zustand selectors and the
// re-render problem they solve.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "zustand-selectors",
  title: "Zustand selectors: subscribe to slices, not the store",
  mystery: "Typing one character in the search box re-rendered all 400 rows of the table — because every component subscribed to the whole store, and the store held both the query AND the table data.",
  minutes: 30,
  lang: "jsx",
  requires: ["react-context", "react-state"],

  shortAnswer:
    "Zustand is a tiny external store: components subscribe to slices of state via selectors — useStore((s) => s.cart) — and re-render only when THEIR slice changes, not when unrelated state does. That's the fix for Context's problem: Context re-renders every consumer on any value change. Selectors with shallow equality handle objects/arrays; splitting stores by domain keeps slices small.",

  ideas: [
    { id: "external-store", text: "Zustand holds state outside React; components subscribe and re-render only when their selected slice changes" },
    { id: "selector", text: "useStore((s) => s.field) picks the slice — components never see the rest of the store" },
    { id: "shallow", text: "Selecting an object/array needs shallow comparison — a new object each render would re-render forever" },
    { id: "vs-context", text: "Context re-renders ALL consumers on ANY provider value change; Zustand selectors re-render only on slice change" },
    { id: "actions", text: "Actions live in the same store and are stable references — call them without subscribing" },
    { id: "split", text: "Split stores by domain (cart, user, ui) — smaller slices mean fewer re-renders and clearer ownership" },
  ],

  misconceptions: [
    {
      id: "subscribe-all",
      belief: "useStore() with no selector gives you everything — convenient",
      correction: "It subscribes to the WHOLE store — any state change re-renders the component. Always select the slice you render.",
    },
    {
      id: "object-selector",
      belief: "useStore((s) => ({ a: s.a, b: s.b })) works fine",
      correction: "It returns a NEW object every render — Zustand sees a changed reference and re-renders on every store update. Use shallow() or select primitives separately.",
    },
    {
      id: "context-better",
      belief: "Context is simpler so it's always the right choice for shared state",
      correction: "Context re-renders every consumer when the provider value changes — fine for rare updates (theme, auth), painful for frequent ones (cart, live data). Zustand selectors fix exactly that.",
    },
    {
      id: "prop-drilling-fix",
      belief: "Zustand replaces prop drilling for everything",
      correction: "It replaces SHARED state plumbing. Props are still right for parent→child data flow — don't move everything into the store.",
    },
  ],

  sections: [
    {
      id: "basics",
      title: "Store + selector",
      simpler:
        "The store is the office bulletin board; a selector is telling the intern 'only read the HR section' — they don't need to watch the whole board to do their job.",
      blocks: [
        text(
          "basics-1",
          `Define the store once; components pick slices with selectors:

\`\`\`js
// store.js
import { create } from "zustand";

export const useStore = create((set) => ({
  cart: [],
  query: "",
  addToCart: (item) => set((s) => ({ cart: [...s.cart, item] })),
  setQuery: (q) => set({ query: q }),
}));
\`\`\`

\`\`\`jsx
// ComponentA — re-renders only when cart changes
const cart = useStore((s) => s.cart);
const addToCart = useStore((s) => s.addToCart); // stable — never changes

// ComponentB — re-renders only when query changes
const query = useStore((s) => s.query);
\`\`\`

Two subscription rules: **primitive slices compare by value** (safe); **object/array slices compare by reference** — fine if the store replaces them immutably (\`[...cart, item]\`), dangerous if you mutate in place. Actions are stable function references — selecting them never causes re-renders.`,
        ),
        {
          id: "basics-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Selector subscription, simulated",
          source: `// Mini store: listeners per selector slice
const state = { cart: [], query: "shoes" };
const listeners = new Set();
const set = (patch) => {
  Object.assign(state, patch);
  listeners.forEach((fn) => fn());
};

let cartRenders = 0, queryRenders = 0;
const selCart = () => { cartRenders++; return state.cart; };
const selQuery = () => { queryRenders++; return state.query; };

selCart(); selQuery(); // initial subscriptions render once
set({ query: "hats" }); // only query subscribers "re-render"
set({ cart: ["cap"] }); // only cart subscribers "re-render"
console.log({ cartRenders, queryRenders });`,
          output: ["{ cartRenders: 1, queryRenders: 3 }"],
        },
        question(
          "q-slice",
          "selector",
          "Component selects useStore((s) => s.cart). When s.query changes, the component…",
          {
            no: "Does NOT re-render — its slice didn't change",
            yes: "Re-renders — any store change hits all subscribers",
            maybe: "Re-renders only if cart is an object",
          },
          "no",
          "Selectors subscribe to a slice; unrelated changes don't notify this component.",
        ),
        question(
          "q-action",
          "actions",
          "useStore((s) => s.addToCart) re-renders when…",
          {
            never: "Never — action references are stable",
            cart: "Whenever cart changes",
            always: "On every store update",
          },
          "never",
          "Actions are defined once in create() — same function reference forever, so selecting them subscribes to nothing changing.",
        ),
      ],
    },
    {
      id: "objects",
      title: "Object selectors and shallow equality",
      simpler:
        "Picking an object from the store is like ordering a combo meal — if the kitchen rebuilds the whole tray each time, you can't tell if YOUR items changed. shallow() compares item-by-item instead.",
      blocks: [
        text(
          "objects-1",
          `The trap: selectors returning fresh objects re-render forever.

\`\`\`jsx
// BAD — new object every call → 'changed' every time
const { cart, query } = useStore((s) => ({ cart: s.cart, query: s.query }));

// GOOD — shallow compares the object's values
import { useShallow } from "zustand/react/shallow";
const { cart, query } = useStore(useShallow((s) => ({ cart: s.cart, query: s.query })));
\`\`\`

Or avoid objects entirely — two primitive selectors:

\`\`\`jsx
const cart = useStore((s) => s.cart);
const query = useStore((s) => s.query);
\`\`\`

\`useShallow\` does a one-level comparison: re-render only when cart OR query actually changed value, not when the wrapper object is rebuilt. For deeply nested selections, restructure the store or derive in the component.`,
        ),
        question(
          "q-shallow",
          "shallow",
          "Why does useStore((s) => ({ a: s.a })) re-render on EVERY store update?",
          {
            ref: "It returns a new object each time — reference inequality looks like a change",
            deep: "Zustand deep-compares and finds differences",
            bug: "It's a Zustand bug",
          },
          "ref",
          "Default equality is Object.is on the selected value — a fresh {} is never equal to the last {}. useShallow fixes it.",
          { difficulty: 3 },
        ),
        realCase(
          "objects-case",
          "The render storm in the dashboard",
          "A dashboard selected useStore((s) => ({ user: s.user, stats: s.stats, theme: s.theme })) without shallow. Every keystroke in an unrelated input re-rendered the whole dashboard — profiler showed 400+ renders/sec.",
          "The app felt sluggish; React DevTools was unusable.",
          "The inline object selector produced a new reference each call, defeating Zustand's change detection.",
          "Switched to useShallow — renders dropped to only when user/stats/theme actually changed.",
        ),
      ],
    },
    {
      id: "vs-context",
      title: "Zustand vs Context: the re-render difference",
      simpler:
        "Context is a PA system — one announcement reaches everyone in the room. Zustand is a phone tree — only the people who asked about that topic get called.",
      blocks: [
        text(
          "vs-context-1",
          `The core difference is **what triggers a re-render**:

| | Context | Zustand |
| --- | --- | --- |
| Subscription | Whole provider value | Selected slice via selector |
| Re-render on unrelated change | Yes — every consumer | No — only if your slice changed |
| Re-render on ANY value identity change | Yes | Only the selected reference |
| Best for | Rare updates (theme, locale, auth) | Frequent updates (cart, live data, filters) |

\`\`\`jsx
// Context: every consumer re-renders when ANY value in the provider changes
<ThemeContext.Provider value={{ theme, setTheme, user, cart }}>

// Zustand: each component re-renders only when ITS slice changes
const theme = useStore((s) => s.theme);
const cart = useStore((s) => s.cart);
\`\`\`

You can even split Context's value into multiple providers, or memoize — but Zustand's selector model makes fine-grained subscription the default, which is why it scales to busy stores.`,
        ),
        question(
          "q-vs",
          "vs-context",
          "A Context provider value { theme, cart } changes cart. A component using only theme re-renders because…",
          {
            all: "Context consumers re-render on any provider value change",
            slice: "It shouldn't — Context is slice-aware",
            never: "Context never re-renders consumers",
          },
          "all",
          "Context has no selectors — every consumer re-renders when the value identity changes. That's the problem Zustand solves.",
          { difficulty: 2 },
        ),
        realCase(
          "vs-context-case",
          "The cart badge that froze the nav",
          "Nav + CartPage shared a Context with { user, cart, theme }. Adding one item re-rendered the entire nav tree — 60+ components — on every cart change.",
          "Cart interactions felt laggy on low-end devices.",
          "Context's whole-value subscription meant one slice change re-rendered every consumer.",
          "Split cart state into a Zustand store with selectors — only components reading cart re-render now.",
        ),
      ],
    },
    {
      id: "practice",
      title: "Selectors in practice",
      simpler:
        "Good selector hygiene is boring and that's the point: pick primitives, reach for useShallow for objects, and let the store do the notifying.",
      blocks: [
        text(
          "practice-1",
          `A complete pattern — store, selectors, component:

\`\`\`jsx
// store.js — domain-split stores
export const useCart = create((set) => ({
  items: [],
  add: (item) => set((s) => ({ items: [...s.items, item] })),
  clear: () => set({ items: [] }),
}));

export const useUI = create((set) => ({
  sidebarOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
}));
\`\`\`

\`\`\`jsx
function CartBadge() {
  const count = useCart((s) => s.items.length); // primitive — safe
  return <span>{count}</span>;
}

function Sidebar() {
  const open = useUI((s) => s.sidebarOpen);
  const toggle = useUI((s) => s.toggleSidebar);
  return <button onClick={toggle}>{open ? "Close" : "Open"}</button>;
}
\`\`\`

CartBadge re-renders only when items.length changes; Sidebar only on sidebarOpen. Toggling the sidebar never touches the cart — that's the whole point.`,
        ),
        question(
          "q-practice",
          "split",
          "CartBadge selects s.items.length. When items array changes but length stays 3, does it re-render?",
          {
            no: "No — the selected primitive (3) didn't change",
            yes: "Yes — the items array changed",
            maybe: "Only with useShallow",
          },
          "no",
          "Selectors compare the SELECTED value — length is still 3, so no re-render even though items changed.",
          { difficulty: 3 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Shared client state read by many components (cart, filters, live UI)",
      "Anywhere Context re-render storms hurt — selectors fix it",
      "Splitting stores by domain for small, clear slices",
    ],
    avoid: [
      "useStore() with no selector — subscribes to everything",
      "Inline object selectors without useShallow",
      "Moving prop-drillable parent→child data into the store",
      "Using Zustand for server state — that's the query cache's job",
    ],
  },

  explain: {
    prompt: "How do Zustand selectors avoid the Context re-render problem?",
    modelAnswer:
      "Zustand is an external store outside React: components subscribe to slices via selectors — useStore((s) => s.cart) — and re-render only when their selected value changes, not when unrelated state does. Context can't do this: every consumer re-renders when the provider value's identity changes, so one cart update re-renders the whole tree. Two selector rules matter: primitive slices compare safely by value, while object/array selections need useShallow (or separate primitive selectors) because a fresh object literal is never referentially equal. Actions are stable references — selecting them subscribes to nothing. Split stores by domain (cart, user, ui) to keep slices small, and reserve Zustand for client/UI state — server data belongs in the query cache.",
  },

  reviewQuestions: [
    reviewQuestion("r-slice", "selector", "A component selects s.cart; s.query changes → ?", { no: "No re-render — slice unchanged", yes: "Re-renders", maybe: "Depends" }, "no", "Selectors subscribe only to their slice."),
    reviewQuestion("r-shallow", "shallow", "useStore((s) => ({a: s.a})) re-renders because…", { ref: "New object each call = reference change", deep: "Deep comparison fails", bug: "Zustand bug" }, "ref", "useShallow compares values one level deep."),
    reviewQuestion("r-vs", "vs-context", "Context vs Zustand re-render difference?", { ctx: "Context re-renders all consumers on any change; Zustand only on slice change", same: "Identical", zustand: "Zustand re-renders more" }, "ctx", "Selectors are Zustand's core advantage."),
    reviewQuestion("r-action", "actions", "Selecting an action re-renders…", { never: "Never — stable reference", cart: "When cart changes", always: "Always" }, "never", "Actions are defined once — same reference."),
    reviewQuestion("r-split", "split", "Why split stores by domain?", { small: "Smaller slices → fewer re-renders, clearer ownership", speed: "It's faster to create", required: "Zustand requires it" }, "small", "Domain stores keep selectors focused."),
  ],

  summary: [
    "Zustand = external store; useStore(selector) subscribes to a slice only",
    "Unrelated state changes don't re-render your component",
    "Object selectors need useShallow — inline objects defeat change detection",
    "Actions are stable references — selecting them is free",
    "Context re-renders all consumers on any change; Zustand doesn't",
    "Split stores by domain; keep server state in the query cache",
  ],

  sources: [
    { label: "Zustand — Selectors", url: "https://zustand.docs.pmnd.rs/guides/selecting-state" },
    { label: "Zustand — useShallow", url: "https://zustand.docs.pmnd.rs/guides/prevent-rerenders-with-use-shallow" },
    { label: "Zustand — Comparisons", url: "https://zustand.docs.pmnd.rs/guides/comparisons" },
  ],
};
