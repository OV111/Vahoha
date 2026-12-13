// Same shape as react-state.js (learn_topics).
import { compare, jsx, picture, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-context",
  title: "Context",
  mystery: "The provider re-rendered, and every component that reads the context did too, though the data it read was the same. Why?",
  minutes: 30,
  lang: "jsx",
  requires: ["react-props", "react-state"],

  shortAnswer:
    "Context carries one value to any depth without passing it through every prop. Only components that call useContext for it re-render when the value changes. The value is compared by identity, so a new object on each render makes every consumer render again. Split values by how often they change, and keep state where it is set.",

  ideas: [
    { id: "drilling", text: "Context sends a value to any depth without a prop at every level" },
    { id: "consumers", text: "Only components that read the context re-render when its value changes, not the whole app" },
    { id: "identity", text: "The value is compared by identity, so an inline object is a new value on every render" },
    { id: "split", text: "Split contexts by update frequency so a fast value doesn't drag slow consumers along" },
    { id: "transport", text: "Context is transport, not a state store: the state still lives in a component" },
  ],

  misconceptions: [
    {
      id: "context-is-state",
      belief: "Context is where the state lives",
      correction: "The state lives in a component with useState or useReducer. Context only carries the value to consumers, so the provider must set that state.",
    },
    {
      id: "inline-value",
      belief: "an object written inside value is stable",
      correction: "It is a new object on every render, and React compares by identity. All consumers then re-render, even when the fields are the same.",
    },
    {
      id: "no-rerenders",
      belief: "Context stops components from re-rendering",
      correction: "Context avoids passing props through levels. A new value still re-renders every component that reads that context.",
    },
  ],

  sections: [
    {
      id: "drilling",
      title: "Prop drilling",
      simpler:
        "A message must reach the sixth person in a row. Everyone passes it along, even those who never read it. Context is a speaker everyone can hear directly.",
      blocks: [
        text(
          "drilling-1",
          `A value that many distant components need, such as the user, the theme or the language, has to travel as a prop through every level:

\`\`\`jsx
<App user={user}>
  <Layout user={user}>
    <Sidebar user={user}>
      <Avatar user={user} />
\`\`\`

Layout and Sidebar don't use the user. They only pass it on. This is **prop drilling**. Every new level must remember the prop, and a rename touches every file on the path.

Context creates a channel instead. A provider puts the value in, and any component below can read it with \`useContext\`, however deep it is.`,
        ),
        jsx(
          "drilling-code",
          "The middle components pass a prop, and one typo makes the name vanish",
          `function Avatar({ user }) {
  return <span>{user?.name?.[0] ?? "?"}</span>;
}

function Sidebar({ user }) {
  return <Avatar user={user} />;
}

function Layout({ uzer }) { // typo on purpose
  return <Sidebar user={uzer} />;
}

function App() {
  return <Layout user={{ name: "Ada" }} />;
}`,
        ),
        question(
          "q-drill",
          "drilling",
          "Why does passing the user down as a prop become painful in a deep tree?",
          {
            slow: "Props are slow to compare",
            every: "Every level in between must accept and pass the prop, even if it doesn't use it",
            state: ["It creates a new state at each level", "context-is-state"],
          },
          "every",
          "Context skips the middle levels. That is the whole point.",
        ),
        question(
          "q-when",
          "drilling",
          "When is a plain prop still the better choice?",
          {
            local: "When only a parent and its direct child need the value",
            never: "Never: context is always better",
            global: ["When the value should be global", "context-is-state"],
          },
          "local",
          "Context adds indirection. For one or two levels, a prop is clearer.",
        ),
      ],
    },
    {
      id: "provider",
      title: "Provider and consumer",
      simpler:
        "A radio tower broadcasts on one frequency. Any radio tuned to it can listen. The tower doesn't know or care which radios are on.",
      blocks: [
        text(
          "provider-1",
          `A context is created once, outside the components, with a default value:

\`\`\`jsx
const UserContext = createContext(null);

function App() {
  const [user, setUser] = useState({ name: "Ada" });
  return (
    <UserContext.Provider value={user}>
      <Sidebar />
    </UserContext.Provider>
  );
}
\`\`\`

Any component below the provider reads it with \`const user = useContext(UserContext)\`. In React 19 you can render \`<UserContext value={user}>\` directly; \`.Provider\` still works in both versions.

The **default** is used only when a component reads the context with no provider above it. Keep it something safe, like \`null\`, so a mistake is easy to see.

Context does **not** replace state. The provider still owns the state and decides what goes into the value.`,
        ),
        {
          id: "provider-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A provider that notifies the consumers that read it",
          source: `function createContext(defaultValue) {
  let value = defaultValue;
  const consumers = [];
  return {
    read: () => value,
    subscribe: (fn) => consumers.push(fn),
    provide(next) {
      value = next;
      for (const fn of consumers) fn(value);
    },
  };
}

const Theme = createContext("light");
Theme.subscribe((v) => console.log("Header sees", v));
Theme.subscribe((v) => console.log("Button sees", v));

console.log("before:", Theme.read());
Theme.provide("dark");`,
          output: ["before: light", "Header sees dark", "Button sees dark"],
        },
        question(
          "q-read",
          "consumers",
          "Which component re-renders when the context value changes?",
          {
            all: ["Every component inside the provider", "no-rerenders"],
            reads: "A component that calls useContext for that context",
            parent: "Only the provider itself",
          },
          "reads",
          "Reading the context subscribes you to it. Wrapping is not the same as reading.",
        ),
        question(
          "q-default",
          "transport",
          "A component calls useContext(UserContext) but has no provider above it. What does it get?",
          {
            crash: "An error, always",
            default: "The default value passed to createContext",
            empty: ["An empty object", "context-is-state"],
          },
          "default",
          "That is what the default is for. It should be safe, like null.",
        ),
      ],
    },
    {
      id: "identity",
      title: "Why consumers re-render",
      simpler:
        "The doorbell rings when someone new arrives. If the same person walks in and out wearing a new coat every minute, the bell rings every time, even though it's still them.",
      blocks: [
        text(
          "identity-1",
          `When the provider renders, React compares the old value with the new one using \`Object.is\`. If they are the **same object**, consumers don't re-render. If it is a **new object**, they all do, even when every field is equal.

This is the usual trap:

\`\`\`jsx
<UserContext.Provider value={{ user, setUser }}>
\`\`\`

The object literal is rebuilt on every render of App. So every render of App re-renders every consumer.

Two fixes:

1. **Memoise the value**: \`const value = useMemo(() => ({ user, setUser }), [user])\`.
2. **Put stable things in separate fields or contexts**, so a change to one field doesn't touch the other.

This is also the answer to the mystery: the data looked the same, but the object was new.`,
        ),
        {
          id: "identity-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "An inline object counts as a change; the same object counts as none",
          source: `const isSame = (a, b) => a === b;
let consumerRenders = 0;

function providerRender(makeValue, previous) {
  const next = makeValue();
  if (!isSame(next, previous)) consumerRenders += 2; // two consumers
  return next;
}

let previous = { theme: "dark" };
previous = providerRender(() => ({ theme: "dark" }), previous);
previous = providerRender(() => ({ theme: "dark" }), previous);
console.log("new object each render:", consumerRenders, "consumer renders");

consumerRenders = 0;
const stable = { theme: "dark" };
previous = stable;
previous = providerRender(() => stable, previous);
console.log("same object:", consumerRenders, "consumer renders");`,
          output: ["new object each render: 4 consumer renders", "same object: 0 consumer renders"],
        },
        picture("identity-pic", "data-flow", "Without context, the value is passed down as props; a new value means new props at every level"),
        question(
          "q-inline",
          "identity",
          "AI wrote this. Why does the whole tree re-render on every state change?",
          {
            same: "The value is a new object on each render, so every consumer sees a change",
            memo: ["Provider can't take an object", "inline-value"],
            slow: "Object literals are slow",
          },
          "same",
          "Wrap it in useMemo with the fields it depends on.",
          { kind: "find-bug", code: `<UserContext.Provider value={{ user, setUser }}>\n  <App />\n</UserContext.Provider>` },
        ),
        question(
          "q-memo",
          "identity",
          "Which value avoids a re-render when App re-renders but user is unchanged?",
          {
            inline: ["value={{ user }}", "inline-value"],
            memo: "const value = useMemo(() => ({ user }), [user])",
            module: "A new object created inside the provider's render",
          },
          "memo",
          "useMemo returns the same object while user is the same.",
          { difficulty: 2 },
        ),
        realCase(
          "identity-case",
          "The theme switch that rendered 500 rows",
          "A table of 500 rows reads a theme context for its colours. The provider also holds the currently selected row in the same value object.",
          "Moving the mouse over the table, which changed the selection, re-rendered all 500 rows.",
          "The selection and the theme were in one context value, and the value was a new object on each render.",
          "The theme moved to its own context, and the selection to another. Only the rows that show the selection re-render now.",
        ),
      ],
    },
    {
      id: "split",
      title: "Splitting and when to skip",
      simpler:
        "A building with one lift for everything gets crowded when the post room works all day. A separate service lift keeps the busy traffic away from the people going to their desks.",
      blocks: [
        text(
          "split-1",
          `If one context holds a value that changes often and a value that rarely changes, a change to the fast one re-renders consumers of the slow one too. **Split** them:

\`\`\`jsx
<AuthContext.Provider value={user}>
  <UiContext.Provider value={theme}>
    <App />
  </UiContext.Provider>
</AuthContext.Provider>
\`\`\`

A component that reads only the theme no longer re-renders when the user changes.

Context is not a state manager with selectors. It doesn't let a consumer subscribe to one field. If you need that, a store such as Zustand does it with selectors (layer 8).

And don't put everything in context. State that one component uses stays local. Props that go one level down are clearer than a provider.`,
        ),
        compare(
          "split-compare",
          `<AppContext.Provider value={{ user, theme, cart, notifications }}>
  <App />
</AppContext.Provider>`,
          `<AuthContext.Provider value={user}>
  <ThemeContext.Provider value={theme}>
    <CartContext.Provider value={cart}>
      <App />
    </CartContext.Provider>
  </ThemeContext.Provider>
</AuthContext.Provider>`,
          "On the left, any change re-renders every consumer of AppContext. On the right, each consumer renders only for the value it reads.",
        ),
        question(
          "q-split",
          "split",
          "A context holds user (rarely changes) and a live cursor position (changes often). What is the best fix?",
          {
            memo: ["Wrap the provider in memo", "no-rerenders"],
            split: "Put the cursor in its own context",
            state: ["Move both into useState in each consumer", "context-is-state"],
          },
          "split",
          "Then the user's consumers don't re-render for every cursor move.",
        ),
        question(
          "q-skip",
          "transport",
          "When is context unnecessary?",
          {
            one: "When the value goes to a direct child that uses it",
            never: "Never: always use context for shared values",
            state: ["When the value is in useState", "context-is-state"],
          },
          "one",
          "A prop is simpler when the path is short. Context earns its place when many levels are skipped.",
        ),
        realCase(
          "split-case",
          "The chatty notification counter",
          "A dashboard keeps the signed-in user and an unread-notification counter in one context value.",
          "Every new notification re-rendered the profile card, the settings menu and every page that read the user.",
          "Both fields were in the same value object, so a change to the counter was a change to everything.",
          "The counter moved to its own context. Pages that only need the user stopped re-rendering with each notification.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "A value many distant components need, such as the user or the theme",
      "A memoised value, or separate contexts for values that change at different rates",
      "State in a provider, with the value passed down",
    ],
    avoid: [
      "An inline object as the provider value",
      "One context for everything",
      "Context to stop re-renders, or to replace local state",
    ],
  },

  explain: {
    prompt: "What problem does context solve, which components re-render when its value changes, and why can an inline value be a problem?",
    modelAnswer:
      "Context avoids prop drilling: a provider puts a value in and any component below reads it with useContext, without the middle levels passing a prop. Only the components that read that context re-render when the value changes; wrapping alone doesn't subscribe them. React compares the value by identity, so an object written inline in value is new on every provider render, and every consumer re-renders even when the fields are equal. I'd memoise the value with useMemo, or split fast-changing and slow-changing fields into separate contexts. Context is transport, not a state store, and a short prop path is still simpler.",
  },

  reviewQuestions: [
    reviewQuestion("r-drill", "drilling", "What does context remove?", { state: "The state", props: "The need to pass a prop through every level", render: "Re-renders" }, "props", "The middle components no longer carry the value."),
    reviewQuestion("r-read", "consumers", "A component is inside the provider but never calls useContext. Does a new value re-render it?", { yes: ["Yes, always", "no-rerenders"], no: "Not because of the context; only if its parent renders it", maybe: "Only in development" }, "no", "Reading subscribes. Being wrapped doesn't."),
    reviewQuestion("r-inline", "identity", "Why is `value={{ user }}` a problem?", { new: "It is a new object each render, so consumers re-render", size: "Objects are bigger than strings", cant: "Provider doesn't accept objects" }, "new", "useMemo keeps the same object while user is unchanged.", { difficulty: 2 }),
    reviewQuestion("r-split", "split", "Two values change at very different rates. What do you do?", { one: "Keep them in one context and memo it", split: "Put them in separate contexts", none: "Move both to props" }, "split", "Then the slow consumers don't render for the fast value."),
  ],

  summary: [
    "Context carries a value to any depth without prop drilling",
    "Only components that read the context re-render on a change",
    "The value is compared by identity: inline objects are new every render",
    "Memoise the value or split contexts by update frequency",
    "Context is transport; state still lives in a component",
  ],

  sources: [
    { label: "React: Passing data deeply with context", url: "https://react.dev/learn/passing-data-deeply-with-context" },
    { label: "React: useContext", url: "https://react.dev/reference/react/useContext" },
    { label: "React: Scaling up with reducer and context", url: "https://react.dev/learn/scaling-up-with-reducer-and-context" },
  ],
};
