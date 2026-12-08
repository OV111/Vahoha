LAYER: javascript-1

```json
[
  {
    "stem": "What is the scope of a let variable declared at the top level of a block?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "The whole function that contains the block",
      "The entire module or script, including nested functions",
      "The block it is declared in",
      "Only the statement that immediately follows the declaration line"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What does hoisting do to a var declaration?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "Declares the name early and sets it to undefined",
      "Runs it before the file loads",
      "Declares the name early but keeps the assigned value from the same line",
      "Declares the name only when the interpreter first reaches the line during execution, leaving earlier reads as a reference error"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why can a const declaration still be used to mutate the object it points to?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "const makes the value immutable",
      "const copies the object on assignment",
      "const locks the binding and also prevents every property of the referenced object from changing",
      "const locks the binding, not the object it references"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What happens when you read a let variable before its declaration in the same block?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "It prints null",
      "It throws a ReferenceError because the variable is in the temporal dead zone until the declaration runs",
      "It reads undefined",
      "It skips the line silently"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which declaration is block-scoped and can be reassigned?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "var, the function-scoped one",
      "let",
      "const, the block-scoped one that cannot be reassigned",
      "A property assigned directly on the global object, which is also block-scoped in modules"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is the temporal dead zone?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "The time before a file loads",
      "The period after a variable leaves scope but stays in memory",
      "The window between a function being called and its body starting, during which parameters are unavailable",
      "The span before a let or const binding is initialized"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Why can a function declaration be called before its line, but a function expression assigned to const cannot?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "The declaration is hoisted with its body, while the const binding is not initialized yet",
      "const functions run asynchronously",
      "Only function declarations are valid syntax",
      "The declaration is hoisted with its body, while the const binding is initialized to a fresh empty function object that throws when called"
    ],
    "answerIdx": 0
  },
  {
    "stem": "In a browser classic script, what does a top-level var declaration become?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "A block-scoped binding",
      "A privately scoped binding",
      "A property of the global object, which is window in a browser",
      "A property of the document object"
    ],
    "answerIdx": 2
  },
  {
    "stem": "How far does a var declared inside a block reach?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "Only inside the block",
      "Only inside the loop body",
      "Only after the declaration line",
      "Function-wide"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What error does reassigning a const binding cause?",
    "topic": "var, let, const, and hoisting",
    "choices": [
      "No error",
      "A TypeError at runtime",
      "A SyntaxError before the script runs",
      "A ReferenceError thrown only in strict mode, not in sloppy mode"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which type holds integers beyond Number.MAX_SAFE_INTEGER?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "Number",
      "A string value",
      "The BigInt type",
      "The Decimal floating-point type"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What is the value of typeof 10n?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "bigint, because the n suffix makes a BigInt primitive",
      "number",
      "a number",
      "bigint object"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Which operation creates a Symbol value?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "Symbol()",
      "new Symbol()",
      "Object.symbol()",
      "Symbol.create(), the factory shared by all symbol-producing APIs"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What is the type of null according to typeof?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "null",
      "undefined",
      "object",
      "a special null object type"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Why is NaN considered a number type?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "It is a string",
      "It is produced by numeric operations",
      "It is produced by numeric operations and compares equal to every other NaN value",
      "It is a boolean"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is the difference between null and undefined?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "null is a number",
      "undefined is a string",
      "They are the same value",
      "null is an intentional empty value, while undefined means a value was never assigned"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does typeof [] return?",
    "topic": "typeof and type coercion",
    "choices": [
      "an array",
      "object",
      "an array object",
      "a special array type"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does a function return when it has no return statement?",
    "topic": "typeof and type coercion",
    "choices": [
      "undefined",
      "null",
      "an empty string",
      "the last expression evaluated inside the function body"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does String(123) return?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "the number 123",
      "a String object",
      "a String wrapper object whose valueOf is the primitive \"123\"",
      "the primitive string \"123\""
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does Number(\"12px\") return?",
    "topic": "typeof and type coercion",
    "choices": [
      "12",
      "null",
      "NaN, because the whole string must be valid numeric text",
      "12, ignoring the letters"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What does Boolean(\"\") return?",
    "topic": "typeof and type coercion",
    "choices": [
      "a truthy value",
      "an empty string value",
      "false",
      "true, because the string object exists"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which value fails the reflexive equality test?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "NaN",
      "0",
      "undefined",
      "the empty string"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does the - operator do with a numeric string?",
    "topic": "typeof and type coercion",
    "choices": [
      "It joins the text",
      "It throws an error",
      "It converts the string to a number, subtracts, and returns a BigInt when the input is large",
      "It converts the string to a number and subtracts"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What is the result of null + 1?",
    "topic": "typeof and type coercion",
    "choices": [
      "null",
      "1, because null converts to 0 in a numeric operation",
      "1",
      "NaN"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which value is truthy in a condition?",
    "topic": "typeof and type coercion",
    "choices": [
      "the number 0",
      "[]",
      "the empty string",
      "the value NaN from a failed parse"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does typeof function () {} return?",
    "topic": "typeof and type coercion",
    "choices": [
      "object",
      "a callable",
      "a function object with its own prototype chain",
      "function"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does 0 === false return?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "false, because the types differ",
      "0",
      "true",
      "true, because false converts to 0 under strict equality"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does null == undefined return?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "0",
      "null",
      "true, because loose equality treats null and undefined as equal",
      "false"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which operator compares type and value without converting?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "the == operator",
      "the Object.is call",
      "the typeof check followed by ==",
      "==="
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does the + operator do when one operand is a string?",
    "topic": "typeof and type coercion",
    "choices": [
      "It adds",
      "It concatenates",
      "It throws a TypeError",
      "It converts the string to a number and then adds the values"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does Object.is(NaN, NaN) return, unlike ===?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "0",
      "false",
      "true, because NaN is treated as equal",
      "false, because Object.is follows the same rule as === for NaN values"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Why is [NaN].includes(NaN) true while [NaN].indexOf(NaN) is -1?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "includes uses SameValueZero, which treats NaN as equal, while indexOf uses strict equality, which does not",
      "indexOf is slower",
      "includes sorts the array first",
      "indexOf uses === while includes uses Object.is on typed values only"
    ],
    "answerIdx": 0
  },
  {
    "stem": "How does === compare two distinct objects with identical properties?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "By reference",
      "by property values",
      "by JSON serialization",
      "by a deep structural comparison"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does the expression 0 == false evaluate to?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "0",
      "false",
      "true",
      "a TypeError, because a number and a boolean cannot be compared"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which of these is a primitive value?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "a list",
      "the number 7",
      "an object",
      "the function that returns 7"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does strict mode change about assigning to an undeclared variable?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "It creates a global",
      "It creates a module",
      "It silently ignores the assignment",
      "It throws a ReferenceError instead of creating a global variable"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Which statement runs when no case in a switch matches?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "the else block",
      "default",
      "the finally block",
      "the fallthrough case"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does Object.is(0, -0) return?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "false",
      "0",
      "true, because both are zero",
      "true, because both are zero and the sign bit is ignored by SameValue"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Which primitive throws when you call it with new?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "strings",
      "a number",
      "the boolean type shared by all comparison operators",
      "the symbol type"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Which statement about for...of versus for...in is correct?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "for...of reads keys",
      "for...in reads values",
      "for...of reads the values produced by an iterator, while for...in reads enumerable property names",
      "for...of reads property names from the prototype chain"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which loop checks its condition before the first iteration?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "do...while",
      "a loop with break at the end",
      "while",
      "any loop whose body ends with a continue statement"
    ],
    "answerIdx": 2
  },
  {
    "stem": "When is value == null a useful check?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "to match null or undefined",
      "never",
      "to match only null and no other value",
      "to match null, undefined, and the empty string in a single comparison"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Which check treats two NaN values as equal?",
    "topic": "Equality: ==, ===, and Object.is",
    "choices": [
      "==",
      "===",
      "Number.isNaN, because it returns true for every NaN value",
      "Object.is, which treats NaN as equal to itself"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does the Node.js process object expose?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "the DOM",
      "environment variables, command-line arguments and the exit code",
      "the window",
      "the current page URL"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is the purpose of the finally block?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "It runs on success only",
      "It always runs",
      "It runs when an error is thrown, but not on success",
      "It runs only when the try block completes without throwing and the catch block is skipped"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does break do inside a loop?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "It restarts the loop",
      "It skips the current iteration and continues",
      "It exits the loop and also returns from the enclosing function with the last value",
      "It exits the loop immediately"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does continue do inside a loop?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "It skips to the next iteration of the loop",
      "It exits the loop",
      "It restarts from zero",
      "It skips the rest of the current iteration and reruns the loop from the first iteration"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does a Node.js watch mode do for a server?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "It minifies files",
      "It reloads the browser",
      "It restarts the process when a watched file changes",
      "It restarts on every request"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which name refers to the global object in both a browser and Node.js?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "the window object",
      "the document object",
      "the process global",
      "globalThis"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What happens to a function's this inside strict mode when it is called as a plain function?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "global",
      "it is undefined",
      "it becomes window",
      "it becomes the global object of the surrounding module"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does the switch statement do after a matching case without break?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "It stops",
      "It throws",
      "It falls through to the next case",
      "It falls through to the next case and then automatically exits after the following one"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What does typeof null return?",
    "topic": "Primitive types: string, number, bigint, boolean, symbol, null, undefined",
    "choices": [
      "\"object\", the historical result that surprises most developers",
      "null",
      "\"null\"",
      "\"undefined\""
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does nvm do?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "Switches Node versions",
      "Installs packages from npm",
      "Formats JavaScript files",
      "Runs a development server and restarts it when files change"
    ],
    "answerIdx": 0
  },
  {
    "stem": "How many times does a do...while loop run when its condition is false at the start?",
    "topic": "Control flow, loops, and strict mode",
    "choices": [
      "zero",
      "exactly two times",
      "at least once",
      "once for each value in the condition expression"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which Node.js module provides file reading and writing?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "the URL module",
      "the filesystem module, fs",
      "the path module",
      "the readline module with its createInterface helper"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which API is available only in a browser?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "fs",
      "process",
      "the os module",
      "document, the DOM entry point that browsers provide"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Which Node.js global provides environment variables and the exit code?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "the window object",
      "process",
      "the document object",
      "the localStorage object"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Why does document.querySelector fail in Node.js?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "Node has no DOM by default",
      "Node blocks the DOM",
      "Query selectors are disabled in modules",
      "Node provides the DOM only after the http server starts listening for requests"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What is the main purpose of a package.json script?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "To store dependencies",
      "To declare the project version",
      "To name a command and automatically install the dependencies it needs before every run",
      "To name a command the project can run with npm run"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What is the difference between ESLint and Prettier?",
    "topic": "Running JS in the browser and Node.js",
    "choices": [
      "They are the same tool",
      "ESLint formats; Prettier finds bugs",
      "ESLint analyses code and reports likely bugs, while Prettier only reformats it",
      "ESLint runs the tests before each commit"
    ],
    "answerIdx": 2
  }
]
```

