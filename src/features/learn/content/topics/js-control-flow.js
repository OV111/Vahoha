// Same shape as js-basics.js (learn_topics).
export default {
  topicId: "js-control-flow",
  title: "Control flow, loops and strict mode",
  mystery: "A loop looks like it should run three times, but it runs forever. What did the check miss?",
  minutes: 35,
  lang: "js",
  requires: [],

  shortAnswer:
    "Control flow decides which code runs. if and switch choose a path, and loops repeat one. switch matches with === and falls through until a break. for, while and do...while differ in when they check the condition. Strict mode turns silent mistakes into errors.",

  ideas: [
    { id: "branches", text: "if, else if and else run one path; switch matches with === and falls through without break" },
    { id: "for-classic", text: "for (init; condition; update) runs the body while the condition is truthy" },
    { id: "while-do", text: "while checks the condition first; do...while runs the body at least once" },
    { id: "iteration", text: "for...of reads values, for...in reads keys, and break and continue change the flow" },
    { id: "strict-mode", text: "strict mode turns silent mistakes, such as assigning to an undeclared name, into errors" },
  ],

  misconceptions: [
    {
      id: "switch-fallthrough",
      belief: "switch stops at the matching case",
      correction: "It falls through to the next case until a break or the end of the switch. That is why each case usually ends with break.",
    },
    {
      id: "forin-values",
      belief: "for...in gives the values of an array",
      correction: "for...in gives keys, which for an array are the string indices. Use for...of to read values.",
    },
    {
      id: "while-once",
      belief: "while always runs the body at least once",
      correction: "while checks first and may run zero times. do...while is the form that always runs once.",
    },
    {
      id: "strict-silent",
      belief: "assigning to an undeclared name just creates a global",
      correction: "In strict mode it throws a ReferenceError. That is the point of strict mode: catch the typo at once.",
    },
  ],

  sections: [
    {
      id: "branches",
      title: "If and switch",
      simpler:
        "if picks a path when a condition is true. switch compares one value with a list of cases, but it keeps going until you tell it to stop.",
      blocks: [
        {
          id: "branches-text",
          type: "text",
          body: "`if` runs a block when its condition is **truthy**. `else if` adds another test, and `else` is the fallback. Only one branch runs.\n\n`switch` compares one value with each `case` using **strict equality**. Two rules catch people:\n\n- Without `break`, execution **falls through** into the next case. Sometimes that is useful, but usually it is a bug.\n- The `default` case runs when no case matches, no matter where it is written.\n\nUse `if` for ranges and combined conditions, and `switch` for a fixed set of exact values such as a status or a role. When the branches return, `return` replaces `break` and keeps the function flat.",
        },
        {
          id: "branches-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const role = \"admin\";\nif (role === \"admin\") {\n  console.log(\"full access\");\n} else if (role === \"editor\") {\n  console.log(\"edit access\");\n} else {\n  console.log(\"read access\");\n}\n\nswitch (role) {\n  case \"admin\":\n    console.log(\"admin\");\n  case \"editor\":\n    console.log(\"editor\");\n    break;\n  default:\n    console.log(\"guest\");\n}",
          output: ["full access", "admin", "editor"],
        },
        {
          id: "branches-case",
          type: "realCase",
          title: "The switch that ran two cases",
          situation: "A `switch` prints a label for each subscription tier.",
          problem: "The `admin` tier also prints the `editor` label.",
          cause: "The `admin` case had no `break`, so execution fell through into `editor`.",
          fix: "End every case with `break` or `return`, unless the fall-through is deliberate and commented.",
        },
        {
          id: "q-if",
          type: "question",
          ideaId: "branches",
          kind: "predict",
          prompt: "What does this print?",
          code: "const score = 0;\nif (score) {\n  console.log(\"scored\");\n} else {\n  console.log(\"empty\");\n}",
          options: [
            { id: "scored", text: "scored" },
            { id: "empty", text: "empty" },
            { id: "both", text: "scored and empty" },
            { id: "none", text: "nothing" },
          ],
          answerId: "empty",
          why: "0 is falsy, so the if branch does not run and the else branch does. A valid score of 0 needs an explicit check.",
          difficulty: 1,
        },
        {
          id: "q-switch",
          type: "question",
          ideaId: "branches",
          kind: "predict",
          prompt: "What does this print?",
          code: "const tier = \"basic\";\nswitch (tier) {\n  case \"basic\":\n    console.log(\"basic\");\n  case \"pro\":\n    console.log(\"pro\");\n    break;\n  default:\n    console.log(\"other\");\n}",
          options: [
            { id: "basic", text: "basic" },
            { id: "basic-pro", text: "basic pro" },
            { id: "pro", text: "pro" },
            { id: "other", text: "other" },
          ],
          answerId: "basic-pro",
          why: "basic matches, prints, has no break, and falls through into pro before the break stops it.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "loops",
      title: "Loops",
      simpler:
        "A loop repeats a block while a condition holds. The classic for has a start, a check and a step. while checks each time. do...while checks after the body.",
      blocks: [
        {
          id: "loops-text",
          type: "text",
          body: "A `for` loop has three parts: **init** (runs once), **condition** (checked before each turn) and **update** (runs after each turn). If the condition never becomes falsy, the loop never ends.\n\n`while` checks before each turn, so it may run zero times. `do...while` runs the body first and checks after, so it always runs at least once.\n\nThe classic mistake is forgetting to change the value the condition tests. A loop that adds to a total but never increases its counter runs forever. In the browser that freezes the tab; in Node it blocks the whole process.\n\nUse the form that makes the end obvious. A `for` with a clear counter is best when you know the number of turns. A `while` is best when you wait for a condition, such as input that becomes valid.",
        },
        { id: "loops-pic", type: "picture", diagram: "loop-bindings", alt: "With var, every callback shares one counter; with let, each turn gets its own" },
        {
          id: "loops-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "let total = 0;\nfor (let i = 1; i <= 4; i++) {\n  total = total + i;\n}\nconsole.log(total);\n\nlet n = 3;\nwhile (n > 0) {\n  console.log(n);\n  n = n - 1;\n}\n\nlet count = 0;\ndo {\n  count = count + 1;\n} while (count < 1);\nconsole.log(count);",
          output: ["10", "3", "2", "1", "1"],
        },
        {
          id: "loops-case",
          type: "realCase",
          title: "The page that froze",
          situation: "A `while` loop reads the next page of results until a page is empty.",
          problem: "The tab freezes and the request never finishes.",
          cause: "When the server returns the same non-empty page, the loop keeps reading it because nothing changes the condition.",
          fix: "Advance the cursor on every turn, and add a maximum page count so a bad response can stop the loop.",
        },
        {
          id: "q-for",
          type: "question",
          ideaId: "for-classic",
          kind: "predict",
          prompt: "What does this print?",
          code: "let sum = 0;\nfor (let i = 0; i < 3; i++) {\n  sum = sum + i;\n}\nconsole.log(sum);",
          options: [
            { id: "three", text: "3" },
            { id: "six", text: "6" },
            { id: "zero", text: "0" },
            { id: "four", text: "4" },
          ],
          answerId: "three",
          why: "i takes 0, 1 and 2, so sum becomes 0 + 1 + 2 = 3. The update runs after each turn and stops when i reaches 3.",
          difficulty: 1,
        },
        {
          id: "q-while",
          type: "question",
          ideaId: "while-do",
          kind: "predict",
          prompt: "What does this print?",
          code: "let n = 0;\nwhile (n < 3) {\n  n = n + 1;\n}\nconsole.log(n);",
          options: [
            { id: "two", text: "2" },
            { id: "three", text: "3" },
            { id: "four", text: "4" },
            { id: "zero", text: "0" },
          ],
          answerId: "three",
          why: "The body runs for n = 0, 1 and 2, then n becomes 3 and the condition fails.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "iteration",
      title: "Iterating collections",
      simpler:
        "for...of walks the values of a list. for...in walks the names of an object. break leaves the loop, continue skips to the next turn.",
      blocks: [
        {
          id: "iteration-text",
          type: "text",
          body: "`for...of` reads the **values** of anything iterable: arrays, strings, maps, sets. It is the normal choice for an array.\n\n`for...in` reads the **keys** of an object. On an array those keys are the string indices `\"0\"`, `\"1\"`, so it is the wrong tool for values. It also walks inherited keys, so guard with `Object.hasOwn` when that matters.\n\n`break` leaves the loop immediately. `continue` skips the rest of the current turn and moves to the next one. Both work in every loop form.\n\nWhen you only need a result from the list, a method such as `map`, `filter` or `reduce` often says the intent more clearly than a loop with a mutable total.",
        },
        {
          id: "iteration-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const fruits = [\"apple\", \"banana\"];\nfor (const fruit of fruits) {\n  console.log(fruit);\n}\n\nconst user = { name: \"Ada\", age: 36 };\nfor (const key in user) {\n  console.log(key);\n}\n\nfor (let i = 0; i < 5; i++) {\n  if (i === 2) continue;\n  if (i === 4) break;\n  console.log(i);\n}",
          output: ["apple", "banana", "name", "age", "0", "1", "3"],
        },
        {
          id: "q-for-of",
          type: "question",
          ideaId: "iteration",
          kind: "predict",
          prompt: "What does this print?",
          code: "const items = [\"a\", \"b\"];\nfor (const key in items) {\n  console.log(key);\n}",
          options: [
            { id: "values", text: "a b" },
            { id: "keys", text: "0 1" },
            { id: "err", text: "A TypeError" },
            { id: "undef", text: "undefined undefined" },
          ],
          answerId: "keys",
          why: "for...in reads keys. For an array those keys are the index strings \"0\" and \"1\", printed on separate lines.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "strict-mode",
      title: "Strict mode",
      simpler:
        "Strict mode is a switch that makes JavaScript complain about mistakes it used to ignore.",
      blocks: [
        {
          id: "strict-mode-text",
          type: "text",
          body: "`\"use strict\"` at the top of a file or function enables **strict mode**. It turns several silent mistakes into errors:\n\n- Assigning to an undeclared name throws a `ReferenceError` instead of creating a global.\n- Writing to a read-only property throws.\n- Using `delete` on a plain name is a syntax error.\n- In a function called plainly, `this` is `undefined` instead of the global object.\n\nModern modules and class bodies are strict by default, so `\"use strict\"` is implied in module code. That is why an accidental global is usually caught at once.\n\nStrict mode does not change how valid code calculates. It removes escape hatches that hide bugs. If you are editing an old script, add it deliberately and test, because a hidden global may have been part of the design.",
        },
        {
          id: "strict-mode-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "\"use strict\";\n\nfunction broken() {\n  try {\n    accidental = 1;\n  } catch (err) {\n    console.log(err.name);\n  }\n}\nbroken();\n\nfunction plain() {\n  return this;\n}\nconsole.log(plain() === undefined);",
          output: ["ReferenceError", "true"],
        },
        {
          id: "q-strict",
          type: "question",
          ideaId: "strict-mode",
          kind: "predict",
          prompt: "What does this print?",
          code: "function f() {\n  \"use strict\";\n  try {\n    x = 10;\n  } catch (err) {\n    return err.name;\n  }\n}\nconsole.log(f());",
          options: [
            { id: "ten", text: "10" },
            { id: "undef", text: "undefined" },
            { id: "ref", text: "ReferenceError" },
            { id: "type", text: "TypeError" },
          ],
          answerId: "ref",
          why: "Under strict mode, assigning to an undeclared name throws a ReferenceError instead of creating a global.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "if/else for ranges and combined conditions",
      "switch with break for a fixed set of values",
      "for...of to read array values",
      "strict mode in every new script and module",
    ],
    avoid: [
      "switch cases without break",
      "for...in to read array values",
      "loops whose counter never changes",
    ],
  },

  explain: {
    prompt: "Why does a switch need break, and what does strict mode change about an accidental global?",
    modelAnswer:
      "A switch matches one case with strict equality and then falls through into the following cases until it hits a break or the end. Without break, more than one case runs. Strict mode makes a missing declaration an error: assigning to an undeclared name throws a ReferenceError instead of quietly creating a global, so the typo is caught immediately.",
  },

  reviewQuestions: [
    {
      id: "r-switch",
      ideaId: "branches",
      kind: "choice",
      prompt: "What is the usual fix for an unintended switch fall-through?",
      options: [
        { id: "break", text: "End the case with break or return" },
        { id: "default", text: "Move default to the top" },
        { id: "strict", text: "Add \"use strict\" above the switch" },
      ],
      answerId: "break",
      why: "break stops the fall-through. return also works when the case is inside a function.",
      difficulty: 1,
    },
    {
      id: "r-do-while",
      ideaId: "while-do",
      kind: "choice",
      prompt: "Which loop always runs its body at least once?",
      options: [
        { id: "while", text: "while" },
        { id: "for", text: "for" },
        { id: "do", text: "do...while" },
      ],
      answerId: "do",
      why: "do...while checks the condition after the body, so the first turn always runs.",
      difficulty: 1,
    },
    {
      id: "r-for-of",
      ideaId: "iteration",
      kind: "choice",
      prompt: "Which loop reads the values of an array directly?",
      options: [
        { id: "forin", text: "for...in" },
        { id: "forof", text: "for...of" },
        { id: "do", text: "do...while" },
      ],
      answerId: "forof",
      why: "for...of walks values. for...in walks keys, which for an array are its indices.",
      difficulty: 1,
    },
  ],

  summary: [
    "if/else runs one branch; switch falls through without break",
    "for has init, condition and update; keep the update real",
    "while checks first; do...while runs at least once",
    "for...of reads values, for...in reads keys",
    "break leaves the loop, continue skips one turn",
    "strict mode turns accidental globals into ReferenceErrors",
  ],

  sources: [
    { label: "MDN: if...else", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/if...else" },
    { label: "MDN: switch", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/switch" },
    { label: "MDN: Loops and iteration", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Loops_and_iteration" },
    { label: "MDN: Strict mode", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode" },
  ],
};
