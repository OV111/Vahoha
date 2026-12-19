// Same shape as js-variables-scope.js (learn_topics).
export default {
  topicId: "js-constructors",
  title: "Object.create, new and factories",
  mystery: "One function builds objects with new; another returns one directly. They behave differently in ways that matter. How?",
  minutes: 40,
  lang: "js",
  requires: ["js-prototypes"],

  shortAnswer:
    "Object.create(proto) makes an object that delegates to proto without running a constructor. new Fn() creates an object, links it to Fn.prototype, runs the function with this pointing at it, and returns that object unless the function returns another object. A factory is a plain function that builds and returns an object, which makes private state and conditional shapes easy. Use new with classes and constructor functions, and reach for a factory when construction needs logic.",

  ideas: [
    { id: "object-create", text: "Object.create(proto) makes an object that delegates to proto without calling a constructor" },
    { id: "constructor-new", text: "new Fn() links the instance to Fn.prototype and runs Fn with this set to it" },
    { id: "prototype-property", text: "Methods on Fn.prototype are shared by every instance" },
    { id: "factory", text: "A factory returns an object directly and can close over private state" },
    { id: "returning-object", text: "A constructor that returns an object replaces the new instance" },
  ],

  misconceptions: [
    {
      id: "create-runs-constructor",
      belief: "Object.create calls the constructor",
      correction: "It does not run any constructor. It only creates an object with the prototype you pass.",
    },
    {
      id: "arrow-construct",
      belief: "any function can be used with new",
      correction: "Arrow functions have no this and no [[Construct]], so new on an arrow throws. Methods also cannot be constructed.",
    },
    {
      id: "return-primitive",
      belief: "returning a value from a constructor replaces this",
      correction: "Only returning an object replaces the instance. A returned primitive is ignored.",
    },
    {
      id: "constructor-name",
      belief: ".constructor tells you the class reliably",
      correction: "constructor is an inherited, writable property. It can be missing or wrong; instanceof and the prototype chain are stronger checks.",
    },
  ],

  sections: [
    {
      id: "create",
      title: "Object.create and delegation",
      simpler:
        "Object.create gives you an object that inherits from another object, with no constructor involved.",
      blocks: [
        {
          id: "create-text",
          type: "text",
          body: "`Object.create(proto)` makes a new object whose **[[Prototype]]** is `proto`:\n\n```js\nconst user = Object.create(accountProto);\n```\n\nThat is the whole operation. No function runs, no fields are set, and `user` starts empty except for the link. A second argument accepts property descriptors, but most code sets fields afterward.\n\nThis is useful when you want delegation without a constructor: a base object holds shared methods, and each new object adds its own data. `Object.create(null)` gives a clean dictionary with no inherited methods.\n\n`Object.create` does **not** call a constructor, so any setup a constructor would do is missing. If creation needs to initialise fields or validate input, use a constructor function, a class, or a factory instead.",
        },
        {
          id: "create-pic",
          type: "picture",
          diagram: "object-creation",
          alt: "Object.create builds delegation directly. new links an instance to Fn.prototype and runs the constructor. A factory calls Object.create or returns a literal.",
        },
        {
          id: "create-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const proto = { greet() { return \"hi\"; } };\nconst user = Object.create(proto);\nuser.name = \"Ada\";\nconsole.log(user.greet());\nconsole.log(Object.getPrototypeOf(user) === proto);",
          output: ["hi", "true"],
        },
        {
          id: "q-create",
          type: "question",
          ideaId: "object-create",
          kind: "choice",
          prompt: "What does Object.create(proto) do?",
          options: [
            { id: "link", text: "Creates an empty object that delegates to proto" },
            { id: "run", text: "Runs proto as a constructor" },
            { id: "copy", text: "Copies proto's own properties onto a new object" },
            { id: "freeze", text: "Creates a frozen copy of proto" },
          ],
          answerId: "link",
          why: "Object.create only sets the new object's prototype. It does not call proto or copy its properties.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "new",
      title: "What new actually does",
      simpler:
        "new creates a fresh object, points it at the function's prototype, runs the function as its setup, and hands the object back.",
      blocks: [
        {
          id: "new-text",
          type: "text",
          body: "`new Fn(args)` performs four steps:\n\n1. create a new empty object;\n2. set its **[[Prototype]]** to `Fn.prototype`;\n3. run `Fn` with `this` bound to the new object;\n4. return `this`, unless the function returns an object.\n\n```js\nfunction User(name) {\n  this.name = name;\n}\nUser.prototype.greet = function () { return \"hi \" + this.name; };\n```\n\nFields set with `this.name` are **own** properties. Methods on `User.prototype` are shared through the chain. Every instance made with `new User()` gets the same prototype object, so `instanceof User` checks whether `User.prototype` appears in the instance's chain.\n\nIf you call `User(\"Ada\")` without `new`, `this` is `undefined` in strict mode (an error) or the global object in sloppy mode (silent damage). A class avoids this because calling it without `new` throws.",
        },
        {
          id: "new-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "function User(name) {\n  this.name = name;\n}\nUser.prototype.greet = function () { return \"hi \" + this.name; };\nconst u = new User(\"Ada\");\nconsole.log(u.name);\nconsole.log(Object.getPrototypeOf(u) === User.prototype);\nconsole.log(u.greet());",
          output: ["Ada", "true", "hi Ada"],
        },
        {
          id: "new-case",
          type: "realCase",
          title: "The constructor called without new",
          situation: "A function sets `this.name` and is supposed to be called with `new`.",
          problem: "One caller forgets `new`. In strict mode it throws; in sloppy mode it writes `name` onto the global object and returns undefined.",
          cause: "A constructor function has no guard. Without `new`, `this` is not a fresh instance.",
          fix: "Use a class, which throws when called without `new`, or check `new.target` and throw early.",
        },
        {
          id: "q-new",
          type: "question",
          ideaId: "constructor-new",
          kind: "choice",
          prompt: "What is this inside a constructor called with new?",
          options: [
            { id: "instance", text: "The new instance" },
            { id: "fn", text: "The constructor function" },
            { id: "global", text: "The global object" },
            { id: "proto", text: "Fn.prototype" },
          ],
          answerId: "instance",
          why: "new binds this to the fresh object whose prototype is Fn.prototype, then returns that object.",
          difficulty: 1,
        },
        {
          id: "q-proto",
          type: "question",
          ideaId: "prototype-property",
          kind: "choice",
          prompt: "What prototype does an instance from new Fn() get?",
          options: [
            { id: "fnproto", text: "Fn.prototype" },
            { id: "fn", text: "Fn itself" },
            { id: "null", text: "null" },
            { id: "fnproto2", text: "Fn.__proto__" },
          ],
          answerId: "fnproto",
          why: "new links the instance to the function's prototype property, which is why methods added there are shared.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "factory",
      title: "Factories and private state",
      simpler:
        "A factory is a normal function that builds an object and returns it, which makes setup and private state simple.",
      blocks: [
        {
          id: "factory-text",
          type: "text",
          body: "A **factory** is a plain function that returns an object:\n\n```js\nfunction createCounter() {\n  let count = 0;\n  return {\n    inc() { count += 1; return count; },\n    read() { return count; },\n  };\n}\n```\n\nBecause `count` lives in the function's scope, each counter gets its own private state and nothing outside can touch it. No `new` is needed, so a caller cannot forget it.\n\nFactories also handle conditional shapes: they can return different objects, skip setup, or use a cache. The trade-off is that methods are usually created per object unless you point them at a shared prototype or module-level functions.\n\nUse a factory when creation needs logic, private state, or a non-standard shape. Use a class when you want a named type, shared methods, and `instanceof` checks.",
        },
        {
          id: "factory-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "function createCounter() {\n  let count = 0;\n  return {\n    inc() { count += 1; return count; },\n    read() { return count; },\n  };\n}\nconst a = createCounter();\nconst b = createCounter();\na.inc();\nconsole.log(a.read());\nconsole.log(b.read());",
          output: ["1", "0"],
        },
        {
          id: "q-factory",
          type: "question",
          ideaId: "factory",
          kind: "choice",
          prompt: "What does a factory function return?",
          options: [
            { id: "object", text: "An object it builds directly" },
            { id: "this", text: "The value of this" },
            { id: "proto", text: "A new prototype" },
            { id: "class", text: "A class declaration" },
          ],
          answerId: "object",
          why: "A factory uses a normal return. It does not rely on this or on new linking an instance.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "edge",
      title: "Return values and constructability",
      simpler:
        "A constructor can accidentally replace its instance, and some functions cannot be constructed at all.",
      blocks: [
        {
          id: "edge-text",
          type: "text",
          body: "A constructor normally returns `this` implicitly. If it explicitly returns an **object**, that object replaces the new instance:\n\n```js\nfunction User(name) {\n  this.name = name;\n  return { name: \"override\" };\n}\nnew User(\"Ada\").name; // \"override\"\n```\n\nThe replacement is not linked to `User.prototype`, so `instanceof User` becomes false and prototype methods are gone. Returning a primitive has no effect: `this` is still returned.\n\nNot every function can be constructed:\n\n- arrow functions have no `[[Construct]]` and no own `this`, so `new` throws;\n- methods and generator functions cannot be used with `new` either;\n- functions declared with `function` and classes can.\n\n`instanceof` follows the prototype chain: `obj instanceof Fn` is true when `Fn.prototype` appears in `obj`'s chain. It is a structural check, not a check of the function's name.",
        },
        {
          id: "edge-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "function User(name) {\n  this.name = name;\n  return { name: \"override\" };\n}\nconst u = new User(\"Ada\");\nconsole.log(u.name);\nconsole.log(u instanceof User);",
          output: ["override", "false"],
        },
        {
          id: "edge-case",
          type: "realCase",
          title: "The constructor that broke instanceof",
          situation: "A constructor returns an object literal for a special case but normally relies on `this`.",
          problem: "Callers that check `result instanceof User` start failing, and shared methods are missing on that one result.",
          cause: "Returning an object from a constructor replaces the instance. The replacement is not linked to User.prototype.",
          fix: "Do not return a different object from a constructor. Move the special case into a factory, or set fields on `this` and return nothing.",
        },
        {
          id: "q-return",
          type: "question",
          ideaId: "returning-object",
          kind: "choice",
          prompt: "What happens when a constructor returns an object literal?",
          options: [
            { id: "replace", text: "That object replaces the new instance" },
            { id: "ignore", text: "The return value is ignored" },
            { id: "merge", text: "Its properties are merged into the instance" },
            { id: "throw", text: "It throws a TypeError" },
          ],
          answerId: "replace",
          why: "An object return overrides this. A primitive return is ignored, which is the distinction to remember.",
          difficulty: 2,
        },
        {
          id: "q-arrow",
          type: "question",
          ideaId: "constructor-new",
          kind: "choice",
          prompt: "Which function cannot be used with new?",
          options: [
            { id: "arrow", text: "An arrow function" },
            { id: "declaration", text: "A function declaration" },
            { id: "expression", text: "A function expression" },
            { id: "class", text: "A class" },
          ],
          answerId: "arrow",
          why: "Arrow functions have no [[Construct]] and no own this, so new on an arrow throws a TypeError.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Object.create(proto) for delegation without a constructor",
      "new with a class or constructor function for a named type",
      "a factory when creation needs logic or private closure state",
      "new.target to guard a constructor against a missing new",
    ],
    avoid: [
      "returning a different object from a constructor",
      "calling a constructor function without new",
      "using new on an arrow or a method",
      "relying on .constructor to identify a type",
    ],
  },

  explain: {
    prompt: "What does new do step by step, and when would you choose a factory over a constructor?",
    modelAnswer:
      "new creates an empty object, links it to Fn.prototype, runs Fn with this bound to it, and returns this unless the function returns an object. Methods on the prototype are shared. Choose a factory when creation needs logic, private state, or conditional shapes, because a factory returns an object directly. Choose a class or constructor when you want a named type, shared prototype methods, and instanceof checks.",
  },

  reviewQuestions: [
    {
      id: "r-create",
      ideaId: "object-create",
      kind: "choice",
      prompt: "Does Object.create(proto) run a constructor?",
      options: [
        { id: "no", text: "No, it only sets the prototype link" },
        { id: "yes", text: "Yes, it runs proto" },
        { id: "sometimes", text: "Only when proto is a class" },
      ],
      answerId: "no",
      why: "Object.create never calls a constructor. Any initialisation must be done separately.",
      difficulty: 1,
    },
    {
      id: "r-new",
      ideaId: "constructor-new",
      kind: "choice",
      prompt: "What does new link the instance to?",
      options: [
        { id: "fnproto", text: "Fn.prototype" },
        { id: "fn", text: "Fn" },
        { id: "global", text: "The global object" },
      ],
      answerId: "fnproto",
      why: "The instance's [[Prototype]] is set to the function's prototype property, where shared methods live.",
      difficulty: 1,
    },
    {
      id: "r-factory",
      ideaId: "factory",
      kind: "choice",
      prompt: "Why can a factory keep private state easily?",
      options: [
        { id: "closure", text: "Its methods close over local variables" },
        { id: "private", text: "It uses private fields only" },
        { id: "proto", text: "It stores state on the prototype" },
      ],
      answerId: "closure",
      why: "Variables declared in the factory are captured by its methods, so each object gets its own private state.",
      difficulty: 2,
    },
  ],

  summary: [
    "Object.create(proto) sets the prototype and runs no constructor",
    "new creates an instance, links it to Fn.prototype, runs the function with this, and returns the instance",
    "Methods on Fn.prototype are shared by all instances",
    "A factory returns an object and can close over private state",
    "Returning an object from a constructor replaces the instance; a primitive return is ignored",
    "Arrow functions and methods cannot be constructed",
  ],

  sources: [
    { label: "MDN: Object.create", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create" },
    { label: "MDN: new operator", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/new" },
    { label: "MDN: instanceof", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/instanceof" },
    { label: "javascript.info: Constructor, operator new", url: "https://javascript.info/constructor-new" },
  ],
};
