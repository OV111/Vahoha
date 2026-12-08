// Same shape as js-basics.js (learn_topics).
export default {
  topicId: "js-variables-scope",
  title: "Variables, scope and hoisting",
  mystery: "A name is printed on line 1, before it is ever assigned. Why is the result undefined instead of an error?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "const and let are block-scoped and cannot be read before the line that declares them. var is function-scoped and is hoisted as undefined. Hoisting moves declarations, not the values assigned to them.",

  ideas: [
    { id: "block-scope", text: "const and let exist only inside the block where they are declared" },
    { id: "var-scope", text: "var ignores blocks and is visible through the whole function" },
    { id: "hoist-declaration", text: "A var or function declaration is moved to the top of its scope, but its value is not" },
    { id: "tdz", text: "let and const sit in a temporal dead zone until the declaration line runs" },
    { id: "const-binding", text: "const locks the name, not the object the name points to" },
  ],

  misconceptions: [
    {
      id: "const-frozen",
      belief: "a const value can never change",
      correction: "const stops you from assigning the name again. An object or array behind a const can still be changed.",
    },
    {
      id: "hoist-value",
      belief: "hoisting moves the assigned value to the top too",
      correction: "Only the declaration moves. A hoisted var is undefined until its assignment runs.",
    },
    {
      id: "var-block",
      belief: "var is scoped to the nearest block like let",
      correction: "var is scoped to the nearest function, so it leaks out of if and for blocks.",
    },
    {
      id: "tdz-undefined",
      belief: "reading a let before its line gives undefined",
      correction: "It throws a ReferenceError. The binding exists but has not been initialized yet.",
    },
  ],

  sections: [
    {
      id: "declarations",
      title: "Declarations",
      simpler:
        "A variable is a label on a value. const keeps the label on the same value. let lets you move the label to a new value. var is the old way and behaves strangely.",
      blocks: [
        {
          id: "declarations-text",
          type: "text",
          body: "A **variable** gives a value a name. Modern JavaScript has three ways to declare one.\n\n- `const` means the **name** always points at the same value. It is the default choice.\n- `let` means the name can point at a **new** value later. Use it for counters and other values that change.\n- `var` is the old form. It is still in older code and it leaks out of blocks, so avoid it in new code.\n\n`const` and `let` live in their **block**, the part between `{` and `}`. Outside that block the name does not exist. That is what stops a loop counter from colliding with another variable in the same function.\n\n`const` does **not** freeze the value. It freezes the **binding**: you cannot point the name at a different value. If the value is an object, its properties can still change. We look at that in the last section.",
        },
        {
          id: "declarations-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const name = \"Ada\";\nlet score = 0;\nscore = score + 10;\nvar legacy = \"old\";\n\nconsole.log(name, score, legacy);",
          output: ["Ada 10 old"],
        },
        {
          id: "declarations-case",
          type: "realCase",
          title: "The counter that crashed on the first click",
          situation: "A counter is declared with `const` at the top of a module, and a click handler adds one to it.",
          problem: "The first click throws `TypeError: Assignment to constant variable`.",
          cause: "`const` was used for a value that is reassigned, so the second assignment is rejected.",
          fix: "Use `let` for a value that changes, and keep `const` for bindings that stay the same. The type of declaration should match how the value is used.",
        },
        {
          id: "q-block",
          type: "question",
          ideaId: "block-scope",
          kind: "predict",
          prompt: "What does this print?",
          code: "if (true) {\n  let inside = 1;\n}\nconsole.log(inside);",
          options: [
            { id: "one", text: "1" },
            { id: "undef", text: "undefined" },
            { id: "ref", text: "A ReferenceError" },
          ],
          answerId: "ref",
          why: "inside belongs to the if block. After the block ends the name does not exist, so reading it throws.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "hoisting",
      title: "Hoisting",
      simpler:
        "Before code runs, the engine scans it and notes where every var and function is declared. It moves the note to the top, not the value.",
      blocks: [
        {
          id: "hoisting-text",
          type: "text",
          body: "Before a function runs, the engine reads it and **hoists** declarations. Two things are hoisted:\n\n- **Function declarations** are hoisted with their body, so you can call them before the line they appear on.\n- **`var` declarations** are hoisted, but only the declaration. The variable exists from the top of the function with the value `undefined`, and keeps that value until the assignment line runs.\n\n`let` and `const` are also known from the top of the block, but they are not initialized there. Reading one before its line is an error, which is the next section.\n\nHoisting explains the answer at the top of this page: the `var` name exists before its line, so printing it gives `undefined`. A function declaration is available even earlier, which is why helper functions can be written below the code that calls them.",
        },
        {
          id: "hoisting-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(a);\nvar a = 5;\n\nfunction greet() {\n  return \"hi\";\n}\n\nconsole.log(greet());",
          output: ["undefined", "hi"],
        },
        {
          id: "hoisting-case",
          type: "realCase",
          title: "The click handlers that all showed the last row",
          situation: "A loop uses `var` for its index, and each iteration creates a button that reads the index later.",
          problem: "Every button acts on the last row instead of its own.",
          cause: "`var` has one binding for the whole function, so all handlers share the same final value.",
          fix: "Use `let` inside the loop. Each iteration gets its own binding, so each handler keeps its own index.",
        },
        {
          id: "q-var-hoist",
          type: "question",
          ideaId: "var-scope",
          kind: "predict",
          prompt: "What does this print?",
          code: "for (var i = 0; i < 3; i++) {}\nconsole.log(i);",
          options: [
            { id: "zero", text: "0" },
            { id: "two", text: "2" },
            { id: "ref", text: "A ReferenceError" },
            { id: "three", text: "3" },
          ],
          answerId: "three",
          why: "var is scoped to the function, not the loop, so i survives the loop with its final value of 3.",
          difficulty: 2,
        },
        {
          id: "q-fn-hoist",
          type: "question",
          ideaId: "hoist-declaration",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(add(2, 3));\nfunction add(a, b) {\n  return a + b;\n}",
          options: [
            { id: "five", text: "5" },
            { id: "nan", text: "NaN" },
            { id: "ref", text: "A ReferenceError" },
            { id: "undef", text: "undefined" },
          ],
          answerId: "five",
          why: "A function declaration is hoisted with its body, so it can be called before the line it is written on.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "temporal-dead-zone",
      title: "The temporal dead zone",
      simpler:
        "The engine knows a let is coming, but the value is not ready until the line runs. Until then, asking for it is an error, not undefined.",
      blocks: [
        {
          id: "tdz-text",
          type: "text",
          body: "From the top of a block until the line that declares a `let` or `const`, the name is in the **temporal dead zone**. The engine knows the name belongs to this block, but it refuses to read it yet.\n\nTouching a TDZ name throws a `ReferenceError`. That includes `typeof`, unlike a name that was never declared: `typeof missing` is `\"undefined\"`, but `typeof pending` before `let pending` throws.\n\nThis is a feature, not a bug. It turns a subtle wrong value into a loud error. Code that would have printed `undefined` with `var` fails immediately with `let`, so the bug appears at its source.",
        },
        {
          id: "tdz-pic",
          type: "picture",
          diagram: "scope-chain",
          alt: "A name inside an inner scope is resolved there before outer scopes are searched.",
        },
        {
          id: "tdz-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "try {\n  console.log(count);\n  let count = 1;\n} catch (err) {\n  console.log(err.name);\n}",
          output: ["ReferenceError"],
        },
        {
          id: "q-tdz",
          type: "question",
          ideaId: "tdz",
          kind: "predict",
          prompt: "What does this print?",
          code: "function f() {\n  console.log(typeof value);\n  let value = 1;\n}\nf();",
          options: [
            { id: "undef", text: "undefined", misconceptionId: "tdz-undefined" },
            { id: "num", text: "number" },
            { id: "str", text: "string" },
            { id: "ref", text: "A ReferenceError" },
          ],
          answerId: "ref",
          why: "value is in the temporal dead zone, and even typeof is not allowed to read it before its declaration runs.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "binding",
      title: "const and mutation",
      simpler:
        "const is a padlock on the label. The box it is stuck to can still be opened and its contents changed.",
      blocks: [
        {
          id: "binding-text",
          type: "text",
          body: "A `const` binding cannot be **reassigned**. That is all it promises. The value itself can still change when it is an object or an array, because those are mutable.\n\n`const user = { name: \"Ada\" }` lets you run `user.name = \"Bo\"`. What you cannot do is `user = { name: \"Bo\" }`, because that points the name at a new object.\n\nThis is why `const` is the normal choice even for objects: it protects the **identity** of the value, and the parts that change are still visible and intentional. To get a truly frozen object, use `Object.freeze`, and remember that it is shallow.",
        },
        {
          id: "binding-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const user = { name: \"Ada\" };\nuser.name = \"Bo\";\nconsole.log(user.name);\n\nconst list = [1, 2];\nlist.push(3);\nconsole.log(list.length);",
          output: ["Bo", "3"],
        },
        {
          id: "q-const",
          type: "question",
          ideaId: "const-binding",
          kind: "predict",
          prompt: "What does this print?",
          code: "const config = { debug: true };\nconfig.debug = false;\nconfig = {};\nconsole.log(config.debug);",
          options: [
            { id: "true", text: "true" },
            { id: "false", text: "false", misconceptionId: "const-frozen" },
            { id: "err", text: "A TypeError" },
          ],
          answerId: "err",
          why: "Changing the property is allowed, but pointing the const name at a new object is not. The reassignment throws a TypeError.",
          difficulty: 2,
        },
        {
          id: "q-var-leak",
          type: "question",
          ideaId: "var-scope",
          kind: "predict",
          prompt: "What does this print?",
          code: "function show() {\n  if (true) {\n    var x = 1;\n  }\n  return x;\n}\nconsole.log(show());",
          options: [
            { id: "one", text: "1" },
            { id: "undef", text: "undefined" },
            { id: "ref", text: "A ReferenceError" },
            { id: "nan", text: "NaN" },
          ],
          answerId: "one",
          why: "var is scoped to the whole function, so x is still visible after the if block and holds 1.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "const by default, let when the value is reassigned",
      "let inside loops that create handlers or await",
      "function declarations for helpers you want hoisted",
    ],
    avoid: [
      "var in new code",
      "reusing one name for two meanings",
      "mutating an object you only need to read",
    ],
  },

  explain: {
    prompt: "Why does printing a var before its line give undefined, while the same code with let throws? And what does const actually protect?",
    modelAnswer:
      "The engine hoists var declarations to the top of the function but leaves the value undefined until the assignment runs. let and const are also known from the top of the block, but they stay in the temporal dead zone until their line runs, so reading them throws a ReferenceError. const protects the binding, not the value: I cannot point the name at a new value, but I can still change the properties of an object it holds.",
  },

  reviewQuestions: [
    {
      id: "r-block",
      ideaId: "block-scope",
      kind: "predict",
      prompt: "What does this print?",
      code: "{ let a = 1; }\nconsole.log(typeof a);",
      options: [
        { id: "number", text: "number" },
        { id: "undef", text: "undefined" },
        { id: "ref", text: "A ReferenceError" },
      ],
      answerId: "undef",
      why: "a is block-scoped, so it does not exist outside the block. typeof on a name that was never declared returns the string \"undefined\" instead of throwing.",
      difficulty: 2,
    },
    {
      id: "r-hoist",
      ideaId: "hoist-declaration",
      kind: "predict",
      prompt: "What does this print?",
      code: "console.log(typeof f);\nfunction f() {}",
      options: [
        { id: "undef", text: "undefined", misconceptionId: "hoist-value" },
        { id: "fn", text: "function" },
        { id: "ref", text: "A ReferenceError" },
      ],
      answerId: "fn",
      why: "Function declarations are hoisted with their body, so f already exists and its type is function.",
      difficulty: 1,
    },
    {
      id: "r-const",
      ideaId: "const-binding",
      kind: "choice",
      prompt: "With `const user = { name: \"Ada\" }`, which change is allowed?",
      options: [
        { id: "reassign", text: "Reassigning user to a new object" },
        { id: "property", text: "Changing the name property" },
        { id: "redeclare", text: "Declaring user again with let in the same scope" },
      ],
      answerId: "property",
      why: "const protects the binding. The object is still mutable, so its properties can change.",
      difficulty: 1,
    },
  ],

  summary: [
    "const by default, let when the name is reassigned",
    "const and let are block-scoped",
    "var is function-scoped and hoisted as undefined",
    "Function declarations are hoisted with their body",
    "let and const throw in the temporal dead zone",
    "const protects the name, not the value",
  ],

  sources: [
    { label: "MDN: let", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let" },
    { label: "MDN: var", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/var" },
    { label: "MDN: Hoisting", url: "https://developer.mozilla.org/en-US/docs/Glossary/Hoisting" },
    { label: "MDN: const", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const" },
  ],
};
