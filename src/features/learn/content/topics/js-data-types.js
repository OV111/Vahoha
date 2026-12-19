// Same shape as js-basics.js (learn_topics).
export default {
  topicId: "js-data-types",
  title: "Primitive types and typeof",
  mystery: "In JavaScript, typeof null returns 'object'. Why does the language call an empty value an object?",
  minutes: 30,
  lang: "js",
  requires: [],

  shortAnswer:
    "JavaScript has seven primitive types and one object type. Primitives are copied and compared by value; objects are shared and compared by reference. typeof reports most types, but it has old quirks: null looks like an object and arrays are not reported at all.",

  ideas: [
    { id: "seven-primitives", text: "The primitives are string, number, boolean, null, undefined, symbol and bigint" },
    { id: "copy-vs-reference", text: "Primitives are copied by value; objects and arrays are shared by reference" },
    { id: "typeof-quirks", text: "typeof null is object, typeof an array is object, and typeof a function is function" },
    { id: "nan-number", text: "NaN is a number value that is not equal to itself; check it with Number.isNaN" },
    { id: "bigint-symbol", text: "bigint and symbol are primitives with their own rules and cannot be mixed freely with numbers or strings" },
  ],

  misconceptions: [
    {
      id: "null-object",
      belief: "null is an object because typeof null is object",
      correction: "null is a primitive. The object result is a bug kept for compatibility since the first version of the language.",
    },
    {
      id: "typeof-array",
      belief: "typeof [] returns array",
      correction: "It returns object, like every object. Use Array.isArray to tell an array apart.",
    },
    {
      id: "nan-equals",
      belief: "NaN equals itself, so NaN === NaN is true",
      correction: "NaN is never equal to anything, including itself. Use Number.isNaN to test for it.",
    },
    {
      id: "bigint-number",
      belief: "a bigint is just a number with an n",
      correction: "bigint and number are different types. Adding them throws a TypeError; convert one side first.",
    },
  ],

  sections: [
    {
      id: "primitives",
      title: "The primitive types",
      simpler:
        "There are seven simple kinds of value, and everything else is an object. A simple value is copied when you move it.",
      blocks: [
        {
          id: "primitives-text",
          type: "text",
          body: "A **primitive** is a value that is not an object. JavaScript has seven:\n\n- **string**: text, `\"hello\"`\n- **number**: `42`, `3.14`, `NaN`, `Infinity`\n- **bigint**: whole numbers of any size, written `42n`\n- **boolean**: `true` or `false`\n- **undefined**: a value that was never given\n- **null**: an empty value, set on purpose\n- **symbol**: a unique key, used mostly inside libraries\n\nEverything else is an **object**: plain objects, arrays, functions, dates, maps. Objects can hold primitives and other objects.\n\nYou do not declare a type in JavaScript. A variable can hold a string now and a number later. That is what makes the language dynamic, and it is why checking types matters when data comes from outside your code.",
        },
        {
          id: "primitives-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(typeof \"hi\");\nconsole.log(typeof 42);\nconsole.log(typeof 42n);\nconsole.log(typeof true);\nconsole.log(typeof undefined);\nconsole.log(typeof Symbol(\"id\"));\nconsole.log(typeof null);\nconsole.log(typeof []);\nconsole.log(typeof {});\nconsole.log(typeof function () {});",
          output: ["string", "number", "bigint", "boolean", "undefined", "symbol", "object", "object", "object", "function"],
        },
        {
          id: "primitives-case",
          type: "realCase",
          title: "The quantity that joined instead of adding",
          situation: "An input value is read with `input.value` and used in a calculation.",
          problem: "A quantity of 10 becomes 101 after one click, not 11.",
          cause: "`input.value` is always a string, so `+` joined the text \"10\" with the number 1.",
          fix: "Convert at the boundary: `const quantity = Number(input.value)`. For number inputs, `input.valueAsNumber` does it directly.",
        },
        {
          id: "q-typeof",
          type: "question",
          ideaId: "seven-primitives",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(typeof 1n, typeof Symbol(\"x\"));",
          options: [
            { id: "bi-sym", text: "bigint symbol" },
            { id: "num-sym", text: "number symbol" },
            { id: "bi-str", text: "bigint string" },
            { id: "obj-obj", text: "object object" },
          ],
          answerId: "bi-sym",
          why: "1n is a bigint and Symbol(\"x\") is a symbol. Both are primitives, so typeof reports their own names.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "copy-or-share",
      title: "Copied or shared",
      simpler:
        "A number is like a note: copying it gives both people their own. An object is like a shared house: copying the address does not build a second house.",
      blocks: [
        {
          id: "copy-or-share-text",
          type: "text",
          body: "When you assign a **primitive**, its value is **copied**. Two variables then hold two independent values.\n\nWhen you assign an **object or array**, only the **reference** is copied, a kind of address. Both names lead to the **same** object, so a change through one is visible through the other.\n\nThe same happens when you pass an object to a function: the function receives the same reference and can change it.\n\nComparison follows the same rule. `===` on primitives compares the values. `===` on objects asks **is it the same object**. Two objects with equal contents are still two objects, so the result is `false`. Make a copy with spread (`{ ...user }`, `[...list]`) when you need one, and remember that spread copies only one level deep.",
        },
        { id: "copy-or-share-pic", type: "picture", diagram: "copy-vs-reference", alt: "A number is copied; two names can point to the same object" },
        {
          id: "copy-or-share-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "let a = 10;\nlet b = a;\nb = 20;\nconsole.log(a);\n\nconst first = { n: 1 };\nconst second = first;\nsecond.n = 2;\nconsole.log(first.n);",
          output: ["10", "2"],
        },
        {
          id: "copy-or-share-case",
          type: "realCase",
          title: "The cart that changed on both screens",
          situation: "A cart object is placed into a history list before checkout.",
          problem: "When the cart is emptied after checkout, the saved history also becomes empty.",
          cause: "The history stored the same object reference, not a copy.",
          fix: "Copy at the boundary: push `{ ...cart, items: [...cart.items] }` so later edits do not reach the saved one.",
        },
        {
          id: "q-ref",
          type: "question",
          ideaId: "copy-vs-reference",
          kind: "predict",
          prompt: "What does this print?",
          code: "const first = { n: 1 };\nconst second = first;\nsecond.n = 2;\nconsole.log(first.n);",
          options: [
            { id: "one", text: "1" },
            { id: "two", text: "2" },
            { id: "undef", text: "undefined" },
          ],
          answerId: "two",
          why: "first and second hold the same reference, so changing through second is visible through first.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "typeof-quirks",
      title: "typeof and its quirks",
      simpler:
        "typeof is a quick way to ask what a value is, but it was written a long time ago and has three strange answers you must remember.",
      blocks: [
        {
          id: "typeof-quirks-text",
          type: "text",
          body: "`typeof` returns a short string for a value. Most of the time it is what you expect, with three exceptions:\n\n- `typeof null` is `\"object\"`. `null` is a primitive. The result is an old bug kept so that existing pages do not break.\n- `typeof []` is `\"object\"`, and so is every object. Use `Array.isArray(value)` to test for an array.\n- `typeof function () {}` is `\"function\"`, although functions are objects too. This one is a useful convenience.\n\nA name that was never declared gives `\"undefined\"` instead of throwing, which makes `typeof x === \"undefined\"` a safe check for a missing global. But a name in the temporal dead zone still throws.",
        },
        {
          id: "typeof-quirks-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(typeof null);\nconsole.log(Array.isArray([]), typeof []);\nconsole.log(typeof missing);",
          output: ["object", "true object", "undefined"],
        },
        {
          id: "typeof-quirks-case",
          type: "realCase",
          title: "The guard that accepted null",
          situation: "A function receives an optional object and guards with `typeof value === \"object\"`.",
          problem: "It crashes later when it reads a property of `null`.",
          cause: "`typeof null` is `\"object\"`, so the guard let `null` through.",
          fix: "Check for null explicitly: `value !== null && typeof value === \"object\"`. For arrays, use `Array.isArray`.",
        },
        {
          id: "q-null",
          type: "question",
          ideaId: "typeof-quirks",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(typeof null);",
          options: [
            { id: "null", text: "null" },
            { id: "obj", text: "object" },
            { id: "undef", text: "undefined" },
            { id: "prim", text: "primitive" },
          ],
          answerId: "obj",
          why: "typeof null is \"object\". It is a long-standing bug kept for compatibility, not a statement that null is an object.",
          difficulty: 1,
        },
        {
          id: "q-array",
          type: "question",
          ideaId: "typeof-quirks",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(Array.isArray([]), typeof []);",
          options: [
            { id: "t-arr", text: "true array", misconceptionId: "typeof-array" },
            { id: "t-obj", text: "true object" },
            { id: "f-obj", text: "false object" },
            { id: "f-arr", text: "false array" },
          ],
          answerId: "t-obj",
          why: "Array.isArray reports true for an array, but typeof reports object for every array.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "special-values",
      title: "NaN, Infinity and bigint",
      simpler:
        "Some values in JavaScript are strange. NaN means a calculation failed. Infinity is bigger than any number. bigint is for whole numbers too large for number.",
      blocks: [
        {
          id: "special-values-text",
          type: "text",
          body: "`NaN` means **not a number**, but its type is `number`. It is the result of a failed numeric operation, such as `Number(\"ten\")`. It is never equal to anything, including itself, so test it with `Number.isNaN(value)`.\n\n`Infinity` and `-Infinity` are numbers too. You get them from dividing by zero or overflowing. `-0` exists and is distinct from `0` only in a few comparisons, which is why `Object.is(-0, 0)` is `false`.\n\n**bigint** holds whole numbers of any size. Write it with an `n`, like `10n`. You cannot add a bigint and a number; convert one side first. Use bigint for large ids and money in minor units, not for ordinary arithmetic.\n\n**symbol** is a unique value, often used as an object key that should not clash with user data. Two symbols with the same description are still different values.",
        },
        {
          id: "special-values-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(typeof NaN, NaN === NaN, Number.isNaN(NaN));\nconsole.log(0.1 + 0.2 === 0.3);\nconsole.log(10n + 5n);\nconsole.log(typeof 10n);",
          output: ["number false true", "false", "15n", "bigint"],
        },
        {
          id: "q-nan",
          type: "question",
          ideaId: "nan-number",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(typeof NaN, Number.isNaN(\"abc\"));",
          options: [
            { id: "num-true", text: "number true" },
            { id: "num-false", text: "number false" },
            { id: "nan-false", text: "NaN false" },
            { id: "nan-true", text: "NaN true" },
          ],
          answerId: "num-false",
          why: "NaN is a number. Number.isNaN does not coerce, so a string is not NaN and the result is false.",
          difficulty: 2,
        },
        {
          id: "q-bigint",
          type: "question",
          ideaId: "bigint-symbol",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(1n + 1);",
          options: [
            { id: "two", text: "2" },
            { id: "twon", text: "2n" },
            { id: "nan", text: "NaN" },
            { id: "err", text: "A TypeError" },
          ],
          answerId: "err",
          why: "Arithmetic cannot mix bigint and number. Convert one side, for example Number(1n) + 1 or 1n + BigInt(1).",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "typeof for a quick primitive check",
      "Array.isArray to test for an array",
      "Number.isNaN to test for a failed calculation",
    ],
    avoid: [
      "typeof value === \"object\" without a null check",
      "relying on typeof to tell arrays from objects",
      "mixing bigint and number in arithmetic",
    ],
  },

  explain: {
    prompt: "Why is typeof null misleading, and what is the difference between copying a primitive and copying an object?",
    modelAnswer:
      "typeof null returns \"object\" because of a bug kept for compatibility, but null is a primitive and should be checked explicitly. A primitive is copied by value, so two variables hold independent values. An object only copies its reference, so two names point at the same object and a change through one is visible through the other. Comparison follows the same split: primitives compared by value, objects only equal when they are the same object.",
  },

  reviewQuestions: [
    {
      id: "r-array",
      ideaId: "typeof-quirks",
      kind: "choice",
      prompt: "Which check correctly identifies an array?",
      options: [
        { id: "typeof", text: "typeof value === \"array\"" },
        { id: "isarray", text: "Array.isArray(value)" },
        { id: "instance", text: "value instanceof Object" },
      ],
      answerId: "isarray",
      why: "typeof never returns \"array\", and instanceof Object is true for every object, including plain objects.",
      difficulty: 1,
    },
    {
      id: "r-nan",
      ideaId: "nan-number",
      kind: "predict",
      prompt: "What does this print?",
      code: "console.log(NaN === NaN, Number.isNaN(NaN));",
      options: [
        { id: "true-true", text: "true true" },
        { id: "false-true", text: "false true" },
        { id: "false-false", text: "false false" },
      ],
      answerId: "false-true",
      why: "NaN is never equal to itself, but Number.isNaN correctly detects it.",
      difficulty: 1,
    },
    {
      id: "r-primitive",
      ideaId: "seven-primitives",
      kind: "choice",
      prompt: "Which value is **not** a primitive?",
      options: [
        { id: "symbol", text: "symbol" },
        { id: "bigint", text: "bigint" },
        { id: "array", text: "an array" },
      ],
      answerId: "array",
      why: "An array is an object. symbol and bigint are both primitives.",
      difficulty: 1,
    },
  ],

  summary: [
    "Seven primitives; everything else is an object",
    "Primitives copy by value, objects share a reference",
    "typeof null is object; check null explicitly",
    "typeof [] is object; use Array.isArray",
    "NaN is a number and never equals itself",
    "bigint and number cannot be mixed in arithmetic",
  ],

  sources: [
    { label: "MDN: Data types", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures" },
    { label: "MDN: typeof", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof" },
    { label: "MDN: BigInt", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt" },
    { label: "MDN: Symbol", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Symbol" },
  ],
};
