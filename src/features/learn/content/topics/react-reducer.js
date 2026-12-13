// Same shape as react-state.js (learn_topics).
import { compare, jsx, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-reducer",
  title: "useReducer",
  mystery: "A checkout showed \"paid\" and \"loading\" at the same time. Three setters were supposed to keep four fields in step. How did they disagree?",
  minutes: 30,
  lang: "jsx",
  requires: ["react-state"],

  shortAnswer:
    "useReducer keeps related values in one object and changes them through actions. You dispatch an action; a pure reducer receives the current state and returns the next one. It is a good fit when several fields must stay consistent, and the transitions are easier to test than a pile of setters.",

  ideas: [
    { id: "transitions", text: "A reducer turns one action into the next state, so related fields can't disagree" },
    { id: "action", text: "You dispatch an action, and React calls the reducer with the latest state" },
    { id: "pure", text: "The reducer must be pure: return a new state, never change the old one or call anything else" },
    { id: "tests", text: "A pure reducer is a plain function, so its cases can be tested without rendering" },
    { id: "choose", text: "useState for simple independent values; useReducer for many related ones and clear transitions" },
  ],

  misconceptions: [
    {
      id: "reducer-is-store",
      belief: "useReducer is a global store shared by the app",
      correction: "The state belongs to the component that calls useReducer, just like useState. To share it, lift it into a provider or use a store.",
    },
    {
      id: "dispatch-instantly",
      belief: "dispatch changes the state on the next line",
      correction: "dispatch asks for another render. The state in the running code stays as it is, like setState.",
    },
    {
      id: "mutate-reducer",
      belief: "the reducer may change the state object and return it",
      correction: "Then it is the same object, React sees no change, and earlier renders are changed too. Return a new object.",
    },
  ],

  sections: [
    {
      id: "why",
      title: "When one setter is not enough",
      simpler:
        "A train switchyard has one lever that routes a train to the right track. Flipping four switches by hand works until you forget one and two trains meet.",
      blocks: [
        text(
          "why-1",
          `A form with four fields can be four pieces of state:

\`\`\`jsx
const [status, setStatus] = useState("idle");
const [items, setItems] = useState([]);
const [total, setTotal] = useState(0);
const [error, setError] = useState(null);
\`\`\`

Every handler must update **all** the fields that belong together. Add one more step, and every handler needs another line. Forget one and the page shows a mix of old and new, such as **paid** with **loading**.

When values change **together** and **according to rules**, keep them in **one** object and change it in **one** function. That is what a reducer does. The rules live in a named function instead of being spread across handlers.`,
        ),
        jsx(
          "why-code",
          "Four setters that must agree, and one missing line",
          `function App() {
  const [status, setStatus] = useState("idle");
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(null);

  const pay = () => {
    setStatus("loading");
    setTotal(100);
    // error is left from the last failed attempt
  };

  return (
    <div>
      <p>Status: {status}</p>
      <p>Total: {total}</p>
      <p>Error: {error ?? "none"}</p>
      <button onClick={pay}>Pay</button>
    </div>
  );
}`,
        ),
        question(
          "q-why",
          "transitions",
          "Why do several setters become fragile as a form grows?",
          {
            slow: "Setters are slow",
            line: "Each handler must update every related field, and one forgotten line leaves the state inconsistent",
            render: ["Setters cause too many renders", "dispatch-instantly"],
          },
          "line",
          "A reducer has one place for every transition.",
        ),
        question(
          "q-related",
          "transitions",
          "Which state is the best fit for useReducer?",
          {
            toggle: "A single open/closed menu",
            wizard: "A wizard with step, answers, visited steps and error, changing by named events",
            input: "One text field",
          },
          "wizard",
          "Many related fields with clear transitions are the reducer's home. A toggle is fine with useState.",
        ),
      ],
    },
    {
      id: "reducer",
      title: "State, action, reducer",
      simpler:
        "A vending machine gets a button press and returns a new state. It doesn't ask who pressed it or what happened before; it looks at the current state and the button.",
      blocks: [
        text(
          "reducer-1",
          `A reducer is a function with two inputs: the current state and an **action**. It returns the next state:

\`\`\`js
function reducer(state, action) {
  switch (action.type) {
    case "add":
      return { ...state, items: [...state.items, action.item] };
    default:
      return state;
  }
}
\`\`\`

In a component:

\`\`\`jsx
const [state, dispatch] = useReducer(reducer, { items: [] });
dispatch({ type: "add", item: "pen" });
\`\`\`

An action is a plain object with a \`type\` and whatever data the change needs. \`dispatch\` sends it. React calls the reducer with the **latest** state, so two dispatches in one handler apply one after the other.

An unknown action should return the **same** state, not \`undefined\`.`,
        ),
        {
          id: "reducer-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The same reducer, called directly: easy to read and to test",
          source: `function cartReducer(state, action) {
  switch (action.type) {
    case "add":
      return { ...state, items: [...state.items, action.item] };
    case "remove":
      return { ...state, items: state.items.filter((i) => i !== action.item) };
    default:
      return state;
  }
}

let state = { items: [] };
for (const action of [
  { type: "add", item: "pen" },
  { type: "add", item: "book" },
  { type: "remove", item: "pen" },
]) {
  state = cartReducer(state, action);
}
console.log(state.items.join(", "));`,
          output: ["book"],
        },
        question(
          "q-dispatch",
          "action",
          "What do you do inside a component to change reducer state?",
          {
            set: "Call setState with the new object",
            dispatch: "Call dispatch with an action object",
            mutate: ["Change state directly", "mutate-reducer"],
          },
          "dispatch",
          "The reducer decides the next state from the action.",
        ),
        question(
          "q-unknown",
          "action",
          "An action type the reducer doesn't know arrives. What should it return?",
          {
            undef: "undefined",
            same: "The current state, unchanged",
            reset: "The initial state",
          },
          "same",
          "Returning undefined would wipe the state. Returning the same object is safe.",
        ),
      ],
    },
    {
      id: "pure",
      title: "A pure function",
      simpler:
        "A calculator gives the same answer for the same numbers, and it doesn't write on your paper. A reducer should do the same.",
      blocks: [
        text(
          "pure-1",
          `The reducer runs during rendering, so it must be **pure**:

- The **same** state and action always give the **same** next state.
- It creates a **new** object or array; it never mutates the old one.
- It does no side effects: no fetch, no \`localStorage\`, no logging that matters.

React may call it more than once, or throw the result away in development. A mutation would make the old state and the new state the same object, so React sees no change: this is the answer to the mystery when a field seems stuck.

Keep the reducer small. If it gets long, call small pure helpers from it.`,
        ),
        {
          id: "pure-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A pure reducer leaves the old state untouched",
          source: `function reducer(state, action) {
  if (action.type !== "add") return state;
  return { ...state, items: [...state.items, action.item] };
}

const first = { items: ["pen"] };
const second = reducer(first, { type: "add", item: "book" });
console.log("first:", first.items.join(", "));
console.log("second:", second.items.join(", "));
console.log("new object:", first !== second);`,
          output: ["first: pen", "second: pen, book", "new object: true"],
        },
        question(
          "q-pure",
          "pure",
          "AI wrote this reducer. Why does the list sometimes fail to update?",
          {
            push: "It pushes into the same array and returns the same object, so React sees no change",
            async: ["The reducer is async", "dispatch-instantly"],
            switch: "switch can't return objects",
          },
          "push",
          "Return a new array: { ...state, items: [...state.items, action.item] }.",
          { kind: "find-bug", code: `function reducer(state, action) {\n  if (action.type === "add") {\n    state.items.push(action.item);\n    return state;\n  }\n  return state;\n}` },
        ),
        question(
          "q-side",
          "pure",
          "Which line does not belong in a reducer?",
          {
            next: "return { ...state, step: state.step + 1 }",
            save: "localStorage.setItem(\"draft\", JSON.stringify(next))",
            same: "return state",
          },
          "save",
          "A reducer must not touch the outside world. Save in an effect or a handler.",
          { difficulty: 2 },
        ),
        realCase(
          "pure-case",
          "The cart that changed yesterday's order",
          "An order history is rendered from a reducer. A helper sorts the items in place before returning the state.",
          "Opening a new order changed the order shown in the previous tab, and the back button showed the new order twice.",
          "sort() mutates the array in place, so the reducer returned the same object. Old renders shared it.",
          "The reducer uses toSorted() and returns a new object. A test calls the reducer twice and checks that the first result never changes.",
        ),
      ],
    },
    {
      id: "choose",
      title: "useReducer or useState",
      simpler:
        "For one light, a switch on the wall. For the lights of a whole theatre, a control desk. Use the tool that matches how much must change together.",
      blocks: [
        text(
          "choose-1",
          `Use **useState** when:
- the values are independent, or
- the new value is simple, like a toggle or a text field.

Use **useReducer** when:
- several fields change together and must stay consistent;
- the next state depends on the previous one in more than one way;
- you want the transitions named and testable.

A reducer is easier to test: it is a plain function. \`expect(reducer(state, action)).toEqual(next)\` needs no React and no DOM.

For the initial state, \`useReducer\` takes a third argument for **lazy initialisation**: \`useReducer(reducer, props, init)\` runs \`init(props)\` once. Use it when the initial state is expensive.

If the same action changes a value that many components need, put the reducer in a context (see the context topic). Don't reach for a global store just because you used a reducer.`,
        ),
        compare(
          "choose-compare",
          `const [name, setName] = useState("");
const [email, setEmail] = useState("");
const [saving, setSaving] = useState(false);
const [errors, setErrors] = useState({});
// submit must update saving and errors together`,
          `function formReducer(state, action) {
  switch (action.type) {
    case "submit": return { ...state, saving: true, errors: {} };
    case "fail": return { ...state, saving: false, errors: action.errors };
    default: return state;
  }
}`,
          "On the left, every handler can forget one of the related fields. On the right, one transition always updates them together.",
        ),
        question(
          "q-choose",
          "choose",
          "A component has one boolean for a modal. Which is the clearer choice?",
          {
            reducer: "useReducer with open and close actions",
            state: "useState with a boolean",
            context: ["Context with a reducer", "reducer-is-store"],
          },
          "state",
          "One independent value is what useState is for.",
        ),
        question(
          "q-test",
          "tests",
          "How do you test a reducer's transitions?",
          {
            dom: "Render the component and click",
            plain: "Call the function with a state and an action, and compare the result",
            server: "Send an action to the API",
          },
          "plain",
          "It is a pure function, so no rendering is needed.",
        ),
        realCase(
          "choose-case",
          "The button that paid twice",
          "A payment screen kept status, total and error in three setters. A double click ran the handler twice.",
          "The second click sent a second charge, because the status had not changed to \"loading\" in the handler's closure.",
          "Related values were spread over setters, and the second click saw the old status.",
          "One reducer with a \"pay\" action ignores the action when status is already loading, and the reducer test covers it.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Several related fields that must change together",
      "Named transitions you want to test as a pure function",
      "Next state that depends on the previous state in complex ways",
    ],
    avoid: [
      "A reducer for one independent value",
      "Mutating state or doing side effects inside the reducer",
      "Treating useReducer as a global store",
    ],
  },

  explain: {
    prompt: "Why use useReducer instead of several useState calls, how does an action change the state, and what must the reducer never do?",
    modelAnswer:
      "Several useState calls put related fields in different places, so every handler must update all of them and one forgotten line leaves an inconsistent state. useReducer keeps them in one object and changes it through named actions: I dispatch an action, and React calls the reducer with the latest state, and the reducer returns the next state. The reducer must be pure: the same state and action give the same result, it returns a new object instead of mutating the old one, and it does no side effects, because React may call it more than once or throw the result away. It is a plain function, so I can test each transition without rendering.",
  },

  reviewQuestions: [
    reviewQuestion("r-why", "transitions", "What is the main reason to group state in a reducer?", { size: "The state object is smaller", together: "Related fields change together through one transition, so they can't disagree", speed: "Reducers render faster" }, "together", "One transition updates every related field."),
    reviewQuestion("r-dispatch", "action", "What does dispatch do?", { set: "It sets the state to the action", call: "It asks React to call the reducer with the latest state and the action", nothing: "It only reads the state" }, "call", "The reducer computes the next state."),
    reviewQuestion("r-pure", "pure", "Why must a reducer return a new object?", { identity: "React compares by identity, so the same object looks unchanged", size: "New objects are smaller", react: "React requires a class" }, "identity", "Mutating the old object also changes what earlier renders see.", { difficulty: 2 }),
    reviewQuestion("r-test", "tests", "What does a reducer test need?", { dom: "A rendered component", call: "A state and an action passed to the function", browser: "A browser and a server" }, "call", "It is pure, so a direct call is enough."),
  ],

  summary: [
    "useReducer keeps related fields in one object",
    "dispatch sends an action; the reducer returns the next state",
    "The reducer must be pure and return a new object",
    "A pure reducer is easy to test without rendering",
    "useState for simple values; useReducer for related transitions",
  ],

  sources: [
    { label: "React: useReducer", url: "https://react.dev/reference/react/useReducer" },
    { label: "React: Extracting state logic into a reducer", url: "https://react.dev/learn/extracting-state-logic-into-a-reducer" },
    { label: "React: Scaling up with reducer and context", url: "https://react.dev/learn/scaling-up-with-reducer-and-context" },
  ],
};
