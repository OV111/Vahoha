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
  topicId: "js-errors",
  title: "Errors, stack traces, and source maps",
  mystery:
    "Your error says 'Cannot read properties of undefined' and points at a line that looks perfectly fine — in a minified file where every line is 40,000 characters long. The real bug is three files away. What went wrong?",
  minutes: 25,
  lang: "js",
  requires: ["js-basics"],

  shortAnswer:
    "Errors are objects from a class hierarchy — TypeError, ReferenceError and friends all extend Error — thrown with throw and caught with try/catch. The stack trace is a snapshot of the call stack at the moment the error was created. Source maps translate minified positions back to your real files.",

  ideas: [
    { id: "error-family", text: "Built-in error types form a hierarchy under Error and carry a .name" },
    { id: "throw-error", text: "Always throw Error objects, never strings or numbers" },
    { id: "stack-snapshot", text: "err.stack is captured when the Error is constructed, not when caught" },
    { id: "source-maps", text: "Source maps translate generated/minified positions back to original source" },
    { id: "cause-chain", text: "error.cause chains a low-level failure to its context" },
  ],

  misconceptions: [
    {
      id: "throw-string",
      belief: "throw \"something broke\" is fine — an error is an error",
      correction: "Strings have no stack, no name, no instanceof. catch gets a bare string and you lose the call site entirely.",
    },
    {
      id: "stack-is-live",
      belief: "err.stack shows the stack at the moment you read it",
      correction: "The stack is captured when the Error object is constructed — usually inside the throw site. Reading it later shows that original stack.",
    },
    {
      id: "catch-all-safe",
      belief: "A broad catch (e) {} makes code robust",
      correction: "It hides bugs. Catch specific types when you can handle them; let the rest propagate to an error boundary or crash loudly in dev.",
    },
    {
      id: "minified-stack",
      belief: "A stack trace always points at the buggy line",
      correction: "In production the trace points into the bundle. Without source maps you get line 1, column 40000 — useless.",
    },
  ],

  sections: [
    {
      id: "family",
      title: "The Error family tree",
      simpler:
        "Error is the trunk; TypeError, ReferenceError, SyntaxError and the rest are branches. Each branch means a different kind of mistake, and catch can tell them apart with instanceof.",
      blocks: [
        text(
          "family-1",
          `Every built-in error extends **Error**. The ones you'll meet daily:

- **TypeError** — wrong type: calling undefined, reading a property of null
- **ReferenceError** — a name that doesn't exist (typo, missing import)
- **SyntaxError** — code that can't parse (usually at load time)
- **RangeError** — a value outside the allowed range (recursion depth, bad radix)
- **URIError / EvalError** — decodeURI / eval misuse
- **AggregateError** — several errors at once (Promise.any)

Custom errors extend Error too: \`class ApiError extends Error { ... }\` with a \`name\` so logs stay readable.`,
        ),
        code(
          "family-code",
          "js",
          true,
          `function classify(fn) {
  try {
    fn();
    return "no error";
  } catch (e) {
    return e.name + " | instanceof Error: " + (e instanceof Error);
  }
}

console.log(classify(() => null.x));            // TypeError
console.log(classify(() => missingName));       // ReferenceError
console.log(classify(() => new Array(-1)));     // RangeError
console.log(classify(() => { throw "oops"; })); // plain string
console.log(classify(() => 1 + 1));`,
          [
            "TypeError | instanceof Error: true",
            "ReferenceError | instanceof Error: true",
            "RangeError | instanceof Error: true",
            "undefined | instanceof Error: false",
            "no error",
          ],
          "throw \"oops\" isn't caught by the name check — it's a string, not an Error",
        ),
        question(
          "family-q",
          "error-family",
          "const result = JSON.parse(undefined) throws which error?",
          {
            type: "TypeError — undefined isn't valid JSON text input",
            syntax: "SyntaxError — the input can't be parsed",
            ref: "ReferenceError — JSON is not defined",
          },
          "syntax",
          "JSON.parse throws SyntaxError when the text isn't valid JSON — the engine tried to parse 'undefined' as JSON and failed at the grammar level.",
        ),
      ],
    },
    {
      id: "throwing",
      title: "Throwing well: objects, names, and cause",
      simpler:
        "An error message is a note you leave for whoever debugs at 2 a.m. — yourself included. Make it an object with a name, a message, and a pointer to what caused it.",
      blocks: [
        text(
          "throw-1",
          `**throw new Error(...)** — or better, a subclass — gives you \`name\`, \`message\`, and \`stack\`. Add context in the message: \`throw new Error("User " + id + " not found")\` beats \`throw new Error("not found")\`.

**error.cause** (ES2022) chains failures: wrap a low-level error in a domain error and attach the original — \`throw new ApiError("fetch failed", { cause: err })\`. Loggers print both.

**AggregateError** carries \`errors[]\` — Promise.any throws it when every promise rejects.`,
        ),
        code(
          "throw-code",
          "js",
          true,
          `class ApiError extends Error {
  constructor(message, { cause } = {}) {
    super(message, { cause });
    this.name = "ApiError";
  }
}

try {
  try {
    JSON.parse("{bad json");
  } catch (inner) {
    throw new ApiError("could not load profile", { cause: inner });
  }
} catch (outer) {
  console.log(outer.name + ": " + outer.message);
  console.log("caused by: " + outer.cause.name);
}`,
          ["ApiError: could not load profile", "caused by: SyntaxError"],
          "The wrapper adds domain context; cause keeps the original failure",
        ),
        compare(
          "throw-compare",
          `throw "user 42 not found";`,
          `throw new Error("user 42 not found");
// catch (e) { e.stack, e instanceof Error, e.name all work`,
          "A thrown string is just a string — no stack trace, no name, nothing for logging tools to structure.",
        ),
        question(
          "throw-q",
          "cause-chain",
          "Why attach { cause: err } instead of only logging err.message into the new message?",
          {
            struct: "cause keeps the original error object — stack, type, and fields intact for tooling",
            shorter: "It's just shorter to write",
            required: "Error requires a cause argument",
          },
          "struct",
          "Interpolate-and-lose turns a structured error into text. cause preserves the object so loggers and debuggers can unwrap the chain.",
        ),
      ],
    },
    {
      id: "stack",
      title: "Stack traces: a snapshot, not a live view",
      simpler:
        "A stack trace is a photo of the call stack at the moment the Error object was born — like a security camera frame. It doesn't update when you look at it later.",
      blocks: [
        text(
          "stack-1",
          `When you write \`new Error()\` — or throw one — the engine captures the current call stack into \`error.stack\`. That snapshot is why the trace shows the path from \`main\` down to the throw site, oldest frame first in V8.

Two consequences:
- **Create early, throw later**: \`const err = new Error()\` inside a helper, thrown by the caller, still shows the helper's stack.
- **Async boundaries**: each \`await\` resumes a microtask; the trace shows where the rejection surfaced, and async stack traces (V8 does these well now) stitch the awaits together.`,
        ),
        code(
          "stack-code",
          "js",
          true,
          `function inner() {
  return new Error("boom").stack;
}
function outer() {
  return inner();
}
const trace = outer();
console.log("trace names inner:", trace.includes("inner"));
console.log("trace names outer:", trace.includes("outer"));
console.log("is a string:", typeof trace === "string");`,
          ["trace names inner: true", "trace names outer: true", "is a string: true"],
          "The stack is a string snapshot taken when new Error() ran",
        ),
        question(
          "stack-q",
          "stack-snapshot",
          "You create an Error in a utility, return it, and the caller throws it a second later. What does err.stack show?",
          {
            util: "The stack from where new Error() ran — inside the utility",
            thrower: "The stack from where throw ran — the caller",
            empty: "Nothing — stacks only exist during throw",
          },
          "util",
          "The stack is captured at construction. Moving the throw doesn't rewrite history.",
        ),
      ],
    },
    {
      id: "sourcemaps",
      title: "Source maps: translating the bundle back to your code",
      simpler:
        "A source map is a phrasebook between two languages: it records that 'bundle line 4, column 182,033' actually means 'src/cart.ts line 87'. DevTools and error trackers use it to show you your real code.",
      blocks: [
        text(
          "maps-1",
          `Production builds minify and bundle — your \`checkout.js\` becomes position 182,033 of \`index-Bx2.js\`. Browsers can't show you that. A **source map** (\`.map\` file or inline \`//# sourceMappingURL=\`) stores mappings from generated positions back to original file/line/column.

Where they matter:
- **DevTools**: 'Enable JavaScript source maps' in settings makes breakpoints and stack traces show original files.
- **Error trackers**: Sentry and friends upload the \`.map\` files at build time so production stack traces resolve to real lines.
- **Vite/webpack/esbuild** emit them with \`build.sourcemap: true\` (or 'hidden' to generate without the public comment).`,
        ),
        realCase(
          "minified-trace",
          "The stack trace that pointed at line 1",
          "A production error reported only 'TypeError at index-Bx2.js:1:182033'. Engineers couldn't tell which of 40 modules threw.",
          "Debugging meant reproducing locally and guessing — hours lost per incident.",
          "The deploy shipped minified code without uploading source maps to the error tracker, and the public .map files were disabled.",
          "Generate hidden source maps in CI, upload them to Sentry during the build step, and keep them out of the public directory.",
        ),
        question(
          "maps-q",
          "source-maps",
          "Why upload .map files to Sentry at build time instead of serving them publicly?",
          {
            expose: "Public maps let anyone read your original source — IP and security risk",
            size: "Maps are too large to serve",
            optional: "Sentry doesn't need them for stack traces",
          },
          "expose",
          "Source maps contain your full original source. Serving them publicly hands attackers your codebase; private upload gives you readable traces without exposure.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Reading or writing catch blocks",
      "Chasing a stack trace that points at the wrong file",
      "Setting up error reporting for production",
    ],
    avoid: [
      "Framework-specific error boundaries (React has its own topic-level treatment)",
      "Designing retry/circuit-breaker policy — that is resilience, not error mechanics",
    ],
  },

  explain: {
    prompt: "Explain why 'Cannot read properties of undefined' is a TypeError and what the stack trace tells you that the message doesn't.",
    modelAnswer:
      "Reading a property of undefined is a type violation, so the engine throws TypeError. The message says what failed; the stack trace — captured when the Error was constructed — shows the call path that led there, which is how you find which of your functions passed undefined down.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-family",
      "error-family",
      "Which error does accessing a property of null throw?",
      {
        type: "TypeError — null isn't an object you can read from",
        ref: "ReferenceError — null is undefined",
        syntax: "SyntaxError — bad property access",
      },
      "type",
      "null/undefined property access is a type violation → TypeError.",
    ),
    reviewQuestion(
      "rq-throw",
      "throw-error",
      "What do you lose by throwing a plain string?",
      {
        stack: "The stack trace, the name, and instanceof Error",
        nothing: "Nothing — catch still gets the message",
        message: "Only the message formatting",
      },
      "stack",
      "Strings carry no stack or structure; Error objects give you all three for logging and debugging.",
    ),
    reviewQuestion(
      "rq-cause",
      "cause-chain",
      "error.cause is best used to…",
      {
        chain: "Attach the original error when wrapping a failure in domain context",
        replace: "Replace the original error entirely",
        log: "Store a log message string",
      },
      "chain",
      "cause preserves the structured original error alongside your contextual wrapper.",
    ),
    reviewQuestion(
      "rq-stack",
      "stack-snapshot",
      "When is err.stack captured?",
      {
        construct: "When the Error object is constructed",
        catch: "When the catch block runs",
        print: "When stack is first read",
      },
      "construct",
      "The snapshot happens at new Error()/throw time, not at catch or print time.",
    ),
    reviewQuestion(
      "rq-maps",
      "source-maps",
      "In a Vite production build, stack traces show bundle.js:1:98231. To debug, you need…",
      {
        maps: "Source maps mapping generated positions back to original files",
        pretty: "A prettier-printed bundle",
        dev: "To rerun in dev mode and guess",
      },
      "maps",
      "Only source maps translate minified positions back to your real source lines.",
    ),
  ],

  summary: [
    "Built-in errors (TypeError, ReferenceError, RangeError…) all extend Error and carry .name.",
    "Always throw Error objects — strings lose stack, name, and structure.",
    "error.cause (ES2022) chains a low-level failure to your domain error.",
    "err.stack is a snapshot taken when the Error is constructed, not when caught.",
    "Source maps translate minified/bundled positions back to original source — enable them in DevTools and upload them privately to error trackers.",
    "AggregateError bundles multiple failures (e.g. Promise.any).",
  ],

  sources: [
    { label: "MDN — Error and subclasses", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error" },
    { label: "MDN — Error.prototype.stack", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/stack" },
    { label: "MDN — Error cause", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause" },
    { label: "MDN — Source maps", url: "https://developer.mozilla.org/en-US/docs/Tools/Debugger/Source_maps" },
    { label: "V8 — Stack trace API", url: "https://v8.dev/docs/stack-trace-api" },
    { label: "Sentry — Source maps for browser JavaScript", url: "https://docs.sentry.io/platforms/javascript/sourcemaps/" },
  ],
};