LAYER: javascript-2

```json
[
  {
    "stem": "What does the engine do with a function declaration before running the file?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "It hoists the name and the function body",
      "It skips the function until it is called",
      "It turns the function into a const binding that cannot change",
      "It moves the function to the end of the enclosing file"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Which call throws during the temporal dead zone?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "greet() after a function declaration",
      "greet() before const greet = () => 1 runs",
      "greet() after the const assignment has run",
      "greet() inside a nested helper function that is called later"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is the value of a function expression binding before its assignment line?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "It is null",
      "It is an empty function",
      "The binding is in its temporal dead zone",
      "It is hoisted with the function body already attached"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which form can be passed to map without extra syntax?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "A call",
      "A string name",
      "A function declaration must be wrapped first",
      "A function reference"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What is the main difference between a declaration and an expression?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "When the function value becomes available",
      "The number of parameters they accept",
      "The way the body is compiled by the engine",
      "The ability to use the return keyword inside the body"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why does a const arrow fail when called above its line?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "Arrows are never hoisted at all",
      "Its binding is in the temporal dead zone",
      "The engine compiles arrows after normal functions",
      "The const keyword makes the function read-only but still callable"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which statement about hoisting is correct?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "Function expressions are hoisted with their bodies as well",
      "Both forms are hoisted the same way",
      "Function declarations are hoisted with their bodies",
      "Neither form is hoisted"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What happens to a function declaration inside a block in strict mode?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "It becomes a global function",
      "It is hoisted to the top of the file",
      "It is converted into a function expression automatically",
      "It is scoped to the block"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Which code creates a function value at the assignment line?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "const f = function () {}",
      "function f() {}",
      "f() before its declaration",
      "function f() {} inside a block"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why can a declaration be called from another function defined above it?",
    "topic": "Function declarations vs expressions",
    "choices": [
      "The call is delayed until the file ends",
      "The declaration is already set up during hoisting",
      "The engine reorders the functions by size",
      "The other function captures the declaration as a closure"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which this does an arrow function use?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "The object before the dot at the call, even when it is detached",
      "A new object created for every call",
      "The this of the scope where it was written",
      "undefined"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Why does bind fail to change an arrow's this?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "bind only accepts normal objects",
      "An arrow is frozen after it is created",
      "bind runs the arrow before it can set this",
      "An arrow has no own this to replace"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does an arrow capture from its enclosing scope?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "this, arguments and the lexical scope",
      "Only parameter values",
      "A copy of every local variable",
      "A fresh execution context and a fresh this for every single call"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Which callback keeps the surrounding object without bind?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "A detached method reference",
      "An arrow that calls the method",
      "A normal function passed directly",
      "A function declaration with its own this"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What happens to this when a normal method is detached and called?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "It stays bound to the original object",
      "It becomes the function itself",
      "It is undefined in strict mode",
      "It becomes a new empty object"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which call gives this a value of the user object?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "const g = user.greet; g()",
      "greet()",
      "greet.call(null)",
      "user.greet()"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does an arrow use instead of its own arguments object?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "The arguments of the enclosing function",
      "An empty arguments array",
      "The global arguments object",
      "A fresh arguments object created for each individual call"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why is an arrow unusable with new?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "It is always async",
      "It has no own this or prototype",
      "Its body must stay a single expression",
      "Its body is always forced to stay a single expression"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is lexical this?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "this taken from the caller at runtime and then frozen for the rest of the program",
      "this replaced by the window object",
      "this taken from where the function was written",
      "this frozen when the file is parsed"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which function form should you use when this must change per call?",
    "topic": "Arrow functions and this binding",
    "choices": [
      "A bound arrow that ignores the receiver and keeps its first this",
      "An arrow function",
      "An async arrow",
      "A normal function that reads this at call time"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does a closure capture?",
    "topic": "Closures and the scope chain",
    "choices": [
      "A reference to the variable, not its value at creation",
      "A copy of the variable's value at creation",
      "Only the function's parameter values",
      "A snapshot of the entire global object taken when the closure is created"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why do all buttons in a var loop log the same number?",
    "topic": "Closures and the scope chain",
    "choices": [
      "Each button gets its own closure",
      "They share one var binding across iterations",
      "The loop stops before the last iteration",
      "The callback runs before the loop starts and keeps the first value"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What fixes the var loop closure bug?",
    "topic": "Closures and the scope chain",
    "choices": [
      "Use var",
      "Move the callback outside the loop",
      "Declare the loop variable with let",
      "Use a function declaration for the callback"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which scope does the scope chain search after the local one?",
    "topic": "Closures and the scope chain",
    "choices": [
      "Only the global object",
      "The call stack of the caller",
      "The prototype chain of the object that happens to be on the left of the dot",
      "The enclosing lexical scopes, then the global"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Why does a long-lived closure keep memory alive?",
    "topic": "Closures and the scope chain",
    "choices": [
      "It retains its captured environment",
      "It copies the environment to disk",
      "It freezes every captured object",
      "It moves the environment to the global scope so it is never collected"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What is the lexical environment of a function?",
    "topic": "Closures and the scope chain",
    "choices": [
      "The list of arguments passed at the call",
      "The set of bindings visible where it was defined",
      "The object that owns the method",
      "The stack frame created when it runs, including every value it touches"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which value does a closure see when it reads a captured let?",
    "topic": "Closures and the scope chain",
    "choices": [
      "The value at the moment it was defined",
      "The first value ever assigned",
      "The current value of the binding when it runs",
      "undefined after the outer function returns and its frame is destroyed"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What is the scope chain?",
    "topic": "Closures and the scope chain",
    "choices": [
      "The order functions are called",
      "The list of methods on an object",
      "The queue of pending promise callbacks waiting for the stack to clear",
      "The path of scopes searched for a name"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Why can an inner function read a variable from an outer function after it returns?",
    "topic": "Closures and the scope chain",
    "choices": [
      "The closure keeps the outer environment alive",
      "The outer variable becomes global",
      "The engine re-runs the outer function",
      "The inner function copies the value at return and ignores later changes"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Which change makes a captured value stop updating?",
    "topic": "Closures and the scope chain",
    "choices": [
      "Using let in the outer scope",
      "Reading the value once into a new local",
      "Returning the inner function",
      "Calling the inner function twice before the outer scope has finished running"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What makes an IIFE run immediately?",
    "topic": "IIFE pattern",
    "choices": [
      "The function keyword runs it",
      "The const binding runs it",
      "The trailing parentheses call the expression",
      "The return statement runs it before the surrounding line is finished"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Why wrap an IIFE in parentheses?",
    "topic": "IIFE pattern",
    "choices": [
      "To make it a declaration",
      "To hoist it to the top",
      "To make it async and wait for its internal promises before continuing",
      "To turn the function into an expression"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does an IIFE protect?",
    "topic": "IIFE pattern",
    "choices": [
      "Its local variables from the outer scope",
      "Its parameters from being changed",
      "Its return value from being read",
      "Its body from being compiled until the first time it is called"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Which value escapes an IIFE?",
    "topic": "IIFE pattern",
    "choices": [
      "Every local variable it declares",
      "Only the value it returns",
      "Its arguments object",
      "Its function name"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is the module pattern?",
    "topic": "IIFE pattern",
    "choices": [
      "A class with private fields",
      "A global object with many methods",
      "An IIFE that returns a small public API",
      "A loop that creates many closures and exposes every one of them globally"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Why is an IIFE useful in a classic script?",
    "topic": "IIFE pattern",
    "choices": [
      "It runs after the page loads",
      "It makes every variable constant",
      "It shares state between scripts by writing the variables to the global object",
      "It avoids adding names to the global scope"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Which form is an arrow IIFE?",
    "topic": "IIFE pattern",
    "choices": [
      "(() => {})()",
      "(function () {})",
      "() => {}",
      "function () {}()"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What happens if you remove the final () from an IIFE?",
    "topic": "IIFE pattern",
    "choices": [
      "It runs once at parse time",
      "It becomes a function expression that is never called",
      "It becomes a declaration",
      "It throws a SyntaxError because the parentheses are required around an arrow"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Why can an IIFE return a counter function?",
    "topic": "IIFE pattern",
    "choices": [
      "The count is stored on the global object",
      "The IIFE copies the count on each call",
      "The returned function closes over the private count",
      "The counter re-creates the IIFE each time it is called and reads the new count"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which problem does the module pattern solve?",
    "topic": "IIFE pattern",
    "choices": [
      "Making every function global",
      "Removing the need for closures",
      "Replacing promises with callbacks so the module does not need a microtask queue",
      "Keeping state private while sharing selected functions"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does call do?",
    "topic": "call, apply, and bind",
    "choices": [
      "Runs a function now with a chosen this",
      "Copies",
      "Returns a new function with this fixed",
      "Changes a function's prototype"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does apply take as its second argument?",
    "topic": "call, apply, and bind",
    "choices": [
      "A single argument value",
      "An array of arguments",
      "An object of named arguments",
      "A callback function"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does bind return?",
    "topic": "call, apply, and bind",
    "choices": [
      "The result of the call",
      "The original function changed in place",
      "A new function with this fixed",
      "A promise for the result"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which method runs immediately with this set to null?",
    "topic": "call, apply, and bind",
    "choices": [
      "fn()",
      "fn.bind(null)",
      "fn.apply.bind(null)",
      "fn.call(null)"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What is the difference between call and apply?",
    "topic": "call, apply, and bind",
    "choices": [
      "call takes arguments separately, apply takes an array",
      "call returns a function, apply runs it",
      "call works only on arrows, apply only on normal functions",
      "call sets this, apply sets the prototype"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does fn.bind(obj, 1) do?",
    "topic": "call, apply, and bind",
    "choices": [
      "Calls fn with obj and 1 right away",
      "Returns a function with this set to obj and 1 fixed",
      "Sets obj's this to 1",
      "Returns 1 after calling fn with the current this and the bound argument"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Why bind a method before passing it as a callback?",
    "topic": "call, apply, and bind",
    "choices": [
      "The callback then runs synchronously",
      "The method becomes a pure function",
      "The binding keeps this on the original object",
      "The callback can be called only once because bind locks the function after the first run"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What is partial application?",
    "topic": "call, apply, and bind",
    "choices": [
      "Calling a function with no arguments",
      "Copying a function into a new object",
      "Running two functions at the same time on the same this and merging their results",
      "Fixing some arguments and leaving the rest for later"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Which call sets this to the object with name Ada?",
    "topic": "call, apply, and bind",
    "choices": [
      "greet.call({name: 'Ada'})",
      "greet.bind({name: 'Ada'})",
      "greet.apply(null)",
      "greet({name: 'Ada'})"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why does bind leave an arrow's this unchanged?",
    "topic": "call, apply, and bind",
    "choices": [
      "bind cannot accept arrows",
      "An arrow ignores a bound this",
      "An arrow throws on bind",
      "bind replaces the arrow's body with a normal function that has its own this"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is an execution context?",
    "topic": "Execution context and call stack",
    "choices": [
      "The order functions are defined",
      "The list of files loaded by the page",
      "The environment a function runs in",
      "The heap where objects live"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What does the call stack track?",
    "topic": "Execution context and call stack",
    "choices": [
      "The objects currently alive",
      "The promises waiting to settle",
      "The styles applied to the page",
      "The functions currently running"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What happens when a function is called?",
    "topic": "Execution context and call stack",
    "choices": [
      "A new frame is pushed onto the stack",
      "A new thread is started",
      "The previous frame is deleted",
      "The heap is cleared and every object is re-created for the new call"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What causes a stack overflow?",
    "topic": "Execution context and call stack",
    "choices": [
      "A promise that never resolves",
      "Too many frames pushed without returning",
      "A loop with a break statement",
      "A very large object on the heap that the garbage collector cannot free"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is the global execution context?",
    "topic": "Execution context and call stack",
    "choices": [
      "The last function on the stack",
      "A context re-created for every call",
      "The context created before any function runs",
      "The context of the module's imports, rebuilt each time a new import is added"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What does console.trace print?",
    "topic": "Execution context and call stack",
    "choices": [
      "Only the last error",
      "The value of this",
      "The list of all variables",
      "The current call stack"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does the DevTools Scope panel show?",
    "topic": "Execution context and call stack",
    "choices": [
      "Every binding visible at the breakpoint",
      "Only the global variables",
      "The network requests",
      "The rendered DOM tree with every style rule that applies to each node"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why is the call stack called LIFO?",
    "topic": "Execution context and call stack",
    "choices": [
      "The first frame pushed runs first",
      "The last frame pushed is the first to return",
      "The stack is sorted by function size",
      "The stack uses a random order so the engine can schedule frames freely"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does a stack frame hold?",
    "topic": "Execution context and call stack",
    "choices": [
      "The entire heap",
      "The page's network log",
      "A function's arguments and local bindings",
      "The list of all closures created anywhere in the program so far"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Why does a deep recursion throw before the loop finishes?",
    "topic": "Execution context and call stack",
    "choices": [
      "The heap runs out of objects",
      "The event loop stops",
      "The garbage collector runs and removes the frames that are still needed",
      "The stack runs out of frames"
    ],
    "answerIdx": 3
  }
]
```

