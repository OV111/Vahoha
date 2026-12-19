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
  topicId: "js-bundling",
  title: "Bundlers, Vite, and tree shaking",
  mystery:
    "Your app imports one function from a 2 MB date library, yet the shipped JavaScript is 40 KB. Nobody deleted the other functions by hand. Where did they go?",
  minutes: 25,
  lang: "js",
  requires: ["js-modules"],

  shortAnswer:
    "A bundler resolves your whole import graph, rewrites it into files the browser can load, and — for production — minifies and tree-shakes it. Tree shaking drops exports you never import, but only when the module system lets the bundler prove they are unused, which is why it needs ESM.",

  ideas: [
    { id: "module-graph", text: "A bundler walks the import graph and emits a small number of loadable files" },
    { id: "tree-shaking", text: "Unused exports are dropped at build time via static analysis of ESM imports" },
    { id: "esm-only", text: "Tree shaking needs statically analyzable imports — ESM yes, CommonJS no" },
    { id: "dev-vs-build", text: "Dev servers optimize for fast startup and HMR; builds optimize for size and speed" },
    { id: "side-effects", text: "The sideEffects flag and package boundaries decide what is safe to drop" },
  ],

  misconceptions: [
    {
      id: "concat-files",
      belief: "A bundler just concatenates your files into one big script",
      correction: "It resolves the import graph, rewrites module boundaries into its own runtime, scopes every module, and can split the output into chunks.",
    },
    {
      id: "shake-anything",
      belief: "Tree shaking works on any dependency, including CommonJS",
      correction: "require() calls are runtime function calls the bundler cannot analyze. CJS deps are usually included whole — which is why ESM-only packages tree-shake better.",
    },
    {
      id: "minify-equals-shake",
      belief: "Minification and tree shaking are the same thing",
      correction: "Minifiers rename variables and strip whitespace. Tree shaking removes whole unused exports before that — different passes, different wins.",
    },
    {
      id: "dev-serves-bundle",
      belief: "The dev server serves the same bundle as the production build",
      correction: "Vite dev serves native ES modules transformed on the fly for speed; only the production build runs the full Rollup pipeline with tree shaking.",
    },
  ],

  sections: [
    {
      id: "why-bundle",
      title: "Why browsers need a bundler at all",
      simpler:
        "Imagine ordering from fifty suppliers with one delivery each — slow and chaotic. A bundler is the consolidator: it picks up everything, repacks it into a few boxes, and labels each item.",
      blocks: [
        text(
          "why-1",
          `Three problems push code into a bundler. **Requests**: a page made of 500 module files means 500 HTTP requests — bundlers emit a handful. **Module systems**: npm packages use ESM or CommonJS; browsers historically only understood classic scripts — the bundler normalizes everything. **Scope**: every module file shares no globals by accident, and the bundler enforces that isolation.

The bundler builds a **module graph**: start at the entry, follow every import, and record what each module imports and exports.`,
        ),
        code(
          "graph-code",
          "js",
          true,
          `// A tiny module graph, acted out
const modules = {
  "app.js": ["./ui.js", "./api.js"],
  "ui.js": ["./format.js"],
  "api.js": ["./format.js"],
  "format.js": [],
};

const seen = new Set();
const queue = ["app.js"];
while (queue.length) {
  const m = queue.shift();
  if (seen.has(m)) continue;
  seen.add(m);
  queue.push(...modules[m]);
}
console.log("files a browser would fetch:", seen.size);
console.log("bundled requests needed: 1 (plus shared chunks)");`,
          ["files a browser would fetch: 4", "bundled requests needed: 1 (plus shared chunks)"],
          "One entry can pull dozens of files; the bundler collapses them",
        ),
        question(
          "graph-q",
          "module-graph",
          "app.js imports ui.js and api.js; both import format.js. Without bundling, how many module requests does the browser make?",
          {
            four: "4 — every file is fetched once",
            two: "2 — only direct imports of app.js",
            one: "1 — the browser dedupes automatically",
          },
          "four",
          "Each module is a separate request (though the browser may cache format.js once). The bundler's job is to collapse this graph.",
        ),
      ],
    },
    {
      id: "tree-shaking",
      title: "Tree shaking: deleting what you never import",
      simpler:
        "Tree shaking is the warehouse that, after reading your packing list, sends back every box you didn't order — but only if the labels are legible. ESM labels are legible; CommonJS labels are handwriting.",
      blocks: [
        text(
          "shake-1",
          `ESM imports are **static**: \`import { formatDate } from "date-lib"\` is visible before any code runs. The bundler can build the export→import map and prove which exports are reachable from your entry. Anything unreachable — and free of side effects — is dropped.

Three things decide how much shakes off:
- **ESM vs CJS**: \`require()\` is a runtime call; the bundler cannot know which exports you use.
- **\`sideEffects\`**: a package.json flag telling the bundler 'importing this module runs no side effects, safe to drop'.
- **Re-exports**: \`export * from\` chains can hide usage, so bundlers trace them carefully.`,
        ),
        code(
          "shake-code",
          "js",
          true,
          `// Simulating tree shaking: keep only exports you import
const lib = {
  formatDate: () => "date",
  parseDate: () => "parsed",
  heavyChart: () => "chart",
  heavyTable: () => "table",
};
const used = new Set(["formatDate"]); // what app.js imports

let kept = 0, dropped = 0;
for (const name of Object.keys(lib)) {
  used.has(name) ? kept++ : dropped++;
}
console.log("exports kept:", kept, "dropped:", dropped);`,
          ["exports kept: 1 dropped: 3"],
          "Real bundlers do this on the module graph before minification",
        ),
        compare(
          "shake-compare",
          `import moment from "moment";   // CJS: bundler includes ~all of it
moment().format("YYYY")`,
          `import { format } from "date-fns";  // ESM: unused helpers drop out
format(new Date(), "yyyy")`,
          "date-fns is ESM with per-function modules, so the bundler keeps only format. moment is a single CJS object — nearly everything ships.",
        ),
        question(
          "shake-q",
          "tree-shaking",
          "A dependency's package.json has \"sideEffects\": false, but one module secretly calls console.log on import. What happens?",
          {
            dropped: "The bundler may drop it — and the log disappears, a real bug",
            kept: "The bundler always keeps side-effecting modules",
            error: "The build fails on the flag mismatch",
          },
          "dropped",
          "sideEffects:false is a promise from the package author. If it's wrong, tree shaking removes code that mattered — the flag must be accurate.",
        ),
        realCase(
          "lodash-bloat",
          "The 500 KB import that shipped 3 KB",
          "A dashboard imported { debounce } from lodash and the initial bundle grew by ~70 KB gzipped.",
          "Lighthouse flagged a huge main-thread task on load for a feature used on one page.",
          "lodash's main entry is a CJS-style mega-module; importing one helper pulled the whole library into the graph.",
          "Switch to the ESM per-method entry points (lodash-es or native utils) so tree shaking can drop everything else.",
        ),
      ],
    },
    {
      id: "vite",
      title: "Vite: fast dev, real build",
      simpler:
        "Vite splits the job in two: in development it serves your modules natively to the browser — no bundle step, instant start; in production it runs Rollup to emit optimized chunks.",
      blocks: [
        text(
          "vite-1",
          `**Dev**: Vite serves your source files as native ES modules. The browser requests each module on demand; Vite transforms JSX/TS on the fly with **esbuild** (very fast, written in Go). Bare imports like \`react\` are pre-bundled once into \`node_modules/.vite\` (**dep optimization**) because browsers can't resolve bare specifiers.

**Build**: \`vite build\` hands the module graph to **Rollup**, which bundles, tree-shakes, minifies (esbuild by default) and code-splits dynamic imports into separate chunks.

**HMR**: when a file changes, Vite pushes an update over WebSocket; for most files only that module reloads — no full refresh.`,
        ),
        code(
          "vite-code",
          "js",
          true,
          `// What the browser sees in dev vs what the build emits
const dev = {
  requests: ["/src/main.js", "/src/App.jsx", "/node_modules/.vite/react.js"],
  transform: "on the fly, per request",
};
const prod = {
  requests: ["/assets/index-abc123.js", "/assets/vendor-def456.js"],
  transform: "Rollup bundle + tree shake + minify + split",
};
console.log("dev requests:", dev.requests.length);
console.log("prod requests:", prod.requests.length);
console.log("prod total modules inlined:", 3, "->", 2, "files");
`,
          ["dev requests: 3", "prod requests: 2", "prod total modules inlined: 3 -> 2 files"],
          "Dev trades requests for zero build time; prod trades requests for payload",
        ),
        question(
          "vite-q",
          "dev-vs-build",
          "Why does vite dev pre-bundle dependencies into node_modules/.vite?",
          {
            bare: "Browsers can't resolve bare specifiers like 'react' — they need URLs",
            speed: "Pre-bundling is faster than serving each dep file",
            cache: "It is only a cache for production builds",
          },
          "bare",
          "ESM in the browser requires full URLs or relative paths. Vite rewrites bare imports to optimized dep bundles once, then serves them.",
        ),
      ],
    },
    {
      id: "splitting",
      title: "Code splitting and dynamic import()",
      simpler:
        "Instead of one shipping container, split the cargo: heavy features travel in their own crates that load only when needed — like a trailer hitched only for the trip that needs it.",
      blocks: [
        text(
          "split-1",
          `\`import()\` is a function, not a statement: it returns a promise for the module and tells the bundler 'make this a separate chunk, load it on demand'. Vite/ Rollup emit it as its own file with a hashed name.

Static \`import\` at the top of a file lands in the entry chunk — loaded eagerly. Dynamic \`import()\` inside a click handler or route lands in a lazy chunk — fetched only when called.

This pairs with tree shaking: the entry stays small, and each feature pays its own bytes only when used.`,
        ),
        code(
          "split-code",
          "js",
          true,
          `// import() defers the load; static import does not
let chartLoaded = false;
const loadChart = () => {
  // stands for: const m = await import("./chart.js")
  chartLoaded = true;
  return "chart chunk fetched";
};

console.log("on page load: chartLoaded =", chartLoaded);
loadChart();
console.log("after click: chartLoaded =", chartLoaded);`,
          ["on page load: chartLoaded = false", "after click: chartLoaded = true"],
          "The chunk request fires when loadChart runs, not at startup",
        ),
        question(
          "split-q",
          "dev-vs-build",
          "Which import creates a separate lazy chunk in a Vite build?",
          {
            dyn: "const m = await import('./chart.js') inside a handler",
            stat: "import { chart } from './chart.js' at the top of the file",
            both: "Both are split equally",
          },
          "dyn",
          "Static imports are part of the eager module graph; only dynamic import() marks a boundary the bundler splits on.",
        ),
        realCase(
          "editor-bundle",
          "The editor that loaded a PDF engine for everyone",
          "A docs app statically imported its PDF viewer on the main page so the preview button felt instant.",
          "Every visitor downloaded ~800 KB of PDF.js before seeing the document list.",
          "The static import pulled the whole viewer into the entry chunk — tree shaking can't drop code you do import.",
          "Replace it with import('./pdf-viewer.js') inside the preview click handler; the chunk loads only for users who open a PDF.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Reading bundle output or wondering why a dependency is huge",
      "Deciding between static and dynamic imports for a feature",
      "Debugging 'works in dev, missing in prod' tree-shaking bugs",
    ],
    avoid: [
      "Writing framework code — Vite/React specifics live in their own topics",
      "Deep Rollup plugin authoring or bundler internals beyond this level",
    ],
  },

  explain: {
    prompt: "Explain why the same import can ship 70 KB in one setup and 3 KB in another.",
    modelAnswer:
      "It depends on module format and granularity. A single CommonJS mega-module can't be analyzed, so the bundler includes all of it. An ESM package with per-function modules plus sideEffects:false lets the bundler prove only the imported exports are reachable and drop the rest — minification then shrinks what remains.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-graph",
      "module-graph",
      "What does a bundler build before it can emit output?",
      {
        graph: "The module graph — every file reachable from the entry",
        html: "The HTML page and its script tags",
        css: "Only the CSS files",
      },
      "graph",
      "Bundling starts from the entry and follows imports to map the full dependency graph.",
    ),
    reviewQuestion(
      "rq-shake",
      "tree-shaking",
      "Why can't tree shaking remove unused exports from a CommonJS module?",
      {
        runtime: "require() is a runtime call — usage isn't statically knowable",
        size: "CJS modules are always small anyway",
        esm: "CJS has no exports at all",
      },
      "runtime",
      "The bundler needs static import statements to prove which exports are used; require() hides that until runtime.",
    ),
    reviewQuestion(
      "rq-sidefx",
      "side-effects",
      "A package marks sideEffects:false but a module mutates a global on import. Risk?",
      {
        drop: "Tree shaking may delete the module and the mutation never runs",
        safe: "No risk — the flag only affects minification",
        warn: "The build prints a warning",
      },
      "drop",
      "The flag is a promise that importing runs no side effects; a false promise means real code gets dropped.",
    ),
    reviewQuestion(
      "rq-vite",
      "dev-vs-build",
      "What does Vite dev serve for bare imports like 'react'?",
      {
        pre: "Pre-bundled deps from node_modules/.vite with rewritten URLs",
        raw: "The raw CommonJS source, untransformed",
        proxy: "A proxy to the npm registry",
      },
      "pre",
      "Browsers can't resolve bare specifiers; Vite optimizes deps once into .vite and serves those.",
    ),
    reviewQuestion(
      "rq-split",
      "dev-vs-build",
      "import('./chart.js') inside a click handler produces…",
      {
        lazy: "A separate chunk fetched on first call",
        eager: "Code inlined into the entry chunk",
        error: "A syntax error — import must be static",
      },
      "lazy",
      "Dynamic import is the bundler's code-splitting boundary: the chunk loads when the promise is created.",
    ),
  ],

  summary: [
    "A bundler walks the import graph and collapses many module requests into few files.",
    "Tree shaking drops unreachable exports — it needs ESM's static imports and honest sideEffects flags.",
    "CommonJS deps can't be shaken; they ship whole.",
    "Minification renames and strips; tree shaking deletes — different passes.",
    "Vite dev serves native ESM with on-the-fly transforms and pre-bundled deps; vite build runs Rollup for production.",
    "import() creates lazy chunks; static imports stay in the eager entry.",
  ],

  sources: [
    { label: "Vite — Guide: Dependency Pre-Bundling", url: "https://vite.dev/guide/dep-pre-bundling" },
    { label: "Vite — Features: Production Build", url: "https://vite.dev/guide/build" },
    { label: "Rollup — Tree Shaking", url: "https://rollupjs.org/configuration-options/#treeshake" },
    { label: "webpack — Tree Shaking", url: "https://webpack.js.org/guides/tree-shaking/" },
    { label: "MDN — import() dynamic import", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import" },
    { label: "esbuild — Content Types", url: "https://esbuild.github.io/content-types/" },
    { label: "web.dev — Reduce JavaScript payloads", url: "https://web.dev/articles/reduce-javascript-payloads" },
  ],
};
