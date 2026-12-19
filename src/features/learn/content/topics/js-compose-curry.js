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
  topicId: "js-compose-curry",
  title: "compose, pipe, and currying",
  mystery:
    "You have five small functions that each do one thing — trim, lowercase, slugify, cap length, add prefix. Chaining them inline is unreadable. There's a way to build the pipeline once and reuse it everywhere. What is it?",
  minutes: 20,
  lang: "js",
  requires: ["js-functions"],

  shortAnswer:
    "compose and pipe combine functions into pipelines: compose applies right-to-left, pipe left-to-right. Currying turns a multi-argument function into a chain of single-argument functions, letting you pre-fill arguments and build specialized versions on the fly.",

  ideas: [
    { id: "compose-vs-pipe", text: "compose(f,g)(x) = f(g(x)) right-to-left; pipe runs left-to-right" },
    { id: "pipeline-value", text: "Pipelines make data flow explicit and each step independently testable" },
    { id: "currying", text: "Currying splits f(a,b,c) into f(a)(b)(c) — partial application one arg at a time" },
    { id: "partial-vs-curry", text: "Partial application fixes some args; currying fixes them strictly left-to-right" },
    { id: "fp-in-js", text: "These patterns pay off in reducers, middleware, and point-free style — not everywhere" },
  ],

  misconceptions: [
    {
      id: "compose-order",
      belief: "compose applies functions left to right, like reading",
      correction: "compose(f, g)(x) means f(g(x)) — right to left, like math notation. pipe is the left-to-right one.",
    },
    {
      id: "curry-everything",
      belief: "Currying every function makes code better",
      correction: "Currying shines for factories and partial application. Forcing it everywhere adds noise — use it where reuse justifies it.",
    },
    {
      id: "partial-same",
      belief: "Currying and partial application are identical",
      correction: "Partial application can fix any arguments in any positions; currying only fixes from the left, one at a time.",
    },
    {
      id: "pointfree-magic",
      belief: "Point-free style (no explicit variable) is always clearer",
      correction: "Point-free shines for composition but obscures data flow in complex cases. Name the variable when clarity needs it.",
    },
  ],

  sections: [
    {
      id: "compose-pipe",
      title: "compose vs pipe: two directions, one idea",
      simpler:
        "Think of an assembly line. pipe feeds the widget left-to-right in the order you listed; compose feeds it right-to-left, math-style.",
      blocks: [
        text(
          "cp-1",
          `Both take functions and return a function:

- **pipe(f, g, h)(x)** = h(g(f(x))) — left to right, like the data flowing through stations.
- **compose(f, g, h)(x)** = f(g(h(x))) — right to left, like nested calls f(g(h(x))).

Neither is built into JavaScript — they're 5-line helpers (Ramda, lodash/fp ship them). The value isn't the helper; it's the **discipline**: each step is a named, testable function, and the pipeline reads as a sentence: 'trim, then lowercase, then slugify'.`,
        ),
        code(
          "cp-code",
          "js",
          true,
          `const pipe = (...fns) => (x) => fns.reduce((v, f) => f(v), x);
const compose = (...fns) => (x) => fns.reduceRight((v, f) => f(v), x);

const trim = (s) => s.trim();
const lower = (s) => s.toLowerCase();
const exclaim = (s) => s + "!";

const shout = pipe(trim, lower, exclaim);
const shoutMath = compose(exclaim, lower, trim); // same pipeline, math order

console.log(shout("  HELLO  "));
console.log(shoutMath("  HELLO  "));`,
          ["hello!", "hello!"],
          "Same result — the argument order differs, the output doesn't",
        ),
        question(
          "cp-q",
          "compose-vs-pipe",
          "compose(add1, double, add2)(10) evaluates as…",
          {
            math: "add1(double(add2(10))) = 25",
            pipe: "add2(double(add1(10))) = 24",
            seq: "((add1 + double) + add2)(10) — nonsense",
          },
          "math",
          "compose is right-to-left like nested calls f(g(h(x))): add2(10)=12, double=24, add1=25.",
        ),
      ],
    },
    {
      id: "currying",
      title: "Currying: one argument at a time",
      simpler:
        "A curried function is a vending machine that dispenses the next step: insert the first coin, get a machine that wants the second coin, and so on until the snack drops.",
      blocks: [
        text(
          "curry-1",
          `**f(a, b, c)** can be rewritten as **f(a)(b)(c)** — each call takes one argument and returns a function wanting the next. Only when all args arrive does the real work run.

The payoff: **partial application**. \`const add5 = add(5)\` gives you a ready-made 'add 5' function. Build specialized versions of generic tools: \`fetchWithAuth(token)\`, \`validateWith(schema)\`, \`multiplyBy(factor)\`.

JS has no built-in curry — Ramda's \`curry\` or a 6-line helper does it. Arity matters: currying assumes fixed argument count.`,
        ),
        code(
          "curry-code",
          "js",
          true,
          `// manual curry of a 3-arg function
const makeUrl = (protocol) => (host) => (path) =>
  protocol + "://" + host + path;

const https = makeUrl("https");
const api = https("api.example.com");
console.log(api("/users"));
console.log(api("/orders")); // same host, new path — no re-specifying

// generic curry helper
const curry = (fn) => function curried(...args) {
  return args.length >= fn.length
    ? fn(...args)
    : (...more) => curried(...args, ...more);
};
const add3 = curry((a, b, c) => a + b + c);
console.log(add3(1)(2)(3), add3(1, 2)(3));`,
          ["https://api.example.com/users", "https://api.example.com/orders", "6 6"],
          "Each step returns a function until enough args arrive",
        ),
        compare(
          "curry-compare",
          `// partial application: fix any args, any order
const greet = (greeting, name, punct) => greeting + ", " + name + punct;
const hiAnn = greet.bind(null, "Hi", "Ann"); // fixed first TWO args
hiAnn("!"); // "Hi, Ann!" — punct still open`,
          `// currying: fix from the LEFT, one at a time
const greetC = (greeting) => (name) => (punct) =>
  greeting + ", " + name + punct;
greetC("Hi")("Ann")("!");`,
          "bind/fix can skip around; curry is strictly left-to-right. Same goal — reusable partial functions — different mechanics.",
        ),
        question(
          "curry-q",
          "currying",
          "const multiply = curry((a, b) => a * b); what is multiply(3)?",
          {
            fn: "A function waiting for b — multiply(3)(4) === 12",
            num: "3 — a is stored and b defaults to 1",
            err: "An error — not enough arguments",
          },
          "fn",
          "A curried call with fewer than arity args returns a function, not a value. multiply(3) is 'multiply by 3, waiting for the other factor'.",
        ),
      ],
    },
    {
      id: "when-fp",
      title: "Where this pays off in real JS",
      simpler:
        "FP patterns aren't a religion — they're a toolbelt. They shine where data flows through transformations: reducers, middleware chains, data pipelines. They add ceremony where a plain loop is clearer.",
      blocks: [
        text(
          "fp-1",
          `Real homes for compose/pipe/curry:

- **Data pipelines**: ETL scripts, build steps, request → transform → respond chains.
- **Middleware**: Express/Koa-style \`compose(middlewares)\` is exactly this pattern.
- **Reducer factories**: currying builds specialized reducers — \`withLogging(reducer)\`, \`withUndo(reducer)\`.
- **Point-free style**: \`const getActiveEmails = pipe(filter(isActive), map(getEmail))\` reads as a sentence.

Where to skip it: one-off scripts, hot loops where closure overhead matters, and anywhere a named variable would explain the data better than point-free cleverness.`,
        ),
        realCase(
          "slug-pipeline",
          "The slugifier that grew legs",
          "A CMS needed titles turned into URL slugs: trim, lowercase, replace spaces, strip punctuation, cap at 60 chars, prepend date. The inline chain was 6 nested calls deep and copy-pasted in three places.",
          "A bug fix to 'strip punctuation' had to be applied in three spots; one was missed.",
          "Duplicated inline logic drifted — the pipeline existed as a concept but not as a named, tested unit.",
          "Extracted each step as a named pure function and composed them once: const slugify = pipe(trim, lower, depunctuate, spacesToDash, cap(60), addDate). One definition, three call sites, unit-testable steps.",
        ),
        question(
          "fp-q",
          "fp-in-js",
          "Which is the best use of currying here?",
          {
            factory: "const withAuth = (token) => (req) => fetch(url, { headers: auth(token) }) — specialized request maker",
            loop: "Curried loop counters for a for-loop",
            class: "Curried class methods",
          },
          "factory",
          "Currying excels at factories: fix the stable argument (token), get a reusable specialized function. Loops and classes gain nothing.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Building reusable data pipelines or transform chains",
      "Creating specialized function factories (auth'd fetch, validated input)",
      "Reading point-free code in FP-style codebases (Ramda, middleware)",
    ],
    avoid: [
      "Simple scripts where a loop or direct calls are clearer",
      "Hot paths where extra closures measurably matter",
      "Dogmatic point-free style that hides the data",
    ],
  },

  explain: {
    prompt: "Explain the difference between compose and pipe, and give one real use for currying.",
    modelAnswer:
      "compose(f,g,h)(x) = f(g(h(x))) applies right-to-left like nested calls; pipe applies left-to-right like a pipeline. Both just combine functions — the win is named, testable steps. Currying turns f(a,b,c) into f(a)(b)(c), enabling partial application: const getUser = fetchUserWith(token) gives a ready 'fetch as this user' function.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-order",
      "compose-vs-pipe",
      "pipe(trim, lower)(\"  HI \") runs which function first?",
      {
        trim: "trim — pipe is left-to-right",
        lower: "lower — pipe is right-to-left",
        both: "Both simultaneously",
      },
      "trim",
      "pipe feeds data left-to-right; compose is the right-to-left (math) version.",
    ),
    reviewQuestion(
      "rq-curry",
      "currying",
      "add(2) on a curried add(a,b) returns…",
      {
        fn: "A function waiting for b",
        num: "The number 2",
        err: "An error for missing args",
      },
      "fn",
      "Incomplete curried calls return functions, not values — that's what enables partial application.",
    ),
    reviewQuestion(
      "rq-partial",
      "partial-vs-curry",
      "How does partial application differ from currying?",
      {
        any: "Partial can fix any args in any positions; curry fixes strictly left-to-right, one at a time",
        same: "They're identical",
        reverse: "Partial works right-to-left",
      },
      "any",
      "bind-style partial application is flexible; currying is the disciplined left-to-right special case.",
    ),
    reviewQuestion(
      "rq-pipeline",
      "pipeline-value",
      "The main benefit of a composed pipeline over nested calls?",
      {
        named: "Each step is a named, testable function and the flow reads as data transformation",
        speed: "It always runs faster",
        shorter: "It produces shorter code always",
      },
      "named",
      "The payoff is structure and testability, not brevity — sometimes the pipeline is longer but clearer.",
    ),
    reviewQuestion(
      "rq-when",
      "fp-in-js",
      "Where does currying NOT pay off?",
      {
        loop: "Simple loops and one-off scripts",
        factory: "Function factories like auth'd fetch",
        middleware: "Middleware composition",
      },
      "loop",
      "Currying earns its keep for reusable partial functions; forcing it elsewhere adds ceremony without benefit.",
    ),
  ],

  summary: [
    "pipe = left-to-right, compose = right-to-left; both combine functions into pipelines.",
    "Pipelines make each step named, testable, and the flow readable.",
    "Currying splits f(a,b,c) into f(a)(b)(c); incomplete calls return functions.",
    "Partial application (bind-style) is more flexible than currying's left-to-right rule.",
    "Best homes: data pipelines, middleware, reducer factories — not every function.",
    "Point-free style clarifies composition but can obscure data flow; name variables when needed.",
  ],

  sources: [
    { label: "MDN — Function.prototype.bind (partial application)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind" },
    { label: "Ramda — compose/pipe docs", url: "https://ramdajs.com/docs/#compose" },
    { label: "lodash/fp — iteratee-first, cap args", url: "https://lodash.com/docs/4.17.15#curry" },
    { label: "Eric Elliott — Composing functions", url: "https://medium.com/javascript-scene/master-the-javascript-interview-compose-functions-eedf9dd2b1d3" },
    { label: "MDN — Currying (functional programming)", url: "https://developer.mozilla.org/en-US/docs/Glossary/Currying" },
  ],
};
