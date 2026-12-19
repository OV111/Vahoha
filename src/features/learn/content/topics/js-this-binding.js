// Same shape as js-variables-scope.js (learn_topics).
export default {
  topicId: "js-this-binding",
  title: "this, arrow functions and binding",
  mystery: "A method works fine, but pass the same function as a callback and this becomes undefined. Why?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "this is chosen by how a function is called. A method call uses the object before the dot, a plain call in strict mode is undefined, and call, apply or bind can set it explicitly. Arrow functions have no own this: they keep the this of the place where they were written.",

  ideas: [
    { id: "call-site", text: "this is chosen by how a function is called, not where it is written" },
    { id: "arrow-lexical", text: "An arrow function has no own this and uses the one where it was written" },
    { id: "bind-fixes", text: "call and apply run now with a chosen this; bind returns a new function with this fixed" },
    { id: "method-shorthand", text: "A method call sets this to the object before the dot" },
  ],

  misconceptions: [
    {
      id: "arrow-rebind",
      belief: "bind can change the this of an arrow function",
      correction: "An arrow has no own this, so bind cannot replace it. The arrow keeps the this where it was written.",
    },
    {
      id: "this-at-definition",
      belief: "this is fixed when the function is defined",
      correction: "For normal functions this is decided at the call. The same function can see a different this on each call.",
    },
    {
      id: "bind-calls",
      belief: "bind calls the function immediately",
      correction: "bind returns a new function. call and apply are the ones that run immediately.",
    },
  ],

  sections: [
    {
      id: "call-site",
      title: "How this is chosen",
      simpler:
        "this is not about where the function sits in the file. It is about how the function is called.",
      blocks: [
        {
          id: "call-site-text",
          type: "text",
          body: "For a normal function, `this` is set at **call time**. The main forms are:\n\n- `obj.method()` sets `this` to `obj`.\n- `fn()` in strict mode sets `this` to `undefined`; in sloppy mode it is the global object.\n- `fn.call(obj)` and `fn.apply(obj)` set `this` to `obj` for that call.\n- `new Fn()` sets `this` to the new object.\n\nThe same function can produce different results depending on the call. That is why detaching a method into a variable changes its behaviour: the object before the dot is gone.\n\nA function defined inside an object does not remember the object. It looks at how it is invoked.",
        },
        {
          id: "call-site-pic",
          type: "picture",
          diagram: "this-binding",
          alt: "obj.method() sets this to obj, a plain strict-mode call sets it to undefined, and an arrow takes this from where it was written",
        },
        {
          id: "call-site-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const user = { name: \"Ada\", hi() { return this.name; } };\nconsole.log(user.hi());\nconsole.log(user.hi.call({ name: \"Bo\" }));",
          output: ["Ada", "Bo"],
        },
        {
          id: "q-call-site",
          type: "question",
          ideaId: "call-site",
          kind: "choice",
          prompt: "What decides the value of this in a normal function?",
          options: [
            { id: "call", text: "How the function is called" },
            { id: "write", text: "Where the function is written" },
            { id: "name", text: "The function name" },
            { id: "return", text: "The return type" },
          ],
          answerId: "call",
          why: "A normal function reads this from its call site. The definition site does not store an object to use.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "arrows",
      title: "Arrow functions and this",
      simpler:
        "An arrow function does not get its own this. It borrows the this of the code around it.",
      blocks: [
        {
          id: "arrows-text",
          type: "text",
          body: "An **arrow function** has no own `this`, `arguments` or `prototype`. It closes over `this` from the place where it was written, as if `this` were an ordinary variable.\n\nThat is useful when you want a callback to keep the surrounding object:\n\n```js\nconst timer = {\n  name: \"timer\",\n  start() {\n    return () => this.name;\n  },\n};\n```\n\nHere the arrow returns the name of the object that started it, even when the arrow is called later. A normal `function () {}` would get its own `this` from the call and lose the object.\n\nThe cost is that an arrow cannot be used as a constructor, and `call`, `apply` and `bind` cannot replace its `this`. If you need a dynamic `this`, use a normal function.",
        },
        {
          id: "arrows-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const timer = {\n  name: \"timer\",\n  start() {\n    return () => this.name;\n  },\n};\nconsole.log(timer.start()());",
          output: ["timer"],
        },
        {
          id: "q-arrow",
          type: "question",
          ideaId: "arrow-lexical",
          kind: "choice",
          prompt: "What this does an arrow function use?",
          options: [
            { id: "written", text: "The this from where it was written" },
            { id: "dot", text: "The object before the dot at the call" },
            { id: "undefined", text: "undefined always" },
            { id: "new", text: "A new object it creates" },
          ],
          answerId: "written",
          why: "Arrows capture this lexically, from the enclosing scope where the arrow was created.",
          difficulty: 2,
        },
        {
          id: "q-arrow-bind",
          type: "question",
          ideaId: "arrow-lexical",
          kind: "choice",
          prompt: "Why can't bind change an arrow function's this?",
          options: [
            { id: "no-own", text: "An arrow has no own this to bind" },
            { id: "decl-only", text: "bind only works on declarations" },
            { id: "not-fn", text: "Arrows are not functions" },
            { id: "throws", text: "bind throws on arrows" },
          ],
          answerId: "no-own",
          why: "The arrow does not store a this of its own, so there is nothing for bind to replace.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "binding",
      title: "call, apply and bind",
      simpler:
        "These three methods let you choose this yourself. call and apply run now; bind prepares a function for later.",
      blocks: [
        {
          id: "binding-text",
          type: "text",
          body: "`call` and `apply` invoke a function immediately with a chosen `this`:\n\n- `fn.call(thisArg, a, b)` takes the arguments one by one.\n- `fn.apply(thisArg, [a, b])` takes them as an array.\n\n`bind` does not call the function. It returns a **new function** with `this` fixed and, optionally, some arguments already set:\n\n```js\nconst bound = greet.bind(user, \"Hi\");\nbound();\n```\n\nThis is the standard fix for a method passed as a callback: bind it to the object first, or wrap it in an arrow that calls the method on the object.\n\nRemember that `bind` fixes `this` for normal functions only. An arrow ignores the bound `this`.",
        },
        {
          id: "binding-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "function greet(greeting) {\n  return greeting + \", \" + this.name;\n}\nconsole.log(greet.call({ name: \"Ada\" }, \"Hi\"));\nconsole.log(greet.apply({ name: \"Bo\" }, [\"Hey\"]));\nconst bound = greet.bind({ name: \"Cy\" }, \"Hello\");\nconsole.log(bound());",
          output: ["Hi, Ada", "Hey, Bo", "Hello, Cy"],
        },
        {
          id: "binding-case",
          type: "realCase",
          title: "The callback that lost the user",
          situation: "A component stores a user object and passes `user.greet` to a timer to say hello after a delay.",
          problem: "When the timer fires, `this.name` is undefined.",
          cause: "The function was detached from the object. A plain call gives a normal function a different this, so the user is gone.",
          fix: "Pass `user.greet.bind(user)` or an arrow `() => user.greet()` so the call still happens on the object.",
        },
        {
          id: "q-bind",
          type: "question",
          ideaId: "bind-fixes",
          kind: "choice",
          prompt: "What does bind return?",
          options: [
            { id: "new-fn", text: "A new function with this fixed" },
            { id: "result", text: "The result of calling the function now" },
            { id: "same", text: "The original function unchanged" },
            { id: "promise", text: "A promise" },
          ],
          answerId: "new-fn",
          why: "bind prepares a new function and fixes this. call and apply are the ones that run immediately.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "choose",
      title: "Picking the right tool",
      simpler:
        "Use a method call for an object, an arrow for a callback that should keep the surrounding this, and bind when you need a reusable fixed function.",
      blocks: [
        {
          id: "choose-text",
          type: "text",
          body: "Choose based on what you want `this` to be:\n\n- Calling a method on an object: `obj.method()`. No extra work.\n- A callback that should keep the surrounding object: an arrow, because it captures the outer `this`.\n- A reusable function with `this` and some arguments already fixed: `bind`.\n\n`bind` also gives you **partial application**: fixing some arguments and leaving the rest for later.\n\n```js\nconst add = (a, b) => a + b;\nconst addTen = add.bind(null, 10);\naddTen(5); // 15\n```\n\nHere `this` does not matter, so the first argument is `null` and the fixed `10` becomes the first real argument.",
        },
        {
          id: "choose-case",
          type: "realCase",
          title: "Partial application without a wrapper",
          situation: "A formatter needs to add a fixed currency prefix to many values.",
          problem: "Writing a new arrow for every prefix adds noise and repeats the same body.",
          cause: "The prefix is the same on every call, but a normal call still expects it each time.",
          fix: "Fix the prefix with bind once: `const usd = format.bind(null, \"$\")`, then call `usd(amount)`.",
        },
        {
          id: "q-method",
          type: "question",
          ideaId: "method-shorthand",
          kind: "choice",
          prompt: "In user.hi(), what is this?",
          options: [
            { id: "user", text: "user" },
            { id: "undefined", text: "undefined" },
            { id: "global", text: "the global object" },
            { id: "hi", text: "hi" },
          ],
          answerId: "user",
          why: "A method call sets this to the object before the dot, so user.hi() runs with this equal to user.",
          difficulty: 1,
        },
        {
          id: "q-partial",
          type: "question",
          ideaId: "bind-fixes",
          kind: "predict",
          prompt: "What does addTen(5) return when addTen = add.bind(null, 10) and add = (a, b) => a + b?",
          options: [
            { id: "15", text: "15" },
            { id: "10", text: "10" },
            { id: "undefined", text: "undefined" },
            { id: "nan", text: "NaN" },
          ],
          answerId: "15",
          why: "bind fixes the first argument to 10, so the later call supplies b = 5 and the sum is 15.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "a method call when the function belongs to an object",
      "an arrow for a callback that should keep the surrounding this",
      "bind for a reusable function with this or some arguments already fixed",
    ],
    avoid: [
      "detaching a method without bind or an arrow wrapper",
      "expecting bind to change an arrow function's this",
      "using an arrow as a constructor",
    ],
  },

  explain: {
    prompt: "How is this chosen, what does an arrow function do differently, and when would you reach for call, apply or bind?",
    modelAnswer:
      "For a normal function this is decided at the call: a method call uses the object before the dot, a plain call in strict mode is undefined, and new creates a fresh object. An arrow has no own this; it uses the this of the place where it was written, so it cannot be rebound. call and apply run a function now with a chosen this, while bind returns a new function with this and any fixed arguments already set.",
  },

  reviewQuestions: [
    {
      id: "r-call-site",
      ideaId: "call-site",
      kind: "choice",
      prompt: "Which call sets this to the user object?",
      options: [
        { id: "method", text: "user.hi()" },
        { id: "detached", text: "const f = user.hi; f()" },
        { id: "bare", text: "hi()" },
      ],
      answerId: "method",
      why: "The object before the dot is the receiver, so user.hi() runs with this equal to user.",
      difficulty: 1,
    },
    {
      id: "r-arrow",
      ideaId: "arrow-lexical",
      kind: "choice",
      prompt: "Which function keeps the this of the place where it was written?",
      options: [
        { id: "arrow", text: "An arrow function" },
        { id: "method", text: "A method shorthand" },
        { id: "bound", text: "A normal function bound to a new object" },
      ],
      answerId: "arrow",
      why: "An arrow captures this lexically, so its this does not change at the call site.",
      difficulty: 2,
    },
    {
      id: "r-bind",
      ideaId: "bind-fixes",
      kind: "choice",
      prompt: "Which method returns a new function instead of running one?",
      options: [
        { id: "bind", text: "bind" },
        { id: "call", text: "call" },
        { id: "apply", text: "apply" },
      ],
      answerId: "bind",
      why: "bind prepares a function for later. call and apply invoke it immediately.",
      difficulty: 1,
    },
  ],

  summary: [
    "this is chosen by the call site for a normal function",
    "A method call sets this to the object before the dot",
    "An arrow has no own this and captures the surrounding one",
    "call and apply run now with a chosen this; bind returns a new function",
    "bind also fixes leading arguments for partial application",
  ],

  sources: [
    { label: "MDN: this", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this" },
    { label: "MDN: Arrow functions", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions" },
    { label: "MDN: Function.prototype.bind", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind" },
    { label: "MDN: Function.prototype.call", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/call" },
  ],
};
