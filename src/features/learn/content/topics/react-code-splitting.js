// Same shape as react-state.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-code-splitting",
  title: "Code splitting",
  mystery: "The bundle was split into six chunks. The first page still takes four seconds, and the network tab shows it downloading almost everything. Why?",
  minutes: 30,
  lang: "jsx",
  requires: ["react-jsx", "js-modules"],

  shortAnswer:
    "Bundlers put imported modules into one file, so the browser must download all of it before the app starts. A dynamic import() returns a promise and loads a separate chunk only when it is needed. React.lazy wraps that promise in a component, and Suspense shows a fallback while it loads. Split at routes and big features, not every small component.",

  ideas: [
    { id: "eager", text: "A static import joins the main bundle, so its code is downloaded before anything runs" },
    { id: "dynamic", text: "import() returns a promise and loads a chunk when the code runs, not when the file is parsed" },
    { id: "lazy", text: "React.lazy makes a component from a dynamic import, and Suspense shows a fallback while it loads" },
    { id: "routes", text: "Route boundaries are the natural place to split: the user is waiting anyway" },
    { id: "too-many", text: "Too many tiny chunks cost requests; split at features, not every component" },
  ],

  misconceptions: [
    {
      id: "lazy-sync",
      belief: "React.lazy loads the component immediately and renders it like a static import",
      correction: "It starts a dynamic import, but the chunk arrives later. React needs a Suspense boundary above it to show something while the promise is pending.",
    },
    {
      id: "smaller-total",
      belief: "Code splitting makes the total JavaScript smaller",
      correction: "The same code ships. Splitting only moves parts out of the first download, so the first page starts sooner; the total is roughly the same.",
    },
    {
      id: "split-everything",
      belief: "splitting every component makes the app faster",
      correction: "Each chunk is another request and another round trip. Many tiny chunks can be slower than one medium bundle.",
    },
  ],

  sections: [
    {
      id: "eager",
      title: "Why one bundle is slow",
      simpler:
        "A moving truck carries every item you own to a new flat before you can sit down. If only the kettle and the bed came first, you could move in while the rest follows.",
      blocks: [
        text(
          "eager-1",
          `When you write a static import, the bundler follows it and puts the module in the **main bundle**:\n\n\`\`\`jsx\nimport Reports from "./pages/Reports";\nimport Admin from "./pages/Admin";\n\`\`\`\n\nThe browser must **download, parse and run** all of it before the first screen appears. A marketing page visitor downloads the admin dashboard they will never open. On a slow phone, that is seconds of blank screen.\n\nThe fix is not to make the code smaller. It is to make the **first download** smaller by deferring the parts that are not needed yet. That is code splitting.`,
        ),
        {
          id: "eager-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Deferred chunks shrink the first download, not the total",
          source: `const bundles = [
  { name: "main", kb: 120, eager: true },
  { name: "reports", kb: 300, eager: false },
  { name: "admin", kb: 180, eager: false },
];

const first = bundles.filter((b) => b.eager).reduce((n, b) => n + b.kb, 0);
const total = bundles.reduce((n, b) => n + b.kb, 0);
console.log("first load:", first, "KB");
console.log("total:", total, "KB");`,
          output: ["first load: 120 KB", "total: 600 KB"],
        },
        question(
          "q-eager",
          "eager",
          "Why does a static import delay the first screen?",
          {
            parse: "The browser must download and run that code before the app starts",
            syntax: "Static imports are slower than dynamic ones at run time",
            cache: [["They are never cached", "smaller-total"]],
          },
          "parse",
          "Everything in the main bundle is loaded up front.",
        ),
        question(
          "q-total",
          "eager",
          "Does splitting reduce the total JavaScript the user eventually downloads?",
          {
            yes: "Yes, splitting deletes unused code",
            no: "No, it moves code out of the first load; the total stays close",
            half: "Only in development",
          },
          "no",
          "The gain is time to first screen, not total bytes.",
        ),
      ],
    },
    {
      id: "dynamic",
      title: "import() returns a promise",
      simpler:
        "Instead of bringing every tool to the job, you call the workshop and ask for the drill. It arrives when you need it, and the call gives you a receipt you can wait on.",
      blocks: [
        text(
          "dynamic-1",
          `A **dynamic import** looks like a function call and returns a promise:\n\n\`\`\`js\nconst module = await import("./pages/Reports");\nmodule.default; // the default export\n\`\`\`\n\nThe bundler sees it and makes a **separate chunk**. The main code keeps running while the chunk loads, which is why the promise resolves later.\n\nThe call is not magic: it needs the module path to be known to the bundler. A fully dynamic path such as \`import(someUserInput)\` cannot be split, or it includes too much, so keep the paths static.\n\nYou can also use it without React, in a click handler or a router, whenever the code can wait.`,
        ),
        {
          id: "dynamic-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The main code runs first; the chunk arrives in a later microtask",
          source: `const pages = {
  "./reports": () => Promise.resolve({ default: "Reports" }),
};

const load = (name) => pages[name]();

load("./reports").then((page) => console.log("rendered", page.default));
console.log("first paint ran");`,
          output: ["first paint ran", "rendered Reports"],
        },
        question(
          "q-dynamic",
          "dynamic",
          "What does import(\"./Reports\") return?",
          {
            module: "The module itself, ready to use",
            promise: "A promise that resolves with the module",
            string: "The path of the chunk",
          },
          "promise",
          "That promise is what lets you wait, or make React wait.",
        ),
        question(
          "q-path",
          "dynamic",
          "Why can a fully dynamic path such as import(userInput) defeat splitting?",
          {
            smaller: [["It makes the chunk smaller", "smaller-total"]],
            unknown: "The bundler cannot see which file it is, so it cannot make a clean chunk",
            slow: "Dynamic imports do not work with a variable",
          },
          "unknown",
          "The bundler needs to know the possible modules at build time.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "lazy",
      title: "React.lazy and Suspense",
      simpler:
        "You put a placeholder sign on an empty shop while the stock arrives. When it is ready, the sign comes down and the shop opens. The customer never sees an empty window.",
      blocks: [
        text(
          "lazy-1",
          `React.lazy turns a dynamic import into a component:\n\n\`\`\`jsx\nimport { lazy, Suspense } from "react";\n\nconst Reports = lazy(() => import("./pages/Reports"));\n\nfunction App() {\n  return (\n    <Suspense fallback={<p>Loading…</p>}>\n      <Reports />\n    </Suspense>\n  );\n}\n\`\`\`\n\nWhile the chunk is loading, React **suspends** the tree and shows the nearest \`fallback\`. When the promise resolves, it renders the real component.\n\nThe import must return a module with a **default** export, which is why lazy examples use \`export default\`. For a named export, map it: \`lazy(() => import("./x").then((m) => ({ default: m.Named })))\`.\n\nAlso plan for a **failed** load. A deploy can remove an old chunk, and a slow network can time out. Put an error boundary above the Suspense boundary so the user sees a retry, not a blank page.`,
        ),
        {
          id: "suspense-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A pending read shows the fallback, then the value arrives",
          source: `const cache = new Map();

function read(key) {
  const entry = cache.get(key);
  if (!entry) {
    cache.set(key, { ready: false, value: null });
    Promise.resolve().then(() => {
      cache.set(key, { ready: true, value: "chunk " + key });
      console.log("arrived:", cache.get(key).value);
    });
    return null; // React would suspend here
  }
  return entry.ready ? entry.value : null;
}

console.log("rendered:", read("reports") ?? "fallback");`,
          output: ["rendered: fallback", "arrived: chunk reports"],
        },
        question(
          "q-lazy",
          "lazy",
          "AI wrote this. What is missing, and what happens without it?",
          {
            suspense: "A Suspense boundary; React has no fallback to show while the chunk loads",
            default: [["A default export in App", "lazy-sync"]],
            key: "A key prop on Reports",
          },
          "suspense",
          "Wrap the lazy component in Suspense, or the load has nowhere to wait.",
          {
            kind: "find-bug",
            code: `const Reports = lazy(() => import("./pages/Reports"));\n\nfunction App() {\n  return <Reports />;\n}`,
          },
        ),
        question(
          "q-named",
          "lazy",
          "The module exports a named component, export function Reports(). What does lazy need?",
          {
            map: "A .then that returns { default: m.Reports }",
            nothing: "Nothing, lazy reads named exports",
            wrapper: [["A class component", "lazy-sync"]],
          },
          "map",
          "lazy expects a module with a default export, so map the named one.",
          { difficulty: 2 },
        ),
        realCase(
          "lazy-case",
          "The blank page after a deploy",
          "A lazy route loaded fine in testing. After a new deploy, some users saw a blank screen and a console error about a missing chunk.",
          "The page never recovered until the user hard-refreshed.",
          "The HTML still pointed at an old chunk name that the new deploy had removed, and there was no error boundary to catch it.",
          "An error boundary now catches the failed load and shows a reload button, and the app reloads once when the chunk is missing.",
        ),
      ],
    },
    {
      id: "where",
      title: "Where to split",
      simpler:
        "Cut a rope where it is already weak. Cut it in forty places and it is a pile of string. Split the app where it already pauses: between pages.",
      blocks: [
        text(
          "where-1",
          `The best split points are the places where the user is **already waiting**:\n\n- **Routes**: loading the next page is expected, so a fallback there feels natural.\n- **Big, rare features**: a chart, an editor, a settings panel, a modal with a heavy library.\n- **Anything below the fold** that no one needs for the first screen.\n\nAvoid splitting a small button or a header; the extra request usually costs more than the bytes saved.\n\nTwo more pitfalls:\n\n1. **Prefetch on intent.** Start the import on hover or when a link enters the viewport, so the chunk is ready before the click.\n2. **Watch the network panel after a build.** If the first load still fetches everything, a static import is pulling a chunk back into the main bundle.`,
        ),
        compare(
          "where-compare",
          `import Dashboard from "./pages/Dashboard";
import Reports from "./pages/Reports";
import Admin from "./pages/Admin";
// all three load on every page`,
          `const Dashboard = lazy(() => import("./pages/Dashboard"));
const Reports = lazy(() => import("./pages/Reports"));
const Admin = lazy(() => import("./pages/Admin"));
// each loads when its route opens`,
          "On the left, one bundle holds every page. On the right, each page is its own chunk, so the home page downloads only what it uses.",
        ),
        question(
          "q-where",
          "routes",
          "Which is the best place to split?",
          {
            button: "A small IconButton used on every page",
            route: "A route that only some users open, such as an admin panel",
            header: "The site header, on every page",
          },
          "route",
          "Routes are natural pauses, and not every user needs every page.",
        ),
        question(
          "q-many",
          "too-many",
          "You split every component into its own chunk. What is the likely result?",
          {
            faster: "Always faster, because each file is small",
            requests: "More requests and round trips, which can be slower than one bundle",
            crash: [["React refuses more than five chunks", "lazy-sync"]],
          },
          "requests",
          "Each request has a cost. Split at features and routes, not every component.",
          { difficulty: 2 },
        ),
        realCase(
          "where-case",
          "The bundle that grew back",
          "A team split every page with lazy and Suspense, and the first load improved to 200 KB.",
          "Two releases later it was 900 KB again, though no one added a heavy page.",
          "A shared utility imported a charting library statically, so every page chunk pulled the chart library back into the main graph.",
          "The chart moved behind its own dynamic import inside the one page that uses it, and a bundle check now fails if the first load grows past a limit.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Route-level pages that only some users open",
      "Heavy, rarely used features, such as editors, charts or admin panels",
      "Any code the first screen does not need",
    ],
    avoid: [
      "Splitting every small component into its own chunk",
      "lazy without a Suspense boundary, or without an error boundary",
      "Dynamic paths the bundler cannot see at build time",
    ],
  },

  explain: {
    prompt: "Why does a large main bundle slow the first screen, and how do dynamic import, React.lazy and Suspense work together?",
    modelAnswer:
      "A static import joins the main bundle, so the browser downloads and runs all of it before the app starts, even code the visitor never uses. A dynamic import returns a promise and puts the module in a separate chunk, so the main code runs while the chunk loads and the promise resolves later. React.lazy wraps that promise in a component, and Suspense catches the suspension and shows a fallback until the promise resolves. I split at routes and big rare features, where the user is already waiting, and I avoid splitting every tiny component because each chunk is another request. I also add an error boundary so a chunk that fails to load, for example after a deploy, shows a retry instead of a blank page.",
  },

  reviewQuestions: [
    reviewQuestion("r-static", "eager", "What happens to a statically imported module?", { chunk: "It becomes its own lazy chunk", bundle: "It joins the main bundle and loads up front", cache: "It is skipped at build time" }, "bundle", "That is why a big page slows the first screen."),
    reviewQuestion("r-promise", "dynamic", "How do you wait for a dynamic import?", { sync: "It blocks until the file is read", then: "It returns a promise you can await or .then", nothing: "It cannot be awaited" }, "then", "The promise resolves when the chunk has loaded."),
    reviewQuestion("r-lazy", "lazy", "What must the module passed to React.lazy have?", { named: "Only named exports", default: "A default export", class: "A class component" }, "default", "Map a named export to default when needed.", { difficulty: 2 }),
    reviewQuestion("r-where", "routes", "What makes a route a good split point?", { small: "It is small", wait: "The user is already waiting for that page, and only some users open it", none: "Routes cannot be split" }, "wait", "The fallback feels natural, and the chunk is only downloaded when opened."),
  ],

  summary: [
    "A static import joins the main bundle and delays the first screen",
    "import() returns a promise and loads a separate chunk on demand",
    "React.lazy plus Suspense loads a component and shows a fallback",
    "Split at routes and big, rare features, not every component",
    "Add an error boundary for chunks that fail to load",
  ],

  sources: [
    { label: "React: lazy", url: "https://react.dev/reference/react/lazy" },
    { label: "React: Suspense", url: "https://react.dev/reference/react/Suspense" },
    { label: "MDN: import()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import" },
  ],
};
