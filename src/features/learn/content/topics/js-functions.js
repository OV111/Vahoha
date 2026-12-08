// Same shape as js-variables-scope.js (learn_topics).
export default {
  topicId: "js-functions",
  title: "Functions: declarations, expressions and IIFEs",
  mystery: "The same function works when declared, but throws when stored in a const. The code looks almost identical. Why?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "A function declaration is hoisted with its body, so it can be called before its line. A function expression is a value assigned to a binding, so that binding must be initialized first. Functions are values you can pass and return, and an IIFE runs at once and keeps its variables private.",

  ideas: [
    { id: "hoisted-declaration", text: "A function declaration is hoisted with its body" },
    { id: "expression-value", text: "A function expression is a value assigned to a binding" },
    { id: "first-class", text: "Functions are values: pass them, return them, store them" },
    { id: "iife-private", text: "An IIFE runs immediately and keeps its variables out of the outer scope" },
  ],

  misconceptions: [
    {
      id: "same-hoisting",
      belief: "declarations and expressions are hoisted the same way",
      correction: "Only the declaration is hoisted with its body. The binding of an expression follows normal let and const rules.",
    },
    {
      id: "iife-later",
      belief: "an IIFE runs later, like a callback",
      correction: "The final parentheses call it immediately. Without them it is just a function expression.",
    },
    {
      id: "arrow-declaration",
      belief: "an arrow function is hoisted like a declaration",
      correction: "An arrow function is an expression assigned to a binding, so it cannot be used before its line.",
    },
  ],

  sections: [
    {
      id: "forms",
      title: "Declarations and expressions",
      simpler:
        "You can name a function with a declaration or store it in a variable. Both work, but they behave differently before their line.",
      blocks: [
        {
          id: "forms-text",
          type: "text",
          body: "A **function declaration** starts with `function` and a name:\n\n```js\nfunction greet() { return \"hi\"; }\n```\n\nA **function expression** creates a value and assigns it to a binding:\n\n```js\nconst greet = function () { return \"hi\"; };\nconst hi = () => \"hi\";\n```\n\nThe two produce the same kind of function value and both are called the same way. The difference is *when the name becomes usable*. A declaration is hoisted with its body, so it works before the line where it appears. An expression follows the normal rules of its `let` or `const` binding, so the binding does not exist until that line runs.\n\nPrefer a declaration for a top-level named helper, and an expression when the function is a value passed to something else.",
        },
        {
          id: "forms-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(greet());\nfunction greet() {\n  return \"hi\";\n}",
          output: ["hi"],
        },
        {
          id: "q-forms",
          type: "question",
          ideaId: "expression-value",
          kind: "choice",
          prompt: "Which statement is true about a function expression assigned to const?",
          options: [
            { id: "before", text: "It can be called before its line because functions hoist" },
            { id: "after", text: "It cannot be called before its line because the binding is not initialized" },
            { id: "global", text: "It becomes a global on window" },
            { id: "body", text: "It is hoisted with its body" },
          ],
          answerId: "after",
          why: "The value is created at the assignment. The const binding is in its temporal dead zone before that line, so a call throws.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "hoisting",
      title: "What hoisting does",
      simpler:
        "Before any line runs, the engine already knows about function declarations. Expressions wait for the line that creates them.",
      blocks: [
        {
          id: "hoisting-text",
          type: "text",
          body: "**Hoisting** is the setup the engine does before it runs the file. A function declaration is hoisted together with its body, so the name is already callable at the top of the scope.\n\nA function expression is different. The variable name may be hoisted, but the function value is created only when the assignment line runs. Before that line the binding is in its **temporal dead zone** for `let` and `const`, or it is `undefined` for `var`.\n\nThis is why a call near the top of a file can work for one form and throw for the other. The source order looks the same; the initialization order is not.\n\nA useful rule: use a declaration when the order of definitions should not matter, and use an expression when the function is a value that depends on something else being ready.",
        },
        {
          id: "hoisting-pic",
          type: "picture",
          diagram: "function-hoisting",
          alt: "A function declaration is hoisted with its body and works above its line; a const function expression throws before its line",
        },
        {
          id: "hoisting-case",
          type: "realCase",
          title: "The helper that worked in one file and crashed in another",
          situation: "A shared `formatDate` helper is moved from a declaration to a `const` arrow while it is being tidied.",
          problem: "Another module that calls it near the top of the file now throws a ReferenceError during startup.",
          cause: "The arrow is a function expression. Its const binding is not initialized until its line runs, so the earlier call hits the temporal dead zone.",
          fix: "Keep a declaration for a helper that must be callable anywhere, or move the call below the assignment.",
        },
        {
          id: "q-hoisted",
          type: "question",
          ideaId: "hoisted-declaration",
          kind: "choice",
          prompt: "Why can greet() be called before its declaration?",
          options: [
            { id: "hoisted", text: "The declaration is hoisted with its body" },
            { id: "queued", text: "The call is queued until the declaration runs" },
            { id: "twice", text: "The engine reads the file twice" },
            { id: "global", text: "Functions are always global" },
          ],
          answerId: "hoisted",
          why: "A function declaration is created during hoisting, so the name and the body exist before execution reaches the line.",
          difficulty: 1,
        },
        {
          id: "q-expression",
          type: "question",
          ideaId: "expression-value",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(run());\nconst run = () => \"ok\";",
          options: [
            { id: "ref", text: "ReferenceError" },
            { id: "undefined", text: "undefined" },
            { id: "ok", text: "ok" },
            { id: "syntax", text: "SyntaxError at parse time" },
          ],
          answerId: "ref",
          why: "The arrow is a const expression. The call comes before the binding is initialized, so it throws.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "values",
      title: "Functions are values",
      simpler:
        "A function is not special syntax. It is a value you can store, pass to another function, and return.",
      blocks: [
        {
          id: "values-text",
          type: "text",
          body: "Functions are **first-class values**. You can put one in a variable, pass it as an argument, return it from another function, and store it in an object or array.\n\nThat is what makes `map`, `filter` and `setTimeout` possible: each one takes a function and decides when to call it. The function is data until someone calls it.\n\nA **callback** is simply a function passed to another function to be called later. Returning a function is also common: a factory can create a specialised function and hand it back.\n\nWhen you pass a function, pass the function itself, not the result of calling it. `map(double)` passes the function; `map(double())` passes whatever `double()` returns.",
        },
        {
          id: "values-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const double = (n) => n * 2;\nconst apply = (fn, value) => fn(value);\nconsole.log(apply(double, 5));\nconsole.log([1, 2, 3].map(double));",
          output: ["10", "[ 2, 4, 6 ]"],
        },
        {
          id: "q-values",
          type: "question",
          ideaId: "first-class",
          kind: "choice",
          prompt: "What does it mean that functions are first-class values?",
          options: [
            { id: "pass", text: "They can be passed and returned like other values" },
            { id: "immediate", text: "They always run immediately" },
            { id: "no-object", text: "They cannot be stored in objects" },
            { id: "string", text: "They are converted to strings when passed" },
          ],
          answerId: "pass",
          why: "First-class means a function is a value with the same rights as a number or string: store it, pass it, return it.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "iife",
      title: "The IIFE pattern",
      simpler:
        "An IIFE is a function that runs the moment it is written. It gives its variables a private room.",
      blocks: [
        {
          id: "iife-text",
          type: "text",
          body: "An **IIFE** is an Immediately Invoked Function Expression. Wrap a function in parentheses and call it on the spot:\n\n```js\n(function () {\n  const secret = 1;\n})();\n```\n\nThe outer parentheses turn the function into an expression, and the final `()` calls it. An arrow works too: `(() => { /* ... */ })();`.\n\nThe point is **scope**. Variables declared inside the function are not added to the surrounding scope, so a helper or a counter cannot leak or collide. The IIFE can still return a value, which is how the module pattern exposes a small public API while keeping the rest private.\n\nModern modules solve most of this, but an IIFE is still useful for a one-off setup step or for a script that must not add globals.",
        },
        {
          id: "iife-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const count = (() => {\n  let n = 0;\n  return () => ++n;\n})();\nconsole.log(count());\nconsole.log(count());\nconsole.log(typeof n);",
          output: ["1", "2", "undefined"],
        },
        {
          id: "iife-case",
          type: "realCase",
          title: "The counter that leaked into the page",
          situation: "A classic script defines `let clicks = 0` at the top level to count button presses.",
          problem: "Another script on the same page also uses `clicks`, and the two counters overwrite each other.",
          cause: "Both top-level `let` names live in the same global script scope, so the second declaration collides with the first.",
          fix: "Wrap each counter in an IIFE (or a module) so its `clicks` stays private and only the functions that need it can reach it.",
        },
        {
          id: "q-iife",
          type: "question",
          ideaId: "iife-private",
          kind: "choice",
          prompt: "What makes an IIFE run immediately?",
          options: [
            { id: "call", text: "The final parentheses call it" },
            { id: "keyword", text: "The function keyword" },
            { id: "hoist", text: "It is hoisted first" },
            { id: "const", text: "The const binding" },
          ],
          answerId: "call",
          why: "The wrapping parentheses make it an expression; the trailing () invokes that expression right away.",
          difficulty: 1,
        },
        {
          id: "q-iife-return",
          type: "question",
          ideaId: "iife-private",
          kind: "choice",
          prompt: "Why use an IIFE to create a counter?",
          options: [
            { id: "private", text: "It keeps the count private in its own scope" },
            { id: "global", text: "It makes the count global" },
            { id: "later", text: "It runs the counter later" },
            { id: "constant", text: "It turns the count into a constant" },
          ],
          answerId: "private",
          why: "The IIFE's variables are local to it. Only the function it returns can read or change the count.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "a declaration for a named helper that must be callable anywhere in its scope",
      "an expression when the function is a value passed to map, filter or a callback",
      "an IIFE for a one-off setup that must not add names to the surrounding scope",
    ],
    avoid: [
      "calling a const or let function expression before its line",
      "passing the result of a call when a callback is expected",
      "adding top-level helpers in a classic script without a module or IIFE",
    ],
  },

  explain: {
    prompt: "Why does a function declaration work before its line while a function expression does not, and what does an IIFE protect?",
    modelAnswer:
      "A function declaration is hoisted with its body during setup, so its name is callable from the top of the scope. A function expression is a value assigned to a binding, so the binding follows normal initialization rules and sits in the temporal dead zone until the assignment runs. An IIFE runs immediately and keeps its variables in its own scope, so they cannot leak into or collide with the surrounding scope.",
  },

  reviewQuestions: [
    {
      id: "r-declaration",
      ideaId: "hoisted-declaration",
      kind: "choice",
      prompt: "Which form can be called before its line?",
      options: [
        { id: "decl", text: "A function declaration" },
        { id: "expr", text: "A function expression assigned to const" },
        { id: "arrow", text: "An arrow function assigned to const" },
      ],
      answerId: "decl",
      why: "The declaration is hoisted with its body. The expressions are values created at their assignment line.",
      difficulty: 1,
    },
    {
      id: "r-first-class",
      ideaId: "first-class",
      kind: "choice",
      prompt: "Which argument does map expect?",
      options: [
        { id: "fn", text: "A function" },
        { id: "value", text: "The result of calling a function" },
        { id: "string", text: "A string of code" },
      ],
      answerId: "fn",
      why: "map takes a function and calls it once per item, which is what makes it a higher-order function.",
      difficulty: 1,
    },
    {
      id: "r-iife",
      ideaId: "iife-private",
      kind: "choice",
      prompt: "What can an IIFE give back to the surrounding code?",
      options: [
        { id: "return", text: "The value of its return statement" },
        { id: "locals", text: "All of its local variables" },
        { id: "nothing", text: "Nothing at all" },
      ],
      answerId: "return",
      why: "Only the returned value escapes. Locals stay private unless a returned function exposes them.",
      difficulty: 2,
    },
  ],

  summary: [
    "A function declaration is hoisted with its body",
    "A function expression is a value created at its assignment line",
    "Functions are values: store, pass and return them",
    "An IIFE runs at once and keeps its variables private",
    "Modules solve most of the leak problem that the IIFE pattern once solved",
  ],

  sources: [
    { label: "MDN: Function declarations", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/function" },
    { label: "MDN: Function expressions", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/function" },
    { label: "MDN: Hoisting", url: "https://developer.mozilla.org/en-US/docs/Glossary/Hoisting" },
    { label: "MDN: IIFE", url: "https://developer.mozilla.org/en-US/docs/Glossary/IIFE" },
  ],
};
