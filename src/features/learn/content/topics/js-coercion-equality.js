// Same shape as js-basics.js (learn_topics).
export default {
  topicId: "js-coercion-equality",
  title: "Type coercion and equality",
  mystery: "0 == false is true but 0 === false is false. Same values, different answer — which operator coerces?",
  minutes: 35,
  lang: "js",
  requires: [],

  shortAnswer:
    "Some operators convert their operands before working, which is called coercion. == converts and then compares, so 0 == false is true. === compares type and value without converting. Object.is adds two differences: it treats NaN as equal and -0 as different from 0.",

  ideas: [
    { id: "coercion-rules", text: "Operators convert operands to string, number or boolean depending on the operator" },
    { id: "plus-vs-minus", text: "+ joins when either side is a string; -, * and / always convert to number" },
    { id: "truthiness", text: "false, 0, -0, 0n, empty string, null, undefined and NaN are falsy; everything else is truthy" },
    { id: "strict-equality", text: "=== compares type and value and never converts" },
    { id: "same-value-zero", text: "Object.is treats NaN as equal and -0 as different from 0; SameValueZero, used by includes, treats both as equal" },
  ],

  misconceptions: [
    {
      id: "loose-predictable",
      belief: "== is just a shorter way to write ===",
      correction: "== converts the operands first. That is why 0 == false is true and 0 === false is false.",
    },
    {
      id: "empty-array-falsy",
      belief: "an empty array or object is falsy",
      correction: "All objects are truthy, including [] and {}. Only the listed primitive values are falsy.",
    },
    {
      id: "plus-always-adds",
      belief: "+ always adds numbers",
      correction: "If either operand is a string, + joins both as text. - and * do convert to number.",
    },
    {
      id: "object-is-alias",
      belief: "Object.is behaves exactly like ===",
      correction: "Object.is(NaN, NaN) is true and Object.is(0, -0) is false, while === gives the opposite for both.",
    },
  ],

  sections: [
    {
      id: "coercion",
      title: "How coercion happens",
      simpler:
        "JavaScript sometimes changes a value into another type before an operation. It does this quietly, and the result can surprise you.",
      blocks: [
        {
          id: "coercion-text",
          type: "text",
          body: "**Coercion** is automatic conversion. Each operator has a rule:\n\n- `+` prefers **text**. If either side is a string, both are joined as text.\n- `-`, `*`, `/` and `%` work with **numbers**, so both sides are converted to numbers.\n- Comparisons such as `<` and `>` convert to numbers too.\n\nBoolean contexts are different: `if`, `&&`, `||` and `!` ask whether a value is **truthy** or **falsy**, covered in the next section.\n\nThe practical rule is simple: **convert at the boundary**. When data arrives from a form, a URL or `localStorage`, turn it into the type you need with `Number(text)`, `String(value)` or `Boolean(value)`, and keep the rest of the code in one type. Relying on implicit coercion is how `\"5\" + 5` becomes `\"55\"`.",
        },
        {
          id: "coercion-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(\"5\" + 2);\nconsole.log(\"5\" - 2);\nconsole.log(true + 1);\nconsole.log(null + 1);\nconsole.log(undefined + 1);\nconsole.log(JSON.stringify([] + []));",
          output: ["52", "3", "2", "1", "NaN", "\"\""],
        },
        {
          id: "coercion-case",
          type: "realCase",
          title: "The total that turned into text",
          situation: "An order form adds a fixed fee to a quantity read from an input.",
          problem: "The order summary shows `5` followed by the fee instead of the sum.",
          cause: "`input.value` is a string, and `+` joined the string and the number.",
          fix: "Read it as a number once: `const quantity = Number(input.value)`, then add. Inputs of type number also offer `input.valueAsNumber`.",
        },
        {
          id: "q-coercion",
          type: "question",
          ideaId: "coercion-rules",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(\"10\" - \"4\", \"10\" + \"4\");",
          options: [
            { id: "six-104", text: "6 104" },
            { id: "six-14", text: "6 14" },
            { id: "tenfour-104", text: "\"10\" \"4\"" },
            { id: "nan-104", text: "NaN 104" },
          ],
          answerId: "six-104",
          why: "- converts both strings to numbers and subtracts. + sees strings and joins them.",
          difficulty: 2,
        },
        {
          id: "q-plus",
          type: "question",
          ideaId: "plus-vs-minus",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(1 + 2 + \"3\", \"1\" + 2 + 3);",
          options: [
            { id: "33-123", text: "33 123" },
            { id: "6-123", text: "6 123" },
            { id: "33-6", text: "33 6" },
            { id: "15-15", text: "15 15" },
          ],
          answerId: "33-123",
          why: "+ runs left to right. Numbers add until a string appears; once it does, everything after it is joined as text.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "truthiness",
      title: "Truthiness",
      simpler:
        "In a condition, every value counts as yes or no. A few values count as no, and everything else counts as yes, even empty lists.",
      blocks: [
        {
          id: "truthiness-text",
          type: "text",
          body: "A condition converts its value to a boolean. The **falsy** values are exactly:\n\n`false`, `0`, `-0`, `0n`, `\"\"`, `null`, `undefined`, `NaN`.\n\nEverything else is **truthy**, including `\"0\"`, `\"false\"`, `[]`, `{}` and functions.\n\nThis matters because `if (count)` is false for `count = 0`, even when 0 is a valid count. Use an explicit check when 0 or an empty string is meaningful: `if (count !== undefined)`.\n\nFor defaults, choose the operator by intent. `||` replaces any falsy value, so it also replaces 0 and `\"\"`. `??` replaces only `null` and `undefined`, which is usually what you want for optional data.",
        },
        {
          id: "truthiness-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(Boolean(0), Boolean(\"0\"));\nconsole.log(Boolean(\"\"), Boolean([]));\nconsole.log(Boolean({}), Boolean(null));\nconsole.log(Boolean(NaN), Boolean(0n));",
          output: ["false true", "false true", "true false", "false false"],
        },
        {
          id: "truthiness-case",
          type: "realCase",
          title: "The setting that reset to zero",
          situation: "A player's high score is loaded and shown with `const best = savedScore || 0`.",
          problem: "A real high score of 0 after the first game is ignored, and a default is used instead.",
          cause: "0 is falsy, so `||` replaced it.",
          fix: "Use `savedScore ?? 0` so only null and undefined get the default, and keep a valid 0.",
        },
        {
          id: "q-truthy",
          type: "question",
          ideaId: "truthiness",
          kind: "choice",
          prompt: "Which value is **falsy**?",
          options: [
            { id: "str", text: "\"0\"" },
            { id: "arr", text: "[]", misconceptionId: "empty-array-falsy" },
            { id: "zero", text: "0" },
            { id: "obj", text: "{}", misconceptionId: "empty-array-falsy" },
          ],
          answerId: "zero",
          why: "0 is on the falsy list. The string \"0\" and the empty array and object are truthy.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "equality",
      title: "== versus ===",
      simpler:
        "Three equals signs ask: exactly the same type and value? Two equals signs ask: the same after I convert one side? The conversion is where the surprises live.",
      blocks: [
        {
          id: "equality-text",
          type: "text",
          body: "`===` is **strict equality**: both sides must have the same type and value. No conversion happens.\n\n`==` is **loose equality**: if the types differ, one side is converted using rules that are hard to remember. `0 == false` is true, `\"1\" == 1` is true, and `null == undefined` is true while `null === undefined` is false.\n\nUse `===` and `!==` almost everywhere. The one common exception is `value == null`, which is true for both `null` and `undefined` and is a short way to check for either. Write that deliberately, not by accident.\n\nObjects are compared by reference with either operator, so two equal-looking objects are never `===` unless they are the same object.",
        },
        {
          id: "equality-pic",
          type: "picture",
          diagram: "copy-vs-reference",
          alt: "Two names, first and second, point to one object, so they compare equal; a separate object does not",
        },
        {
          id: "equality-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(0 == false, 0 === false);\nconsole.log(\"1\" == 1, \"1\" === 1);\nconsole.log(null == undefined, null === undefined);",
          output: ["true false", "true false", "true false"],
        },
        {
          id: "equality-case",
          type: "realCase",
          title: "The discount that fired on an empty field",
          situation: "A checkout applies a discount when `discount == 0`.",
          problem: "An empty discount field also triggers the branch.",
          cause: "An empty string is converted to 0 by loose equality, so `\"\" == 0` is true.",
          fix: "Convert the input first, then compare with `=== 0`. Keep `==` only for the deliberate `value == null` check.",
        },
        {
          id: "q-strict",
          type: "question",
          ideaId: "strict-equality",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(0 == \"\", 0 === \"\");",
          options: [
            { id: "true-true", text: "true true" },
            { id: "true-false", text: "true false" },
            { id: "false-false", text: "false false" },
            { id: "false-true", text: "false true" },
          ],
          answerId: "true-false",
          why: "== converts the empty string to 0 and returns true. === sees two different types and returns false.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "same-value-zero",
      title: "Object.is and SameValueZero",
      simpler:
        "Object.is is a stricter cousin of ===. It gets NaN right and treats 0 and -0 as different. Some methods use a third rule that treats them as the same.",
      blocks: [
        {
          id: "same-value-zero-text",
          type: "text",
          body: "`Object.is(a, b)` is like `===`, with two differences:\n\n- `Object.is(NaN, NaN)` is **true**.\n- `Object.is(0, -0)` is **false**.\n\nThe `===` operator gives the opposite for both.\n\nA third rule, **SameValueZero**, is used by `Array.prototype.includes`, `Map` and `Set`. It treats `NaN` as equal (like `Object.is`) and also treats `0` and `-0` as equal. That is why `[NaN].includes(NaN)` is true even though `[NaN].indexOf(NaN)` is -1.\n\nIn day-to-day code you rarely need `Object.is`. Reach for it when NaN or signed zero matters, and prefer `Number.isNaN` when you only need to detect NaN.",
        },
        {
          id: "same-value-zero-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "console.log(NaN === NaN, Object.is(NaN, NaN));\nconsole.log(0 === -0, Object.is(0, -0));\nconsole.log([NaN].includes(NaN));",
          output: ["false true", "true false", "true"],
        },
        {
          id: "q-object-is",
          type: "question",
          ideaId: "same-value-zero",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log(NaN === NaN, Object.is(NaN, NaN));",
          options: [
            { id: "false-true", text: "false true" },
            { id: "true-true", text: "true true" },
            { id: "false-false", text: "false false" },
            { id: "true-false", text: "true false" },
          ],
          answerId: "false-true",
          why: "=== follows the rule that NaN is never equal to itself. Object.is has a special case that makes two NaNs equal.",
          difficulty: 2,
        },
        {
          id: "q-includes",
          type: "question",
          ideaId: "same-value-zero",
          kind: "predict",
          prompt: "What does this print?",
          code: "console.log([NaN].includes(NaN), [0].includes(-0));",
          options: [
            { id: "true-true", text: "true true" },
            { id: "true-false", text: "true false" },
            { id: "false-true", text: "false true" },
            { id: "false-false", text: "false false" },
          ],
          answerId: "true-true",
          why: "includes uses SameValueZero, which treats NaN as equal to NaN and 0 as equal to -0.",
          difficulty: 3,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "=== and !== for almost every comparison",
      "Number() on values that arrive as text",
      "?? when only null and undefined should get a default",
    ],
    avoid: [
      "== except for the deliberate value == null check",
      "relying on + to add values that might be strings",
      "treating 0 or an empty string as missing",
    ],
  },

  explain: {
    prompt: "Why is 0 == false true while 0 === false is false? And when would you use Object.is instead of ===?",
    modelAnswer:
      "== converts the operands to a common type before comparing, so false becomes 0 and the comparison is true. === does not convert, so a number and a boolean are different types and the result is false. I use Object.is when NaN or -0 matters, because Object.is treats two NaNs as equal and treats 0 and -0 as different, which is the opposite of ===.",
  },

  reviewQuestions: [
    {
      id: "r-falsy",
      ideaId: "truthiness",
      kind: "choice",
      prompt: "Which value is truthy?",
      options: [
        { id: "emptystr", text: "\"\"" },
        { id: "zero", text: "0" },
        { id: "obj", text: "{}" },
      ],
      answerId: "obj",
      why: "Every object is truthy, including an empty one. The empty string and 0 are falsy.",
      difficulty: 1,
    },
    {
      id: "r-loose",
      ideaId: "strict-equality",
      kind: "predict",
      prompt: "What does this print?",
      code: "console.log(\"2\" == 2, \"2\" === 2);",
      options: [
        { id: "true-true", text: "true true" },
        { id: "true-false", text: "true false" },
        { id: "false-false", text: "false false" },
      ],
      answerId: "true-false",
      why: "== converts the string to a number; === sees different types.",
      difficulty: 1,
    },
    {
      id: "r-signed-zero",
      ideaId: "same-value-zero",
      kind: "predict",
      prompt: "What does this print?",
      code: "console.log(0 === -0, Object.is(0, -0));",
      options: [
        { id: "true-true", text: "true true" },
        { id: "true-false", text: "true false" },
        { id: "false-true", text: "false true" },
        { id: "false-false", text: "false false" },
      ],
      answerId: "true-false",
      why: "=== treats 0 and -0 as equal. Object.is separates them.",
      difficulty: 2,
    },
  ],

  summary: [
    "+ joins when either side is text; -, *, / convert to number",
    "Convert values at the boundary, not every time you use them",
    "Falsy: false, 0, -0, 0n, empty string, null, undefined, NaN",
    "Use === and !==; reserve == for the value == null check",
    "Object.is makes NaN equal and 0 different from -0",
    "includes, Map and Set use SameValueZero",
  ],

  sources: [
    { label: "MDN: Equality comparisons", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness" },
    { label: "MDN: Type coercion", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures#type_coercion" },
    { label: "MDN: Object.is", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is" },
    { label: "MDN: Truthy", url: "https://developer.mozilla.org/en-US/docs/Glossary/Truthy" },
  ],
};
