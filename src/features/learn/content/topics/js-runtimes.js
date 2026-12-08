// Same shape as js-basics.js (learn_topics).
export default {
  topicId: "js-runtimes",
  title: "Browser, Node.js and tooling",
  mystery: "The same code runs on a server and crashes in a browser. The language is the same. What changed?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "The core language is the same everywhere, but the host around it is different. A browser provides the DOM, window and localStorage; Node provides the file system, process and network APIs. globalThis is the global object in both. A Node toolchain adds nvm, ESLint, Prettier and watch mode.",

  ideas: [
    { id: "core-vs-host", text: "ECMAScript defines the language; the browser and Node add their own host APIs" },
    { id: "global-object", text: "globalThis is the global object: window in a browser, global in Node" },
    { id: "runtime-apis", text: "document, localStorage and the DOM are browser APIs; fs, process and os are Node APIs" },
    { id: "node-tooling", text: "nvm selects a Node version, and watch mode restarts the process when files change" },
    { id: "quality-tools", text: "ESLint finds likely bugs; Prettier only formats code" },
  ],

  misconceptions: [
    {
      id: "node-dom",
      belief: "Node.js has a DOM because it runs JavaScript",
      correction: "Node has no document or window. It runs the language and server APIs, not a browser page.",
    },
    {
      id: "same-js-everywhere",
      belief: "browser JavaScript and Node.js are the same environment",
      correction: "They share the language but differ in host APIs. document works in a browser and fails in Node; fs is the reverse.",
    },
    {
      id: "prettier-bugs",
      belief: "Prettier catches bugs",
      correction: "Prettier only formats. ESLint is the tool that flags suspicious code and likely mistakes.",
    },
    {
      id: "nvm-js",
      belief: "nvm installs the JavaScript language",
      correction: "nvm installs and switches Node.js runtime versions. The language comes with the runtime.",
    },
  ],

  sections: [
    {
      id: "host",
      title: "The language and the host",
      simpler:
        "JavaScript the language is the same everywhere. The browser or Node is the host that gives it extra tools, like a house around the same furniture.",
      blocks: [
        {
          id: "host-text",
          type: "text",
          body: "**ECMAScript** defines the language: syntax, values, objects, arrays, functions, promises and the built-in objects such as `Math` and `JSON`. Those work the same in every host.\n\nThe **host** adds APIs on top:\n\n- A **browser** adds the DOM (`document`), `window`, `localStorage`, `fetch`, events and the DevTools.\n- **Node.js** adds the file system (`fs`), `process`, `os`, the network, and the Buffer type.\n\nA program that only uses the core language runs in both. A program that calls `document.querySelector` needs a browser. One that calls `fs.readFile` needs Node or an equivalent runtime.\n\nWhen a library is shared between both, it keeps the core separate from the host. That is why a shared utility can be tested in Node and still used in the browser.",
        },
        {
          id: "host-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(JSON.stringify({ a: 1 }));\nconsole.log(Math.max(1, 5));\nconsole.log([1, 2, 3].map((n) => n * 2));",
          output: ["{\"a\":1}", "5", "[ 2, 4, 6 ]"],
        },
        {
          id: "host-case",
          type: "realCase",
          title: "The server that used window",
          situation: "A shared module reads `window.location` to pick a base URL.",
          problem: "Importing the module in Node crashes, so a test or a build step fails.",
          cause: "`window` is a browser API. Node has no `window`.",
          fix: "Read the base URL from a configuration value or environment variable, and keep host-specific code behind a check for that host.",
        },
        {
          id: "q-host",
          type: "question",
          ideaId: "core-vs-host",
          kind: "choice",
          prompt: "Which API is part of the language rather than the host?",
          options: [
            { id: "dom", text: "document.querySelector" },
            { id: "json", text: "JSON.parse" },
            { id: "process", text: "process.env" },
            { id: "storage", text: "localStorage.setItem" },
          ],
          answerId: "json",
          why: "JSON is part of ECMAScript. The DOM, process and localStorage are host APIs.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "globals",
      title: "Globals in each runtime",
      simpler:
        "Every runtime has one top-level object that holds the global names. globalThis points at it, whatever the runtime calls it.",
      blocks: [
        {
          id: "globals-text",
          type: "text",
          body: "In a browser the global object is `window`. In Node it has historically been `global`. The standard name for it in both is **`globalThis`**.\n\n`globalThis` lets shared code reach the global without naming a runtime. But using globals is still a trade-off: they are easy to read from anywhere, which also makes them easy to change by accident.\n\nIn a browser, `var` and function declarations at the top level of a classic script become properties of `window`. In a module, top-level names stay local to the module, which is one reason modules are safer.\n\nIf you write code that must run in both, check `typeof globalThis.something` before using a host global. That check does not throw when the name is missing.",
        },
        {
          id: "globals-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(typeof globalThis);\nconsole.log(globalThis === globalThis);",
          output: ["object", "true"],
        },
        {
          id: "q-global",
          type: "question",
          ideaId: "global-object",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(typeof globalThis);",
          options: [
            { id: "obj", text: "object" },
            { id: "undef", text: "undefined" },
            { id: "fn", text: "function" },
            { id: "window", text: "window" },
          ],
          answerId: "obj",
          why: "globalThis is the global object in every runtime, so its type is object.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "browser-tools",
      title: "Browser tools",
      simpler:
        "The browser gives you a console to run code and inspect values, and panels to watch the network and the page.",
      blocks: [
        {
          id: "browser-tools-text",
          type: "text",
          body: "Open DevTools with F12 or Ctrl+Shift+I. The **Console** runs JavaScript in the page you are looking at, so it can read `document` and the page's globals. It is the fastest place to test a small expression.\n\nThe **Sources** panel sets breakpoints and steps through code. The **Network** panel shows every request, its status, headers and timing. The **Elements** panel shows the rendered DOM and the styles applied to each node.\n\n`console` has more than `log`: `console.table` prints an array of objects as a table, `console.time` and `console.timeEnd` measure a block, and `console.warn` and `console.error` show the right colour.\n\nWatch for **cross-origin** limits: a page can only read responses from its own origin unless the server allows otherwise, which is why a request can appear in the Network panel while the code still rejects.",
        },
        {
          id: "browser-tools-pic",
          type: "picture",
          diagram: "devtools-panels",
          alt: "Elements, Console, Network and Sources each answer a different question",
        },
        {
          id: "browser-tools-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(typeof console);\nconsole.log(typeof setTimeout);",
          output: ["object", "function"],
        },
        {
          id: "browser-tools-case",
          type: "realCase",
          title: "The request that succeeded but the code rejected",
          situation: "A request is made to another origin, and the Network panel shows a 200 response.",
          problem: "The promise still rejects with a network error.",
          cause: "The response lacked the CORS header the browser requires, so the browser refused to expose it to the page.",
          fix: "Have the server send the correct CORS headers. The status can be 200 and still fail at the browser boundary.",
        },
        {
          id: "q-browser",
          type: "question",
          ideaId: "runtime-apis",
          kind: "choice",
          prompt: "Which API is available in a browser but not in Node.js by default?",
          options: [
            { id: "fs", text: "fs" },
            { id: "document", text: "document" },
            { id: "process", text: "process" },
            { id: "os", text: "os" },
          ],
          answerId: "document",
          why: "document is the DOM, a browser API. fs, process and os are Node APIs.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "node-tooling",
      title: "Node and the toolchain",
      simpler:
        "nvm picks which Node version you use. npm scripts run commands. Watch mode restarts the server when a file changes. ESLint and Prettier keep the code safe and tidy.",
      blocks: [
        {
          id: "node-tooling-text",
          type: "text",
          body: "**nvm** (Node Version Manager) installs and switches between Node versions. A project records the version it expects, so each machine runs the same runtime. `node --version` prints the current one.\n\n**npm scripts** in `package.json` name the commands a project uses: `npm run dev`, `npm test`, `npm run build`. They keep the command in one place instead of every terminal history.\n\n**Watch mode** restarts a process when a served file changes. For a Node API that means the server comes back with the new code without a manual restart. The browser side is usually handled by the dev server's hot reload.\n\n**ESLint** reads the code and reports likely bugs, unused variables and rule violations. **Prettier** only formats. They are not the same job: Prettier makes code look consistent, and ESLint catches problems formatting can leave untouched. Run both in the editor and in CI.",
        },
        {
          id: "node-tooling-code",
          type: "code",
          lang: "bash",
          runnable: false,
          source: "node --version\nnvm use 22\nnpm install\nnpm run dev",
        },
        {
          id: "node-tooling-case",
          type: "realCase",
          title: "The bug Prettier did not catch",
          situation: "A pull request is well formatted, so reviewers assume the tooling is happy.",
          problem: "The code calls `eval` on a value from a query parameter and ships to production.",
          cause: "Prettier only reformats. Nothing checked for a dangerous pattern.",
          fix: "Turn on ESLint rules such as `no-eval`, run ESLint in CI, and treat its warnings as review items.",
        },
        {
          id: "q-node",
          type: "question",
          ideaId: "runtime-apis",
          kind: "choice",
          prompt: "Which API is available in Node.js but not in a browser by default?",
          options: [
            { id: "document", text: "document" },
            { id: "storage", text: "localStorage" },
            { id: "fs", text: "fs" },
            { id: "window", text: "window" },
          ],
          answerId: "fs",
          why: "fs reads and writes files and is provided by Node. The other names are browser APIs.",
          difficulty: 1,
        },
        {
          id: "q-eslint",
          type: "question",
          ideaId: "quality-tools",
          kind: "choice",
          prompt: "What does Prettier do?",
          options: [
            { id: "bugs", text: "Finds likely bugs" },
            { id: "format", text: "Formats code without judging it" },
            { id: "types", text: "Checks types at runtime" },
            { id: "serve", text: "Restarts the server on change" },
          ],
          answerId: "format",
          why: "Prettier only formats. ESLint is the tool that flags suspicious code, and a watcher restarts the server.",
          difficulty: 1,
        },
        {
          id: "q-watch",
          type: "question",
          ideaId: "node-tooling",
          kind: "choice",
          prompt: "What does watch mode do for a Node server?",
          options: [
            { id: "restart", text: "Restarts the process when a file changes" },
            { id: "format", text: "Formats the changed files" },
            { id: "type", text: "Adds types to the code" },
            { id: "build", text: "Builds the browser bundle" },
          ],
          answerId: "restart",
          why: "Watch mode watches the files and restarts the server so the new code runs without a manual restart.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "globalThis when code must run in more than one host",
      "a config value instead of a browser global on the server",
      "ESLint and Prettier together in the editor and CI",
      "nvm and a recorded Node version per project",
    ],
    avoid: [
      "browser globals such as window in shared or server code",
      "assuming Prettier catches bugs",
      "switching Node versions without a recorded version",
    ],
  },

  explain: {
    prompt: "Why can the same JavaScript run in a browser and fail in Node, and what is the difference between ESLint and Prettier?",
    modelAnswer:
      "The language is the same, but each host adds different APIs. A browser provides document, window and localStorage; Node provides fs and process. Code that calls a browser API fails in Node and the reverse. globalThis is the only standard name for the global object in both. ESLint analyses code and reports likely bugs, while Prettier only reformats code and does not judge correctness.",
  },

  reviewQuestions: [
    {
      id: "r-global",
      ideaId: "global-object",
      kind: "choice",
      prompt: "Which name refers to the global object in both a browser and Node?",
      options: [
        { id: "window", text: "window" },
        { id: "global", text: "global" },
        { id: "globalthis", text: "globalThis" },
      ],
      answerId: "globalthis",
      why: "globalThis is the standard name. window is the browser's global object and global is Node's old name.",
      difficulty: 1,
    },
    {
      id: "r-eslint",
      ideaId: "quality-tools",
      kind: "choice",
      prompt: "Which tool flags a dangerous `eval` call?",
      options: [
        { id: "prettier", text: "Prettier" },
        { id: "eslint", text: "ESLint" },
        { id: "nvm", text: "nvm" },
      ],
      answerId: "eslint",
      why: "ESLint has rules such as no-eval. Prettier only formats, and nvm switches Node versions.",
      difficulty: 1,
    },
    {
      id: "r-host",
      ideaId: "core-vs-host",
      kind: "choice",
      prompt: "Which promise-based API is part of the language core rather than a specific host?",
      options: [
        { id: "fs", text: "fs.promises" },
        { id: "promise", text: "Promise" },
        { id: "dom", text: "document.fonts" },
      ],
      answerId: "promise",
      why: "Promise is part of ECMAScript. fs and the DOM are host APIs.",
      difficulty: 2,
    },
  ],

  summary: [
    "ECMAScript is the language; the host adds APIs",
    "Browsers add the DOM, window and localStorage",
    "Node adds fs, process and os",
    "globalThis is the global object in every host",
    "nvm and npm scripts pin the runtime and commands",
    "ESLint finds bugs; Prettier only formats",
  ],

  sources: [
    { label: "MDN: globalThis", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/globalThis" },
    { label: "Node.js: Introduction", url: "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs" },
    { label: "MDN: What is JavaScript?", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Introduction" },
    { label: "ESLint: Getting started", url: "https://eslint.org/docs/latest/use/getting-started" },
  ],
};
