// Same shape as react-state.js (learn_topics).
import { compare, jsx, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-custom-hooks",
  title: "Custom hooks",
  mystery: "Two components use the same custom hook, and one of them cleared the other's timer. They were supposed to be independent. Why one timer?",
  minutes: 30,
  lang: "jsx",
  requires: ["react-state", "react-effects"],

  shortAnswer:
    "A custom hook is a function whose name starts with use and that calls other hooks. It shares logic, not state: every call gets its own copy. It follows the same rules as the built-in hooks, so it must run at the top level of a component or another hook. Extract one when the same stateful logic is written twice or a component is hard to read.",

  ideas: [
    { id: "logic", text: "A custom hook packages stateful logic that several components repeat" },
    { id: "separate", text: "Each call of a hook has its own state; the code is shared, the data is not" },
    { id: "rules", text: "A custom hook follows the rules of hooks: top level, and only from a component or another hook" },
    { id: "name", text: "The use prefix tells React and the reader that it can call hooks" },
    { id: "small", text: "A good hook has one clear job and a small, named return" },
  ],

  misconceptions: [
    {
      id: "shared-state",
      belief: "Two components that use the same custom hook share its state",
      correction: "Each call runs the function again and gets its own state, like each useState call does. To share data between components you lift it into a parent, context or a store.",
    },
    {
      id: "plain-helper",
      belief: "a custom hook is just a helper function",
      correction: "It can call other hooks, so it must obey the rules of hooks. A plain function that calls useState once per event, or inside an if, breaks the order React relies on.",
    },
    {
      id: "needs-state",
      belief: "a custom hook must hold state",
      correction: "It can hold state, run effects, keep refs, or only call other hooks. Some hooks are pure logic with no state at all.",
    },
  ],

  sections: [
    {
      id: "repeat",
      title: "The same logic twice",
      simpler:
        "Two cooks copy the same sauce recipe into their own notebooks. When the recipe changes, one notebook is updated and the other is not. One recipe card, pinned on the wall, keeps them together.",
      blocks: [
        text(
          "repeat-1",
          `Two components often need the same behaviour. Here both track whether the window is online:\n\n\`\`\`jsx\nfunction StatusBanner() {\n  const [online, setOnline] = useState(navigator.onLine);\n  useEffect(() => {\n    const up = () => setOnline(true);\n    const down = () => setOnline(false);\n    window.addEventListener("online", up);\n    window.addEventListener("offline", down);\n    return () => {\n      window.removeEventListener("online", up);\n      window.removeEventListener("offline", down);\n    };\n  }, []);\n  return online ? null : <p>Offline</p>;\n}\n\`\`\`\n\nA second component copies the whole block. Now a fix to the cleanup must be made in two places, and usually one is missed. The logic is the same; only what the component **shows** differs.\n\nWhen you copy stateful logic for the second time, that is the signal to extract it.`,
        ),
        jsx(
          "repeat-code",
          "The same effect copied into two components",
          `function StatusBanner() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return <p>Banner: {online ? "online" : "offline"}</p>;
}

function StatusDot() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return <span>{online ? "green" : "red"}</span>;
}

function App() {
  return (
    <div>
      <StatusBanner />
      <StatusDot />
    </div>
  );
}`,
        ),
        question(
          "q-repeat",
          "logic",
          "You are about to copy the same useEffect into a third component. What should you do?",
          {
            copy: "Copy it, and fix all three later",
            extract: "Extract the logic into a custom hook and call it in all three",
            global: ["Move the state to a global variable", "shared-state"],
          },
          "extract",
          "One copy of the logic means one place to fix it.",
        ),
        question(
          "q-signal",
          "logic",
          "When is a good moment to extract a custom hook?",
          {
            first: "The first time you write an effect",
            second: "When the same stateful logic appears twice, or a component gets hard to read",
            never: "Only when React asks you to",
          },
          "second",
          "Rule of three is common, but duplication of stateful logic is already a cost.",
        ),
      ],
    },
    {
      id: "shape",
      title: "What a hook is",
      simpler:
        "A vending machine is installed in many halls. Each hall gets its own machine with its own snacks, built from the same blueprint. The blueprint is shared; the stock is not.",
      blocks: [
        text(
          "shape-1",
          `A custom hook is a function whose name starts with **use** and that calls other hooks:\n\n\`\`\`jsx\nfunction useOnline() {\n  const [online, setOnline] = useState(navigator.onLine);\n  useEffect(() => {\n    const up = () => setOnline(true);\n    const down = () => setOnline(false);\n    window.addEventListener("online", up);\n    window.addEventListener("offline", down);\n    return () => {\n      window.removeEventListener("online", up);\n      window.removeEventListener("offline", down);\n    };\n  }, []);\n  return online;\n}\n\`\`\`\n\nNow any component calls \`const online = useOnline()\`. The component no longer knows about events or cleanup.\n\nEach call runs the function again, so each component gets its **own** \`online\` state and its **own** effect. That is why one component's cleanup cannot remove another's listener. If you saw one timer clear another's, check whether the state was moved outside the hook.\n\nThe name must start with **use**; React's lint rules use it to know the function may contain hooks.`,
        ),
        {
          id: "shape-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Two calls of the same hook produce independent state",
          source: `function useCounter(initial = 0) {
  let count = initial;
  return {
    get value() {
      return count;
    },
    increase() {
      count += 1;
    },
  };
}

const first = useCounter();
const second = useCounter();
first.increase();
first.increase();
second.increase();

console.log("first:", first.value);
console.log("second:", second.value);
console.log("same object:", first === second);`,
          output: ["first: 2", "second: 1", "same object: false"],
        },
        question(
          "q-separate",
          "separate",
          "Two components call useOnline(). One goes offline. What does the other see?",
          {
            both: ["Both go offline, the state is shared", "shared-state"],
            own: "Only the first changed; each call has its own state",
            crash: "An error, because a hook can only be used once",
          },
          "own",
          "Sharing the function does not share the state it creates.",
        ),
        question(
          "q-return",
          "small",
          "What is a clear return value for a hook that counts?",
          {
            all: "The whole internal state object, so callers can change it",
            both: "A number and a function, such as [count, increase]",
            none: "Nothing; callers read a global",
          },
          "both",
          "Return what the caller needs: the value and the way to change it.",
        ),
      ],
    },
    {
      id: "rules",
      title: "The rules still apply",
      simpler:
        "A train must stop at every station in order. Skip one station and every later passenger rides to the wrong place. Hooks are matched to their slot by the order they run in.",
      blocks: [
        text(
          "rules-1",
          `React tells its hooks apart by the **order** they are called. The first \`useState\` in a render belongs to the first slot, the second to the second slot, and so on. So hooks must run the same way every time:\n\n- Call them at the **top level** of a component or another hook.\n- Never inside a condition, a loop, or after an early return.\n- They may be called from a component or another \`use...\` function, not from a plain function.\n\nA custom hook does not escape this. Whatever it calls runs at the place it is called. If a hook returns early before calling \`useEffect\`, the slots shift and React gives values to the wrong hooks.\n\nThis is why the \`use\` prefix matters: the linter and the reader both know the function may contain hooks.`,
        ),
        {
          id: "rules-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A hook inside a condition shifts the slots after it",
          source: `const slots = [];
let index = 0;

function useState(initial) {
  const at = index++;
  if (!(at in slots)) slots[at] = initial;
  return slots[at];
}

function render(showName) {
  index = 0;
  const theme = useState("dark");
  if (showName) useState("Ada"); // rule broken
  const size = useState(16);
  return [theme, size];
}

console.log(render(true));
console.log(render(false));`,
          output: ['["dark",16]', '["dark","Ada"]'],
        },
        question(
          "q-condition",
          "rules",
          "AI wrote this hook. Why does the theme sometimes jump to the wrong value?",
          {
            order: "It calls useState inside a condition, so the hook order changes between renders",
            letter: ["useState only works with numbers", "needs-state"],
            async: "The function is async",
          },
          "order",
          "Run the condition before the hooks, or call the hook always and ignore the result.",
          {
            kind: "find-bug",
            code: `function useSettings(enabled) {\n  if (enabled) {\n    const [theme, setTheme] = useState("dark");\n    return { theme, setTheme };\n  }\n  return { theme: "light" };\n}`,
          },
        ),
        question(
          "q-plain",
          "rules",
          "Which call breaks the rules of hooks?",
          {
            top: "A component calls useUser() at its top level",
            hook: "A custom hook calls useFetch() at its top level",
            handler: "An onClick handler calls useUser()",
          },
          "handler",
          "Event handlers run later, not during a render, so a hook there has no slot.",
        ),
        realCase(
          "rules-case",
          "The modal that reset its parent",
          "A custom useForm hook was called only when a modal was open, so a screen could skip it while the modal was closed.",
          "Opening the modal reset an unrelated filter, and closing it cleared the search box.",
          "The conditional hook changed the order of hooks, so React matched later state to the wrong slots.",
          "The hook is now called unconditionally and given an active flag, and the data is cleared inside an effect.",
        ),
      ],
    },
    {
      id: "design",
      title: "Designing a good hook",
      simpler:
        "A good tool has one handle. A Swiss army knife with forty blades is hard to use and dangerous to open. Build a small tool for the job you have.",
      blocks: [
        text(
          "design-1",
          `A custom hook should have **one job** and a name that says it: \`useOnline\`, \`useDebouncedValue\`, \`useLocalStorage\`. If you can't name it in a few words, it is doing too much.\n\nReturn what the caller needs, not the internals. A tuple like \`[value, setValue]\` reads like \`useState\`; an object like \`{ data, loading, error }\` is clearer when there are many fields.\n\nDon't hide plain logic in a hook. A function that only formats a date is a helper, not a hook; the \`use\` prefix would lie about what it does and invite hook calls in the wrong place.\n\nAnd don't move state into a hook just to share it. A hook shares **logic**. If two components must see the same value, lift it to a parent, context, or a store.`,
        ),
        compare(
          "design-compare",
          `function useEverything() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState("dark");
  const [cart, setCart] = useState([]);
  const [modal, setModal] = useState(false);
  return { user, setUser, theme, setTheme, cart, setCart, modal, setModal };
}`,
          `function useCart() {
  const [items, setItems] = useState([]);
  const total = items.reduce((sum, item) => sum + item.price, 0);
  const add = (item) => setItems((current) => [...current, item]);
  return { items, total, add };
}`,
          "On the left, every component that wants one value pulls in four unrelated states and re-renders for all of them. On the right, the hook has one job and returns only what a cart needs.",
        ),
        question(
          "q-design",
          "small",
          "A hook returns user, theme, cart and modal state together. What is the main problem?",
          {
            slow: "Objects are slow to create",
            many: "It has too many jobs, so every caller re-renders for changes it does not use",
            letter: ["Hooks cannot return objects", "plain-helper"],
          },
          "many",
          "Split it into hooks with one job each.",
          { difficulty: 2 },
        ),
        question(
          "q-share",
          "separate",
          "Two pages must show the same cart. Is a custom hook the right tool?",
          {
            hook: "Yes, call useCart() in both and they share it",
            lift: "No, share the data through a parent, context or store",
            copy: "Yes, but copy the items between them",
          },
          "lift",
          "A hook shares logic, not data. Sharing data needs a common owner.",
        ),
        realCase(
          "design-case",
          "The hook that fetched on every render",
          "A useUser hook called fetch inside the component body, not in an effect, and returned the loading state.",
          "The page made a request on every render and never settled, and the network tab filled with hundreds of calls.",
          "The hook called a side effect during render, which React may repeat freely and which sets state again.",
          "The request moved into an effect with a cleanup, and the hook returns data, loading and error.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "The same stateful logic is written in more than one component",
      "A component is hard to read because of effects and state that belong together",
      "Logic that several components need, with each getting its own state",
    ],
    avoid: [
      "A hook with many unrelated jobs",
      "Calling a hook inside a condition, a loop or an event handler",
      "Using a hook to share data that needs one owner",
    ],
  },

  explain: {
    prompt: "What is a custom hook, what does it share, and which rules does it follow?",
    modelAnswer:
      "A custom hook is a function whose name starts with use and that calls other hooks. It packages stateful logic so several components can reuse it: the code is shared, but each call runs the function again and gets its own state, so two components never share the data unless it lives somewhere above them. It follows the rules of hooks: it is called at the top level, never inside a condition, loop or handler, and only from a component or another hook, because React matches hooks to state by the order they run in. The use prefix tells the linter and the reader that it can call hooks. I extract one when the same logic is repeated, and I keep it to one job with a small return.",
  },

  reviewQuestions: [
    reviewQuestion("r-share", "separate", "What does a custom hook share between components?", { data: "Its state", logic: "The logic, while each call keeps its own state", nothing: "Nothing at all" }, "logic", "The function is reused; the state it creates is not."),
    reviewQuestion("r-rules", "rules", "Where may a custom hook be called?", { anywhere: "Anywhere a function can be called", top: "At the top level of a component or another hook", effect: "Only inside useEffect" }, "top", "The hook order must be the same on every render."),
    reviewQuestion("r-prefix", "name", "Why must the name start with use?", { react: "React needs it to create state", signal: "It tells React and the linter the function may contain hooks", style: "It is only a naming convention with no effect" }, "signal", "The prefix is how the rules are checked and communicated.", { difficulty: 2 }),
    reviewQuestion("r-share-data", "separate", "Two components need the same value. What do you do?", { hook: "Use the same custom hook in both", owner: "Give the value one owner: a parent, context or store", copy: "Copy the value with a hook each" }, "owner", "Sharing data is a question of ownership, not of hooks.", { difficulty: 2 }),
  ],

  summary: [
    "A custom hook is a use function that calls other hooks",
    "It shares logic, not state: each call gets its own state",
    "Hooks must run at the top level, in the same order every render",
    "The use prefix signals that the function can contain hooks",
    "Keep one job per hook, and share data through an owner",
  ],

  sources: [
    { label: "React: Reusing logic with custom hooks", url: "https://react.dev/learn/reusing-logic-with-custom-hooks" },
    { label: "React: Rules of hooks", url: "https://react.dev/reference/rules/rules-of-hooks" },
    { label: "React: Building your own hooks", url: "https://react.dev/learn/reusing-logic-with-custom-hooks#extracting-your-own-custom-hook-from-a-component" },
  ],
};