LAYER: javascript-3

```json
[
  {
    "stem": "What do the enumerable, writable and configurable flags control?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "Whether a property is readable, inherited and serialisable",
      "Listing, reassigning and deleting a property",
      "Whether a property is enumerable, inherited and frozen",
      "Whether a property is writable, configurable and iterable"
    ],
    "answerIdx": 1
  },
  {
    "stem": "A property created by an object literal has which flags by default?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "All three flags are set to false until the property is written",
      "Only enumerable and writable are true; configurable starts false",
      "Only configurable is true; the other two are set when the key is first read",
      "All three flags set to true"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does Object.defineProperty default an omitted flag to?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "It defaults an omitted flag to false",
      "It defaults an omitted flag to true",
      "It copies the flag from the nearest prototype property with the same name",
      "It throws a TypeError when any flag is omitted"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Which call returns a property's complete descriptor?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "Object.getPrototypeOf(obj, 'key')",
      "Object.keys(obj, 'key')",
      "Object.getOwnPropertyDescriptor(obj, 'key')",
      "Object.hasOwn(obj, 'key')"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What is a data property?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "A property with a getter and a setter",
      "A property with a value and a writable flag",
      "A property stored only on the prototype",
      "A property that runs a function whenever it is read or written"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does an accessor property store in its descriptor?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "A value and a writable flag",
      "Only a value, plus an enumerable flag",
      "A getter, a value and a writable flag",
      "get and set functions, not a value"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does Object.seal prevent?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "Adding or deleting properties, but not changing values",
      "Changing values, but not adding properties",
      "Reading properties without a getter",
      "Changing values and adding properties, while deletion remains allowed"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does Object.freeze change on a data property?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "Makes it non-enumerable and non-configurable",
      "Makes it writable but non-enumerable",
      "Makes it non-writable and non-configurable",
      "Makes it configurable but non-writable"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Is Object.freeze deep or shallow?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "Deep: every nested object is frozen too",
      "Shallow: nested objects keep their own flags",
      "Deep only for arrays, shallow for objects",
      "Deep: it walks the whole object graph and freezes every nested value"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Why does a non-enumerable property disappear from JSON.stringify?",
    "topic": "Object literals and property descriptors",
    "choices": [
      "JSON deletes private and non-enumerable keys first",
      "JSON only serialises properties on the prototype",
      "JSON requires every property to be writable",
      "JSON only serialises enumerable own properties"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What is stored in an object's [[Prototype]] slot?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "A link to another object, or null",
      "A copy of the object's own keys",
      "The class name that created the object",
      "A list of the object's methods"
    ],
    "answerIdx": 0
  },
  {
    "stem": "When a property is missing, where does a read look next?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "In the global object",
      "In the call stack",
      "Along the prototype chain",
      "Along the object's own property descriptors, then it stops"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What does name in obj check that Object.hasOwn does not?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "Only non-enumerable own properties",
      "Properties inherited through the chain",
      "Only properties with a getter",
      "Only own properties that are non-enumerable and writable"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does an own property with the same name as a prototype property do?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "It deletes the prototype's property",
      "It throws a duplicate-key error",
      "It deletes the prototype's property and replaces it for every object",
      "It shadows the prototype's property for that object"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What is Fn.prototype used for?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "It becomes the prototype of objects made with new Fn()",
      "It is the prototype of Fn itself",
      "It stores Fn's own local variables",
      "It stores every instance created by Fn so the class can reuse them"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why is obj.__proto__ considered legacy?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "It was removed from every modern JavaScript engine",
      "It only works on class instances",
      "It is an accessor on Object.prototype, not a real property",
      "It was removed from every modern engine and replaced by Object.create"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Which call reads an object's prototype without the legacy accessor?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "obj.prototype",
      "Object.getPrototypeOf(obj)",
      "Object.keys(obj)",
      "Object.getOwnPropertyNames(obj)"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What is the prototype of Object.prototype?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "Object",
      "undefined",
      "Object, because every object inherits from Object",
      "null, which ends the chain"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Why does an object made with Object.create(null) lack hasOwnProperty?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "Its chain ends at null, so it inherits no Object.prototype methods",
      "The method is deleted from every null-prototype object",
      "hasOwnProperty only works on class instances",
      "The method is removed by Object.create and must be added with defineProperty"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does for...in visit that Object.keys does not?",
    "topic": "Prototype chain and __proto__",
    "choices": [
      "Non-enumerable own properties",
      "Symbol keys on the object",
      "Enumerable properties inherited through the chain",
      "Non-enumerable own properties and symbol keys from the prototype"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What does Object.create(proto) do?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "Calls proto as a constructor",
      "Creates an object whose prototype is proto",
      "Copies every own property from proto onto a new object and freezes it",
      "Freezes proto and returns a clone"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does new Fn() set the instance's prototype to?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "Fn itself",
      "Object.prototype only",
      "Fn itself, because the constructor becomes the prototype",
      "The object stored in Fn.prototype"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does this refer to inside a constructor called with new?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "The fresh instance linked to Fn.prototype",
      "The constructor function itself",
      "The global object, even when the constructor body is in strict mode",
      "A copy of the constructor's arguments"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What happens when a constructor returns an object literal?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "The return value is ignored",
      "Its properties are merged into the instance",
      "That object replaces the new instance",
      "It throws a TypeError"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What happens when a constructor returns a primitive?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "The primitive replaces the instance",
      "The primitive is ignored and this is returned",
      "The primitive replaces the instance because constructors return any value",
      "The instance is sealed before returning"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which function cannot be called with new?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "A class",
      "A function declaration",
      "A function expression",
      "An arrow function"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Why do two instances share a method stored on Fn.prototype?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "Both find the same function through the prototype chain",
      "Each instance receives a copy of the function",
      "The engine deduplicates identical functions",
      "Each instance receives a private copy that is kept in sync by the engine"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does instanceof check?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "Whether the object's constructor name matches Fn",
      "Whether the object has Fn's methods as own keys",
      "Whether Fn.prototype appears in the object's chain",
      "Whether Fn is a class instead of a function"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Why is a factory often easier to use than a constructor function?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "It runs faster because it skips the prototype chain",
      "It returns an object without requiring new",
      "It automatically freezes the returned object",
      "It supports inheritance but constructors do not"
    ],
    "answerIdx": 1
  },
  {
    "stem": "How does a factory keep state private?",
    "topic": "Object.create and constructor functions",
    "choices": [
      "It stores state on the prototype",
      "It uses Object.freeze on every field",
      "It reuses one shared object for all instances",
      "Its methods close over local variables"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What is typeof a class?",
    "topic": "ES6 class syntax",
    "choices": [
      "function",
      "class",
      "object",
      "undefined"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Where do class methods live?",
    "topic": "ES6 class syntax",
    "choices": [
      "On each instance as own properties",
      "On the constructor as static members",
      "On Class.prototype, shared by instances",
      "In a closure created per instance"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What does extends link?",
    "topic": "ES6 class syntax",
    "choices": [
      "It copies the parent's methods onto the child",
      "Child.prototype to Parent.prototype, and Child to Parent",
      "It copies every parent method onto the child and keeps no prototype link",
      "It creates one parent instance per child"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does super.speak() do in a subclass method?",
    "topic": "ES6 class syntax",
    "choices": [
      "Creates a new parent instance",
      "Creates a new parent instance and copies its fields onto this",
      "Calls the parent constructor",
      "Calls the parent method with the current this"
    ],
    "answerIdx": 3
  },
  {
    "stem": "When must super() run in a derived constructor?",
    "topic": "ES6 class syntax",
    "choices": [
      "Before this is used",
      "After this is used",
      "Only when the child declares fields",
      "Only when the parent has a constructor"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Where is an instance field stored?",
    "topic": "ES6 class syntax",
    "choices": [
      "On the class prototype",
      "On the constructor function",
      "As an own property on each instance",
      "On the prototype, where every instance reads the same slot"
    ],
    "answerIdx": 2
  },
  {
    "stem": "In a base class, when are instance fields initialised?",
    "topic": "ES6 class syntax",
    "choices": [
      "After the constructor returns",
      "Before the constructor body runs",
      "Only when first read",
      "On the prototype when the class is defined"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Why does passing user.greet as a callback lose this?",
    "topic": "ES6 class syntax",
    "choices": [
      "Class methods are deleted when detached",
      "The callback runs in strict mode only",
      "Class methods are automatically copied to the callback's own this value",
      "The call has no receiver, and class methods are not bound"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What happens when a class declaration is called before its line?",
    "topic": "ES6 class syntax",
    "choices": [
      "A ReferenceError from the temporal dead zone",
      "It works like a function declaration",
      "It works like a function declaration and is available before evaluation",
      "It returns undefined"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why is an arrow field useful for a callback method?",
    "topic": "ES6 class syntax",
    "choices": [
      "It is stored on the prototype for sharing",
      "It makes the method enumerable in JSON",
      "It captures the instance as this at construction",
      "It removes the need for a constructor"
    ],
    "answerIdx": 2
  },
  {
    "stem": "How is a private field declared?",
    "topic": "Private fields (#)",
    "choices": [
      "private name",
      "#name in the class body",
      "_name",
      "__name__"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What happens when outside code reads obj.#field?",
    "topic": "Private fields (#)",
    "choices": [
      "undefined, because the field is hidden from the public object",
      "null",
      "The stored value",
      "A SyntaxError, because the name is not in scope"
    ],
    "answerIdx": 3
  },
  {
    "stem": "Which check safely asks whether an object has a class's private field?",
    "topic": "Private fields (#)",
    "choices": [
      "#field in obj, inside the class body",
      "obj.hasOwnProperty('#field')",
      "obj['#field'] !== undefined",
      "JSON.stringify(obj).includes('#field')"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Can a subclass method read a parent's #field?",
    "topic": "Private fields (#)",
    "choices": [
      "Yes, inheritance shares every private field with its subclasses",
      "Yes, if the field is static",
      "No, private names are scoped to the declaring class",
      "Yes, with super.#field"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Where do private fields appear in Object.keys?",
    "topic": "Private fields (#)",
    "choices": [
      "As non-enumerable own keys that only JSON skips",
      "Nowhere; they are not normal properties",
      "As keys prefixed with #",
      "On the prototype, not the instance"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Where do static members live?",
    "topic": "Private fields (#)",
    "choices": [
      "On Class.prototype",
      "On each instance",
      "In the module scope",
      "On the class itself"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does a private static field hide?",
    "topic": "Private fields (#)",
    "choices": [
      "Class-level state from code outside the class",
      "Instance fields from the constructor and from every subclass",
      "The class from the module export",
      "Prototype methods from subclasses"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why does a private method stay off the public API?",
    "topic": "Private fields (#)",
    "choices": [
      "It is deleted after the first call",
      "It is stored in a module-level WeakMap",
      "Its # name is only callable inside the class body",
      "It becomes read-only on the prototype"
    ],
    "answerIdx": 2
  },
  {
    "stem": "Inside the class body, what does #balance in obj return for a plain object?",
    "topic": "Private fields (#)",
    "choices": [
      "true",
      "false",
      "undefined",
      "A TypeError"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does privacy protect in a JavaScript class?",
    "topic": "Private fields (#)",
    "choices": [
      "Values from every other object, including code in the same module",
      "Data from the garbage collector",
      "Keys from the JavaScript engine",
      "Invariants around internal state, not secrets"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What relationship does composition model?",
    "topic": "Mixins and composition",
    "choices": [
      "has-a",
      "is-a",
      "copy-of",
      "instanceof"
    ],
    "answerIdx": 0
  },
  {
    "stem": "What does Object.assign copy from a source onto a target?",
    "topic": "Mixins and composition",
    "choices": [
      "All own properties, including non-enumerable",
      "Inherited properties too",
      "Own enumerable properties",
      "Only the prototype"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What happens when two object mixins define the same method?",
    "topic": "Mixins and composition",
    "choices": [
      "It throws a duplicate-key error",
      "The last source wins silently",
      "Both methods run in order",
      "The first source wins"
    ],
    "answerIdx": 1
  },
  {
    "stem": "What does Object.assign do with a nested array value?",
    "topic": "Mixins and composition",
    "choices": [
      "Clones the array deeply so every target gets its own copy",
      "Skips the array entirely",
      "Throws a TypeError",
      "Copies the reference, so targets share it"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does a class mixin return?",
    "topic": "Mixins and composition",
    "choices": [
      "A new class that extends the base",
      "An object copy",
      "A function bound to this",
      "A new prototype object"
    ],
    "answerIdx": 0
  },
  {
    "stem": "Why can a class mixin method call super?",
    "topic": "Mixins and composition",
    "choices": [
      "It copies the base methods and keeps a reference for super calls",
      "super is available in every function",
      "The mixin returns a real subclass of the base",
      "It stores the base on the prototype"
    ],
    "answerIdx": 2
  },
  {
    "stem": "What is the main risk of merging two mixins?",
    "topic": "Mixins and composition",
    "choices": [
      "An automatic deep copy",
      "A silent method collision",
      "A syntax error at parse time",
      "Losing instanceof checks"
    ],
    "answerIdx": 1
  },
  {
    "stem": "Which case fits composition better than inheritance?",
    "topic": "Mixins and composition",
    "choices": [
      "A stable is-a relationship where every child must reuse the parent API",
      "A method shared by unrelated classes",
      "A class that only adds logging",
      "A replaceable part that has its own configuration"
    ],
    "answerIdx": 3
  },
  {
    "stem": "What does an object mixin do to state such as an items array?",
    "topic": "Mixins and composition",
    "choices": [
      "Shares the same array across every merged target",
      "Creates a fresh array for each target and freezes it after the merge",
      "Removes the array during the merge",
      "Makes the array non-enumerable"
    ],
    "answerIdx": 0
  },
  {
    "stem": "When is a mixin a better choice than composition?",
    "topic": "Mixins and composition",
    "choices": [
      "When the behavior needs per-instance configuration",
      "When the part must be replaced at runtime",
      "For small behavior shared by unrelated types",
      "When the behavior has its own lifecycle"
    ],
    "answerIdx": 2
  }
]
```
