// Same shape as react-code-splitting.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "js-cjs-vs-esm",
  title: "CommonJS vs ESM",
  mystery: "Two files import each other. In one system the second file gets a half-built object and crashes; in the other it works — until a top-level await reshuffles the order and it breaks differently. Why does the same cycle behave differently?",
  minutes: 40,
  lang: "js",
  requires: ["js-modules", "js-promises"],

  shortAnswer:
    "CommonJS loads modules by calling require() at run time and exports through module.exports — values are copied when required, and circular imports can hand back half-built objects. ESM links import/export declarations before anything runs, exports are live bindings, modules are strict mode, and top-level await is allowed. The systems interoperate but behave differently, especially in cycles.",

  ideas: [
    { id: "cjs-runtime", text: "require() is an ordinary function call at run time; module.exports is the export object, and modules are wrapped in a function" },
    { id: "esm-static", text: "import/export are declarations the engine links before evaluation; imports are hoisted and live" },
    { id: "live-bindings", text: "ESM exports are live views — importers see later updates; CJS hands out a snapshot of module.exports" },
    { id: "esm-strict", text: "ESM is always strict mode; top-level this is undefined, and top-level await is allowed" },
    { id: "tla-order", text: "Top-level await pauses module evaluation, which can reorder dependent modules and change cycle behavior" },
    { id: "cycles-differ", text: "Circular imports give CJS a partial exports object but ESM live bindings — with TDZ errors if you read too early" },
  ],

  misconceptions: [
    {
      id: "esm-copies",
      belief: "imported bindings are copies of the exported values, like require()",
      correction: "ESM imports are live bindings to the exporter's variables. If the exporter reassigns, importers see the new value — require() snapshots module.exports at call time.",
    },
    {
      id: "require-async",
      belief: "require() can load ES modules like import can",
      correction: "require() only loads CommonJS (and, in newer Node, sync-graph ESM with limits). ESM can require via createRequire, but the two systems keep separate caches.",
    },
    {
      id: "tla-free", belief: "top-level await works in any module",
      correction: "It's ESM-only — a SyntaxError in CommonJS, where the wrapper is synchronous by design.",
    },
    {
      id: "cycle-safe",
      belief: "circular imports are equally broken in both systems",
      correction: "They fail differently: CJS gives the second module a partially-filled exports object (often undefined values), while ESM gives live bindings that can hit TDZ errors if read before initialization.",
    },
  ],

  sections: [
    {
      id: "two-systems",
      title: "Two ways to say 'use this file'",
      simpler:
        "CommonJS is a phone call: you dial, the other side answers now, and you get whatever they've written on the whiteboard so far. ESM is a contract signed before anyone moves in: both sides agree on the terms up front, and updates are announced as they happen.",
      blocks: [
        text(
          "two-systems-1",
          `JavaScript has two module systems, and you'll meet both constantly.

**CommonJS (CJS)** — Node's original system, still the default for \`require()\`:

\`\`\`js
const fs = require("node:fs");
module.exports = { readConfig };
\`\`\`

**ES Modules (ESM)** — the web standard, also Node's modern default for \`.mjs\` files and \`"type": "module"\` packages:

\`\`\`js
import fs from "node:fs";
export function readConfig() {}
\`\`\`

They differ in *when* and *how* modules load, what \`this\` means, whether exports are live, and whether top-level await exists. Most confusion in real codebases comes from mixing them — or from circular imports, which exploit exactly the differences below.`,
        ),
        compare(
          "two-systems-compare",
          `// CommonJS — runtime call, snapshot exports
const { helper } = require("./helper");
module.exports = { go };`,
          `// ESM — linked before run, live bindings
import { helper } from "./helper.js";
export function go() {}`,
          "require() executes ./helper immediately and copies whatever module.exports holds at that moment. import is resolved and linked before either file runs, and the binding stays connected to the exporter's variable.",
        ),
        question(
          "q-which",
          "cjs-runtime",
          "In CommonJS, what does `module.exports = { a: 1 }` actually do?",
          {
            assign: "Replaces the exports object that require() callers receive",
            copy: "Copies { a: 1 } into every importer",
            declare: "Declares a hoisted export like ESM",
          },
          "assign",
          "module.exports starts as {} and require() returns whatever it points to when the module finishes — usually that same object.",
        ),
      ],
    },
    {
      id: "cjs-how",
      title: "How require() works under the hood",
      simpler:
        "require is like a library desk: you ask for a book, the desk hands you the same copy every time — and if the book is still being written, you get the half-finished draft.",
      blocks: [
        text(
          "cjs-how-1",
          `Node wraps every CommonJS file in a function before running it:

\`\`\`js
(function (exports, require, module, __filename, __dirname) {
  // ...your file's code...
});
\`\`\`

That's why top-level \`this\` in CJS is \`module.exports\` (an object), and why \`__dirname\` and \`__filename\` exist.

\`require(path)\` then does three things: resolves the path to a file, **checks the module cache**, and — on a miss — loads, wraps, executes and caches the module, returning \`module.exports\`. The cache is keyed by resolved filename, so requiring the same file twice returns the *same* exports object — that's how singletons work in CJS.

Because require is just a function call, it can appear anywhere — inside functions, conditionals, loops — and it runs *synchronously* in order. That's flexibility ESM doesn't have: import declarations are hoisted and can't be conditional.`,
        ),
        {
          id: "cjs-how-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The wrapper explains this and the cache explains singletons",
          source: `// Simulating what Node does to a CJS file:
const moduleCache = new Map();

function fakeRequire(id) {
  if (moduleCache.has(id)) return moduleCache.get(id);
  const module = { exports: {} };
  moduleCache.set(id, module.exports);
  // The file body would run here; it sets module.exports.
  module.exports.loaded = true;
  return module.exports;
}

const a = fakeRequire("./config");
const b = fakeRequire("./config");
console.log("same object:", a === b);
console.log("this inside wrapper is module.exports — simulated by the cache returning the live object");`,
          output: ["same object: true", "this inside wrapper is module.exports — simulated by the cache returning the live object"],
        },
        question(
          "q-cache",
          "cjs-runtime",
          "Two files both `require('./config')`. How many times does config.js's body run?",
          {
            once: "Once — the module cache returns the same exports object",
            twice: "Twice — each require re-executes",
            never: "Never — requires are lazy",
          },
          "once",
          "require caches by resolved path. Second and later requires skip execution entirely — which is also how CJS circular imports get half-built objects.",
        ),
        question(
          "q-this",
          "esm-strict",
          "What is top-level `this` inside a CommonJS module? Inside an ES module?",
          {
            both: "module.exports in CJS; undefined in ESM",
            same: "The global object in both",
            undef: "undefined in both",
          },
          "both",
          "CJS wraps the file in a function called with this=module.exports. ESM has no wrapper — top-level this is undefined, part of being strict-mode-only.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "esm-how",
      title: "How ESM links and evaluates",
      simpler:
        "ESM works like a building contract: before anyone moves in, all parties agree on names and terms. During the move-in, updates get announced live — and the whole building runs under stricter house rules.",
      blocks: [
        text(
          "esm-how-1",
          `ESM works in phases that CJS doesn't have:

1. **Parse & link** — the engine finds every \`import\`/\`export\` declaration *statically* (they must be top-level, can't be conditional or dynamic-string). It builds the module graph and resolves bindings **before any code runs**. A missing export is a link-time error — you find out before execution, not mid-run.
2. **Evaluate** — modules execute in dependency order (post-order DFS), once each. Function declarations are initialized during instantiation, so they're callable even before the module body runs.
3. **Live bindings** — an \`import { x }\` isn't a copied value; it's a live view of the exporter's \`x\`. If the exporter later does \`x = 5\`, importers see 5. \`export default\` is the exception-ish case: it exports the *value* at evaluation, though the binding itself is still live for reassignment of the local.

Other rules: ESM is **always strict mode**; file extensions are required in relative specifiers (\`"./foo.js"\`, not \`"./foo"\` — Node needs the real path); and **top-level await** is allowed, which makes that module's evaluation async and can delay its dependents.`,
        ),
        {
          id: "esm-how-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Live bindings: the importer sees updates",
          source: `// Simulating ESM live bindings:
const exporter = { count: 0 };
const importerView = {};
Object.defineProperty(importerView, "count", {
  get: () => exporter.count, // live view, not a copy
});

exporter.count = 1;
console.log("importer sees:", importerView.count);
exporter.count = 42;
console.log("after update:", importerView.count);`,
          output: ["importer sees: 1", "after update: 42"],
        },
        question(
          "q-live",
          "live-bindings",
          "An ESM importer does `import { count }` and the exporter later runs `count = 99`. What does the importer see?",
          {
            live: "99 — the binding is live, not a snapshot",
            old: "The old value — imports copy at link time",
            err: "A TypeError — exports are immutable",
          },
          "live",
          "import binds to the exporter's variable, not its value. Updates propagate — the opposite of require()'s snapshot of module.exports.",
        ),
        question(
          "q-strict",
          "esm-strict",
          "Which is true about ES modules?",
          {
            strict: "Always strict mode, top-level this is undefined, top-level await allowed",
            sloppy: "Sloppy mode like classic scripts",
            cjs: "Same rules as CommonJS",
          },
          "strict",
          "ESM was designed clean: strict mode always, no wrapper function, this is undefined, and await works at the top level.",
        ),
      ],
    },
    {
      id: "cycles",
      title: "Circular dependencies",
      simpler:
        "Two people each need the other's signature before either can sign. Whoever starts first gets an incomplete document — what they receive depends on whether the deal copies values or keeps a live phone line.",
      blocks: [
        text(
          "cycles-1",
          `Circular imports — A imports B, B imports A — are legal in both systems but break differently.

**In CJS**, whoever is required first starts executing; when it hits the circular require, the cache returns the *partially built* \`module.exports\` — often still \`{}\` or missing the later exports. B may read \`undefined\` where it expected a function. Classic symptom: \`TypeError: x is not a function\` that only appears in the circular path.

**In ESM**, bindings are live, so B can reference A's exports — *if* it doesn't touch them before A finishes initializing them. Function declarations are hoisted and safe; \`const\`/\`let\` exports hit the **temporal dead zone**: reading them before initialization throws \`ReferenceError\`. So ESM cycles often 'work' until evaluation order changes — and then explode.

The real fix in both: **break the cycle**. Move shared code to a third module, or defer the access (call it inside a function, not at module top level).`,
        ),
        {
          id: "cycles-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "CJS cycle: the second module sees a partial exports",
          source: `// Simulating a CJS cycle:
// a.js requires b.js; b.js requires a.js mid-way.
const cache = new Map();
function require_(id, body) {
  if (cache.has(id)) return cache.get(id);
  const m = { exports: {} };
  cache.set(id, m.exports); // cached BEFORE body runs — the trap
  body(m);
  return m.exports;
}

const a = require_("a", (am) => {
  const bPartial = require_("b", (bm) => {
    const aPartial = require_("a"); // cache hit: a's exports so far = {}
    bm.exports = { sawAName: aPartial.name ?? "MISSING" };
  });
  am.exports = { name: "A", bSaw: bPartial.sawAName };
});
console.log("b saw a as:", a.bSaw);`,
          output: ["b saw a as: MISSING"],
        },
        question(
          "q-cycle-cjs",
          "cycles-differ",
          "In a CJS cycle A→B→A, what does B's `require('./a')` return if A hasn't finished?",
          {
            partial: "A's module.exports as it exists so far — often {} or missing later exports",
            full: "The complete exports — the cache waits",
            err: "It throws immediately",
          },
          "partial",
          "The cache stores module.exports before the body runs, so circular requires get whatever's been assigned so far — frequently nothing.",
          { kind: "find-bug", difficulty: 3 },
        ),
        question(
          "q-cycle-esm",
          "cycles-differ",
          "In an ESM cycle, when does reading an imported `const` binding throw?",
          {
            tdz: "If it's read before the exporter finishes initializing it — the temporal dead zone",
            never: "Never — live bindings make cycles safe",
            link: "At link time, before anything runs",
          },
          "tdz",
          "ESM cycles defer the problem: bindings exist but const/let exports aren't initialized until evaluation reaches them. Function declarations are hoisted and safe; const/let aren't.",
          { difficulty: 3 },
        ),
        realCase(
          "cycles-case",
          "The import that worked until it didn't",
          "Two services imported each other for shared types and a helper. Tests passed for months.",
          "After a refactor moved one import earlier in the file, production crashed on boot with 'Cannot read properties of undefined'.",
          "The cycle meant one module always received the other's partial exports; the refactor changed evaluation order just enough to expose it.",
          "The shared helper moved to a third module both import. Cycles were banned by lint (import/no-cycle) so the next one fails review, not production.",
        ),
      ],
    },
    {
      id: "tla",
      title: "Top-level await",
      simpler:
        "Most modules are like assembled furniture: everything's built, then it's used. Top-level await lets a module pause mid-assembly to wait for a part — and everything depending on it waits too.",
      blocks: [
        text(
          "tla-1",
          `\`await\` at the top level of a module — outside any function — is **ESM-only**. CommonJS can't do it: the wrapper is synchronous by design.

\`\`\`js
// config.js (ESM)
const res = await fetch("/config.json");
export const config = await res.json();
\`\`\`

What it changes:

- The module's evaluation becomes **async**. Its dependents wait for it — the whole async subtree of the graph pauses with it.
- **Evaluation order can shift**: a module with TLA doesn't finish before siblings that come later in the graph. In cycles, TLA can turn a 'works by accident' ordering into a deadlock-ish stall or a TDZ error.
- It's how you write async initialization without an async wrapper function or an \`init()\` promise everyone must remember to await.

Node supports it in ESM; browsers support it in modules. In CJS the workaround is an async IIFE or top-level promise export — uglier and easier to forget.`,
        ),
        {
          id: "tla-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "await pauses this module; dependents wait",
          source: `const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));

async function loadConfig() {
  const theme = await wait(30, "dark");
  const locale = await wait(10, "en");
  return { theme, locale };
}

async function main() {
  // await inside a function — the same pause/resume TLA gives a module's top level:
  const config = await loadConfig();
  console.log("config ready:", config.theme, config.locale);
}
main();`,
          output: ["config ready: dark en"],
        },
        question(
          "q-tla-cjs",
          "tla-order",
          "Can a CommonJS file use top-level await?",
          {
            no: "No — it's ESM-only; CJS would need an async IIFE or .then()",
            yes: "Yes — require() supports await",
            node: "Only in Node, not browsers",
          },
          "no",
          "CJS wraps files in a synchronous function. Top-level await needs the module system's async evaluation — an ESM feature.",
        ),
        question(
          "q-tla-order",
          "tla-order",
          "Module A has top-level await; module B imports A and C, and C is slow. What happens to B's evaluation?",
          {
            waita: "B waits for A's async evaluation before finishing — the await propagates up the dependency graph",
            parallel: "B runs in parallel with A anyway",
            skip: "B skips A's unfinished exports",
          },
          "waita",
          "A module that awaits at top level doesn't complete evaluation until the await resolves — and everything depending on it waits in turn. That's powerful for init, dangerous in cycles.",
          { difficulty: 3 },
        ),
      ],
    },
    {
      id: "interop",
      title: "Mixing them: .cjs, .mjs, package.json type",
      simpler:
        "Node decides which system a file speaks by its filename or the package's type field. ESM can read CJS; CJS mostly can't read ESM — except through a narrow synchronous window.",
      blocks: [
        text(
          "interop-1",
          `Node picks the module system per file:

- \`.mjs\` → always ESM; \`.cjs\` → always CJS
- \`.js\` → whatever the nearest \`package.json\` \`"type"\` says (\`"module"\` → ESM, absent/\`"commonjs"\` → CJS)

**Interop rules:**

- **ESM importing CJS**: works — \`import pkg from "./cjs.cjs"\` gives \`module.exports\` as default, and Node's cjs-module-lexer statically detects named exports when it can. \`import fs from "node:fs"\` is exactly this.
- **CJS requiring ESM**: historically impossible (require is sync, ESM can be async). Node 22+ added \`require(esm)\` for modules **without top-level await** — it loads them synchronously. With TLA it throws \`ERR_REQUIRE_ASYNC_MODULE\`.
- **Two caches**: the same file can't be both — but a CJS file and an ESM file importing each other get *separate* module instances, a subtle source of 'why are there two copies' bugs.
- Bundlers blur this further: they compile ESM to whatever the target needs, so 'is this ESM or CJS' often means 'what does the bundler emit'.`,
        ),
        question(
          "q-type",
          "cjs-runtime",
          "A package has `\"type\": \"module\"` in package.json and a file utils.js with `module.exports = {}`. What happens?",
          {
            err: "It breaks — .js is treated as ESM, where module/exports/require don't exist",
            cjs: "It works — .js is always CJS",
            auto: "Node detects the syntax and switches",
          },
          "err",
          "The type field decides .js files' system. module.exports in an ESM file is a ReferenceError — rename to .cjs or use export.",
          { kind: "find-bug", difficulty: 2 },
        ),
        question(
          "q-require-esm",
          "esm-strict",
          "In Node 22+, when can require() load an ES module?",
          {
            sync: "When the ESM has no top-level await — its graph must evaluate synchronously",
            always: "Always — require supports ESM now",
            never: "Never — the systems can't mix",
          },
          "sync",
          "require(esm) works only for async-free module graphs. Top-level await makes evaluation async, which require can't wait for — ERR_REQUIRE_ASYNC_MODULE.",
          { difficulty: 3 },
        ),
        realCase(
          "interop-case",
          "The two copies of the store",
          "An app had store.cjs (CJS) and store.mjs (ESM) versions of the same state module, with files on both sides importing 'the store'.",
          "State updates in one half were invisible to the other — the classic 'why didn't it re-render' bug.",
          "CJS and ESM keep separate module caches; the two files were different module instances even though they looked like the same code.",
          "The duplicate was deleted; everything imports the single ESM store. A lint rule now blocks new .cjs files outside config tooling.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "ESM for new code: static imports, live bindings, top-level await, browser-native",
      "require()/CJS when consuming older packages or in synchronous-only contexts",
      "createRequire when an ESM file genuinely needs a CJS-only dependency",
      "Explicit .mjs/.cjs or \"type\" when a package mixes both",
    ],
    avoid: [
      "Circular imports in either system — extract shared code to a third module",
      "Reading imported bindings at module top level in a cycle (TDZ risk)",
      "Top-level await in modules that sit inside cycles or need predictable sync init",
      "Assuming require() snapshots and import copies — the binding semantics differ",
    ],
  },

  explain: {
    prompt: "How do CommonJS and ESM differ in when modules load, what exports mean, and how circular dependencies behave in each?",
    modelAnswer:
      "CommonJS runs require() as an ordinary synchronous call: the file is wrapped in a function, module.exports is the export object, and importers get whatever it holds at require time — a snapshot, cached per path. ESM links all import/export declarations before evaluation: bindings are resolved statically, hoisted, and live — importers see the exporter's current values, modules are always strict mode with undefined top-level this, and top-level await is allowed making evaluation async. In a circular import, CJS hands the second module a partially-built exports object — often undefined values — while ESM gives live bindings that work for hoisted functions but throw TDZ ReferenceErrors if a const/let export is read before initialization. The fix for cycles in both is the same: break the cycle with a shared third module. Interop is asymmetric: ESM can import CJS, and Node 22+ can require() ESM only when its graph has no top-level await.",
  },

  reviewQuestions: [
    reviewQuestion("r-snapshot", "cjs-runtime", "require() returns what, exactly?", { snap: "module.exports as it exists when require runs — cached per resolved path", live: "A live binding like ESM", copy: "A deep copy of the module" }, "snap", "CJS importers get the exports object at call time; later mutations to it are visible only because it's the same object, not because it's live-bound."),
    reviewQuestion("r-live", "live-bindings", "import { x } then exporter sets x = 5. Importer sees?", { five: "5 — bindings are live views of the exporter's variables", old: "The old value", err: "TypeError" }, "five", "ESM imports bind to variables, not values."),
    reviewQuestion("r-strict", "esm-strict", "Top-level this in an ES module is?", { undef: "undefined — ESM is strict mode with no wrapper", global: "The global object", exports: "module.exports" }, "undef", "No wrapper function means no this — strict mode keeps it undefined."),
    reviewQuestion("r-cycle", "cycles-differ", "CJS cycle: B requires A while A is mid-load. B gets?", { partial: "A's partial module.exports — often {} or missing later exports", full: "Complete exports after waiting", err: "Immediate throw" }, "partial", "The cache stores exports before the body finishes — circular requires see the half-built object."),
    reviewQuestion("r-tla", "tla-order", "Where is top-level await legal?", { esm: "ES modules only — CJS is synchronous by design", both: "Both systems", cjs: "CommonJS only" }, "esm", "TLA needs async module evaluation, an ESM feature."),
    reviewQuestion("r-require-esm", "esm-strict", "Node 22 require() of an ES module fails when?", { tla: "The ESM graph uses top-level await — evaluation would be async", always: "Always — require can't load ESM", never: "It never fails" }, "tla", "require(esm) works only for synchronously-evaluable graphs; TLA makes it async → ERR_REQUIRE_ASYNC_MODULE."),
  ],

  summary: [
    "CJS: require() is a runtime call; module.exports is the export object; cached per path",
    "ESM: import/export link before evaluation; bindings are live, not snapshots",
    "ESM is always strict mode; top-level this is undefined",
    "Top-level await is ESM-only and pauses the whole dependent graph",
    "CJS cycles give partial exports objects; ESM cycles risk TDZ errors",
    "ESM imports CJS freely; require(esm) needs a TLA-free graph (Node 22+)",
  ],

  sources: [
    { label: "MDN: JavaScript modules", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules" },
    { label: "Node.js: Modules: CommonJS modules", url: "https://nodejs.org/api/modules.html#modules-commonjs-modules" },
    { label: "Node.js: ECMAScript modules", url: "https://nodejs.org/api/esm.html" },
    { label: "Node.js: require(esm)", url: "https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require" },
    { label: "javascript.info: Modules", url: "https://javascript.info/modules" },
    { label: "MDN: import", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import" },
  ],
};
