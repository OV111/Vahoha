// Same shape as js-basics.js (learn_topics).
export default {
  topicId: "js-engine",
  title: "How the JS engine runs your code",
  mystery: "The same function runs fast in one place and slow in another. Nothing in the source changed. Why?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "The engine first parses the whole file into an abstract syntax tree, so a syntax error stops everything before any line runs. It then compiles the code to bytecode and interprets it. Functions that run often are optimized to machine code, and a value of an unexpected type or shape can send them back.",

  ideas: [
    { id: "parse-ast", text: "The engine parses the whole file into an abstract syntax tree before running anything" },
    { id: "bytecode-interpreter", text: "Valid code is compiled to bytecode and started in an interpreter" },
    { id: "jit", text: "Hot functions are optimized to machine code, and unexpected inputs can deoptimize them" },
    { id: "hidden-shapes", text: "Objects with the same properties in the same order share a hidden shape, which keeps property access fast" },
    { id: "parse-time", text: "Syntax errors are caught at parse time; runtime errors only happen when the failing line runs" },
  ],

  misconceptions: [
    {
      id: "line-by-line",
      belief: "JavaScript is read and executed one line at a time",
      correction: "The whole script is parsed first. Only after that does execution begin, so a syntax error anywhere stops the file.",
    },
    {
      id: "jit-always",
      belief: "the engine optimizes every function immediately",
      correction: "Cold functions stay in the interpreter. The optimizer focuses on functions that run often, called hot functions.",
    },
    {
      id: "no-runtime-types",
      belief: "JavaScript has no types at runtime, so the engine cannot use them",
      correction: "Values have types at runtime. The engine tracks those types and object shapes to generate fast code.",
    },
    {
      id: "syntax-late",
      belief: "a syntax error in a function only matters when the function is called",
      correction: "The file fails to parse before any code runs, whether or not the broken function is ever called.",
    },
  ],

  sections: [
    {
      id: "parsing",
      title: "From text to a tree",
      simpler:
        "Before it runs a single line, the engine reads the whole file and turns it into a tree that describes what the code means.",
      blocks: [
        {
          id: "parsing-text",
          type: "text",
          body: "The engine starts by **parsing** the source into an **abstract syntax tree** (AST). The tree records what each piece is: a function declaration with a name and a body, an if statement with a condition and branches, a call with arguments.\n\nParsing happens for the **whole file** before execution. If the parser meets a syntax error anywhere, the file does not run at all. That is why a missing `}` in a function you never call can blank the page.\n\nTools such as ESLint, Prettier and Babel work on this same tree. They do not run your code; they read its structure and rewrite or report it. When a linter warns about an unused variable, it is reading the AST, not watching execution.\n\nAfter parsing, the engine compiles the tree to **bytecode**, a compact set of instructions, and begins to run that.",
        },
        {
          id: "parsing-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "function add(a, b) {\n  return a + b;\n}\n\nconsole.log(add(2, 3));",
          output: ["5"],
        },
        {
          id: "parsing-case",
          type: "realCase",
          title: "The page that failed for one missing bracket",
          situation: "A small syntax error is added to a rarely used function in a script.",
          problem: "Nothing on the page works, though the broken function is never called.",
          cause: "The parser rejected the whole file, so no code from it ran.",
          fix: "Look at the first syntax error in the console. Fix the bracket, and keep a linter in the editor so this never reaches the browser.",
        },
        {
          id: "q-parse",
          type: "question",
          ideaId: "parse-ast",
          kind: "choice",
          prompt: "A file contains a syntax error inside a function that is never called. What happens when the file loads?",
          options: [
            { id: "runs-until", text: "The file runs until that function is called" },
            { id: "nothing", text: "Nothing happens until the function is called" },
            { id: "fails", text: "The whole file fails to parse and none of it runs" },
            { id: "skip", text: "Only that function is skipped" },
          ],
          answerId: "fails",
          why: "Parsing happens before execution. A syntax error anywhere prevents the whole file from running.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "interpretation",
      title: "Bytecode and the interpreter",
      simpler:
        "The tree is turned into short instructions. An interpreter walks those instructions and keeps track of the functions that are being called.",
      blocks: [
        {
          id: "interpretation-text",
          type: "text",
          body: "The AST is compiled to **bytecode**, a lower-level form that is cheaper to execute than walking the tree again. A part of the engine called an **interpreter** runs the bytecode.\n\nAs it runs, the engine keeps a **call stack** of function frames. Each call pushes a frame holding its arguments and local values; returning pops it. A stack overflow is simply too many frames, usually from recursion without a base case.\n\nStarting with an interpreter first is a deliberate trade-off. Compiling everything to machine code up front would delay the first result, and much of a page's code runs only once. The interpreter starts fast and hands the repeated work to the optimizer later.",
        },
        { id: "interpretation-pic", type: "picture", diagram: "call-stack", alt: "Each call pushes a frame on the stack; each return pops it" },
        {
          id: "q-bytecode",
          type: "question",
          ideaId: "bytecode-interpreter",
          kind: "choice",
          prompt: "After parsing valid source, what does the engine do first?",
          options: [
            { id: "machine", text: "Compiles it straight to machine code" },
            { id: "bytecode", text: "Compiles it to bytecode and starts interpreting" },
            { id: "upload", text: "Sends it to the optimizing compiler" },
            { id: "text", text: "Executes the source text line by line" },
          ],
          answerId: "bytecode",
          why: "The engine starts with bytecode in the interpreter. Machine code comes later, only for code that runs often enough to be worth it.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "optimization",
      title: "JIT and deoptimization",
      simpler:
        "If a function runs again and again, the engine makes a faster copy of it for the shapes it saw, and throws that copy away if a different value shows up.",
      blocks: [
        {
          id: "optimization-text",
          type: "text",
          body: "A **JIT** (just-in-time compiler) watches running code. When a function is called often, the engine marks it **hot**, then compiles it to machine code using what it has seen.\n\nOptimizations are guesses. If a function always receives numbers, the optimized code can add them with a machine instruction. Later, if the function receives a string, the guess is wrong. The engine **deoptimizes** the function, falls back to the interpreter, and may optimize again with a wider set of cases.\n\nThis is why the same source can be fast in one place and slow in another. A hot function that always sees the same types is fast. The same function at a call site that mixes types and object shapes spends its time deoptimizing.\n\nYou cannot control the JIT directly, and you should not try. Write code with stable types and stable object shapes, and measure before changing anything.",
        },
        {
          id: "optimization-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "function area(shape) {\n  return shape.w * shape.h;\n}\n\nconst square = { w: 2, h: 2 };\nconst rect = { w: 3, h: 4 };\nconsole.log(area(square) + area(rect));",
          output: ["16"],
        },
        {
          id: "optimization-case",
          type: "realCase",
          title: "The function that got slower after a small change",
          situation: "A hot function reads `point.x` and `point.y`. A new caller sometimes passes an object where `x` was added later.",
          problem: "The hot path gets slower even though the new code is rarely used.",
          cause: "Two object shapes now reach the same property access, so the inline cache must handle more than one case.",
          fix: "Create objects with the same properties in the same order. Keep a hot function's inputs to one shape so its optimized code stays valid.",
        },
        {
          id: "q-jit",
          type: "question",
          ideaId: "jit",
          kind: "choice",
          prompt: "When does the optimizing compiler usually run?",
          options: [
            { id: "first", text: "On the first call of every function" },
            { id: "hot", text: "For functions that run often enough to be worth it" },
            { id: "parse", text: "For every function at parse time" },
            { id: "node", text: "Only in Node.js, never in browsers" },
          ],
          answerId: "hot",
          why: "The JIT waits for a function to become hot. Cold code runs in the interpreter, because optimizing it would cost more than it saves.",
          difficulty: 2,
        },
        {
          id: "q-deopt",
          type: "question",
          ideaId: "jit",
          kind: "choice",
          prompt: "What causes a deoptimization?",
          options: [
            { id: "hotter", text: "The function becomes hotter" },
            { id: "unexpected", text: "A value arrives with a type or shape the optimizer did not expect" },
            { id: "gc", text: "The garbage collector runs" },
            { id: "strict", text: "Strict mode is enabled" },
          ],
          answerId: "unexpected",
          why: "Optimized code assumes the types and shapes it saw. A different value breaks the assumption, so the engine falls back and starts over.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "shapes",
      title: "Why object shapes matter",
      simpler:
        "Objects with the same property names in the same order are stored alike. Change the order or add a property later, and the engine needs a different description.",
      blocks: [
        {
          id: "shapes-text",
          type: "text",
          body: "The engine gives each object a hidden **shape** (V8 calls it a map) that records its property names and where their values live. Two objects built the same way share a shape, so property access can use a fast lookup.\n\nShapes are created in the order properties are added. `{ a: 1, b: 2 }` and `{ b: 2, a: 1 }` can end up with different shapes, and adding a property later can create a new shape too. A property access that has seen one shape is fast; one that sees many becomes slower and polymorphic.\n\nThis is not a reason to contort your code. It is a reason to build objects consistently, especially in a hot loop: declare all the fields up front, and avoid adding them conditionally after creation.",
        },
        {
          id: "q-shape",
          type: "question",
          ideaId: "hidden-shapes",
          kind: "choice",
          prompt: "Two objects are created with the same property names added in the same order. What does the engine share between them?",
          options: [
            { id: "values", text: "Their property values" },
            { id: "shape", text: "Their hidden shape, or map" },
            { id: "ref", text: "The same reference" },
            { id: "nothing", text: "Nothing" },
          ],
          answerId: "shape",
          why: "Objects built the same way share a hidden shape. The values are separate, but the layout is the same, which makes property access fast.",
          difficulty: 2,
        },
        {
          id: "q-syntax",
          type: "question",
          ideaId: "parse-time",
          kind: "choice",
          prompt: "Which error is caught before any code runs?",
          options: [
            { id: "undef", text: "Reading a property of undefined" },
            { id: "missing", text: "Calling a function that does not exist" },
            { id: "brace", text: "A missing closing brace" },
            { id: "zero", text: "Dividing by zero" },
          ],
          answerId: "brace",
          why: "A missing brace is a syntax error, found while parsing. The others are runtime errors that happen only when their line runs.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "stable object shapes in hot code",
      "the profiler before optimizing anything",
      "a linter to catch syntax errors before the browser does",
    ],
    avoid: [
      "adding properties conditionally to hot-path objects",
      "guessing at performance without measuring",
      "relying on deoptimization as a safety net",
    ],
  },

  explain: {
    prompt: "Why does a syntax error stop a whole file, and what makes a hot function faster or slower?",
    modelAnswer:
      "The engine parses the entire file into an AST before it runs any line, so a syntax error anywhere prevents the file from running. A hot function is compiled to machine code using the types and object shapes the engine has seen. If those inputs stay stable it runs fast. If a value with a different type or shape arrives, the guess fails, the function deoptimizes, and it falls back to the interpreter, which is slower.",
  },

  reviewQuestions: [
    {
      id: "r-ast",
      ideaId: "parse-ast",
      kind: "choice",
      prompt: "Which tool reads an abstract syntax tree rather than running code?",
      options: [
        { id: "eslint", text: "ESLint" },
        { id: "console", text: "console.log" },
        { id: "math", text: "Math.max" },
      ],
      answerId: "eslint",
      why: "ESLint parses source into an AST and reports problems without executing the program.",
      difficulty: 1,
    },
    {
      id: "r-interpreter",
      ideaId: "bytecode-interpreter",
      kind: "choice",
      prompt: "What does the interpreter run?",
      options: [
        { id: "text", text: "The source text one character at a time" },
        { id: "bytecode", text: "Bytecode compiled from the syntax tree" },
        { id: "html", text: "HTML and CSS" },
      ],
      answerId: "bytecode",
      why: "The interpreter runs compact bytecode, which is cheaper than walking the syntax tree on every execution.",
      difficulty: 1,
    },
    {
      id: "r-shape",
      ideaId: "hidden-shapes",
      kind: "choice",
      prompt: "Which change creates a new hidden shape for an existing object?",
      options: [
        { id: "value", text: "Changing a property's value" },
        { id: "add", text: "Adding a property after creation" },
        { id: "read", text: "Reading a property" },
      ],
      answerId: "add",
      why: "Values and reads do not change the layout. Adding a property does, so the engine creates a new shape.",
      difficulty: 2,
    },
  ],

  summary: [
    "The whole file is parsed to an AST before execution",
    "A syntax error anywhere stops the file",
    "Bytecode runs in an interpreter first",
    "Hot functions are optimized to machine code",
    "Unexpected types or shapes cause deoptimization",
    "Stable object shapes keep property access fast",
  ],

  sources: [
    { label: "V8: An introduction to the engine", url: "https://v8.dev/docs" },
    { label: "V8: Hidden classes and inline caches", url: "https://v8.dev/blog/fast-properties" },
    { label: "MDN: The JavaScript engine", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements" },
    { label: "AST Explorer", url: "https://astexplorer.net" },
  ],
};
