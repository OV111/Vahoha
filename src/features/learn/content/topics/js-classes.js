// Same shape as js-variables-scope.js (learn_topics).
export default {
  topicId: "js-classes",
  title: "ES6 class syntax",
  mystery: "A class looks like a new kind of thing, but typeof says it is a function. What is it really doing?",
  minutes: 40,
  lang: "js",
  requires: ["js-constructors"],

  shortAnswer:
    "A class is a function with special rules. Its methods live on Class.prototype and are non-enumerable, its body is always strict, and calling it without new throws. extends links Child.prototype to Parent.prototype and Child to Parent. Instance fields are own properties initialised before the constructor body, and class methods are not bound, so a detached method loses this.",

  ideas: [
    { id: "class-is-function", text: "A class is a function with special rules, not a new kind of object" },
    { id: "methods-prototype", text: "Class methods live on Class.prototype and are shared by instances" },
    { id: "extends-super", text: "extends links both prototypes, and super calls the parent with the current this" },
    { id: "fields", text: "Instance fields are own properties initialised before the constructor body" },
    { id: "tdz", text: "A class declaration is hoisted but stays in the temporal dead zone until evaluated" },
  ],

  misconceptions: [
    {
      id: "class-not-function",
      belief: "a class is not a function",
      correction: "typeof a class is \"function\". It is a constructor with extra rules: strict body, no call without new, non-enumerable prototype methods.",
    },
    {
      id: "extends-copies",
      belief: "extends copies the parent's methods onto the child",
      correction: "extends links the prototypes. The child inherits the methods through the chain; nothing is copied.",
    },
    {
      id: "field-on-proto",
      belief: "class fields live on the prototype",
      correction: "Instance fields are own properties on each object. Methods are the shared things on the prototype.",
    },
    {
      id: "method-bound",
      belief: "class methods are bound to the instance",
      correction: "Methods are not bound. Passing this.method as a callback loses the receiver unless you bind it or use an arrow field.",
    },
  ],

  sections: [
    {
      id: "shape",
      title: "The shape of a class",
      simpler:
        "A class groups a constructor and its methods, but underneath it is still a function with a prototype.",
      blocks: [
        {
          id: "shape-text",
          type: "text",
          body: "A class declaration bundles a constructor and methods:\n\n```js\nclass User {\n  constructor(name) { this.name = name; }\n  greet() { return \"hi \" + this.name; }\n}\n```\n\nUnder the surface it behaves like a constructor function:\n\n- `typeof User` is `\"function\"`;\n- `User.prototype.greet` is the method;\n- methods are **non-enumerable**, so `Object.keys(User.prototype)` is empty;\n- the class body is always **strict mode**, even if the file is not;\n- calling `User()` without `new` throws a TypeError.\n\nMethods live on the prototype, so every instance shares them. Fields set in the constructor with `this.name` are own properties on each instance.\n\nThis is why the earlier prototype lessons still apply: a class is a cleaner syntax over the same chain, with stronger defaults.",
        },
        {
          id: "shape-pic",
          type: "picture",
          diagram: "class-shape",
          alt: "A class has methods on Class.prototype. Instances are own fields plus a link. extends adds Parent.prototype above Child.prototype.",
        },
        {
          id: "shape-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class User {\n  constructor(name) { this.name = name; }\n  greet() { return \"hi \" + this.name; }\n}\nconst u = new User(\"Ada\");\nconsole.log(typeof User);\nconsole.log(Object.getPrototypeOf(u) === User.prototype);\nconsole.log(u.greet());",
          output: ["function", "true", "hi Ada"],
        },
        {
          id: "q-class",
          type: "question",
          ideaId: "class-is-function",
          kind: "choice",
          prompt: "What is typeof a class?",
          options: [
            { id: "function", text: "\"function\"" },
            { id: "class", text: "\"class\"" },
            { id: "object", text: "\"object\"" },
            { id: "undefined", text: "\"undefined\"" },
          ],
          answerId: "function",
          why: "A class is a function with special rules. There is no separate \"class\" type in typeof.",
          difficulty: 1,
        },
        {
          id: "q-method",
          type: "question",
          ideaId: "methods-prototype",
          kind: "choice",
          prompt: "Where do class methods live?",
          options: [
            { id: "proto", text: "On Class.prototype, shared by instances" },
            { id: "own", text: "On every instance as own properties" },
            { id: "ctor", text: "On the constructor itself" },
            { id: "module", text: "In the surrounding module scope" },
          ],
          answerId: "proto",
          why: "Methods are non-enumerable properties of Class.prototype. Instances find them through the chain.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "inheritance",
      title: "extends and super",
      simpler:
        "extends puts one prototype above another, and super calls the parent's version with the same this.",
      blocks: [
        {
          id: "inheritance-text",
          type: "text",
          body: "`class Dog extends Animal` links two chains:\n\n- `Object.getPrototypeOf(Dog) === Animal`, so static members are inherited;\n- `Object.getPrototypeOf(Dog.prototype) === Animal.prototype`, so instance methods are inherited.\n\n`super` works from inside the child:\n\n- `super(...)` in the constructor calls the parent constructor on the current object;\n- `super.speak()` calls the parent method with the current `this`.\n\n```js\nclass Dog extends Animal {\n  speak() { return super.speak() + \": woof\"; }\n}\n```\n\nIn a derived class, `this` is not initialised until `super()` runs. Accessing `this` before it throws a ReferenceError. Call `super(...)` first, then use `this`.\n\n`extends` does not copy anything. It changes the links, so a change on the parent prototype is visible to children.",
        },
        {
          id: "inheritance-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class Animal {\n  constructor(name) { this.name = name; }\n  speak() { return this.name + \" makes a sound\"; }\n}\nclass Dog extends Animal {\n  speak() { return super.speak() + \": woof\"; }\n}\nconst d = new Dog(\"Rex\");\nconsole.log(d.speak());\nconsole.log(d instanceof Animal);",
          output: ["Rex makes a sound: woof", "true"],
        },
        {
          id: "inheritance-case",
          type: "realCase",
          title: "The subclass that used this too early",
          situation: "A derived constructor sets `this.id` before calling the parent constructor.",
          problem: "It throws `ReferenceError: Must call super constructor ... before accessing 'this'`.",
          cause: "In a derived class, the instance is created by the parent. Until `super()` runs, there is no `this` to read or write.",
          fix: "Call `super(...)` first. If the value is needed before super, compute it into a local variable, then assign it after super.",
        },
        {
          id: "q-extends",
          type: "question",
          ideaId: "extends-super",
          kind: "choice",
          prompt: "What does extends do?",
          options: [
            { id: "link", text: "Links Child.prototype to Parent.prototype and Child to Parent" },
            { id: "copy", text: "Copies the parent's methods onto the child" },
            { id: "newparent", text: "Creates one parent instance for all children" },
            { id: "alias", text: "Only changes the class name" },
          ],
          answerId: "link",
          why: "extends sets up the prototype chain in both directions. It does not copy methods.",
          difficulty: 2,
        },
        {
          id: "q-super",
          type: "question",
          ideaId: "extends-super",
          kind: "choice",
          prompt: "What does super.speak() do inside a subclass method?",
          options: [
            { id: "same-this", text: "Calls the parent method with the current this" },
            { id: "new-parent", text: "Creates a new parent instance" },
            { id: "ctor", text: "Calls the parent constructor" },
            { id: "copy", text: "Copies the parent method onto this" },
          ],
          answerId: "same-this",
          why: "super.method() looks the method up on the parent prototype but runs it with the current this, so the object stays the same.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "fields",
      title: "Instance fields and arrow fields",
      simpler:
        "A field declared in the class body becomes an own property on each instance, set up before the constructor body runs.",
      blocks: [
        {
          id: "fields-text",
          type: "text",
          body: "A field declared in the class body creates an own property on every instance:\n\n```js\nclass Counter {\n  count = 0;\n  inc = () => { this.count += 1; };\n}\n```\n\nFields are initialised at the start of construction, **before the constructor body runs** (after `super()` in a derived class), in the order they are written. They are not on the prototype.\n\nA field can be an arrow function. That arrow captures the instance as `this` at construction time, so the method stays bound when it is passed around:\n\n```js\nconst inc = counter.inc;\ninc(); // still updates counter\n```\n\nUse an arrow field when a method is used as a callback. For a normal method that is always called on the object, keep it on the prototype to share one function and save memory.",
        },
        {
          id: "fields-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class Counter {\n  count = 0;\n  inc = () => { this.count += 1; };\n}\nconst c = new Counter();\nconst inc = c.inc;\ninc();\nconsole.log(c.count);\nconsole.log(Object.hasOwn(c, \"count\"));",
          output: ["1", "true"],
        },
        {
          id: "q-field",
          type: "question",
          ideaId: "fields",
          kind: "choice",
          prompt: "When is an instance field initialised?",
          options: [
            { id: "before", text: "Before the constructor body runs" },
            { id: "after", text: "After the constructor returns" },
            { id: "read", text: "Only when it is first read" },
            { id: "proto", text: "On the prototype, once per class" },
          ],
          answerId: "before",
          why: "Fields are set at the start of construction, in declaration order, before the constructor body. In a derived class they run after super().",
          difficulty: 2,
        },
      ],
    },
    {
      id: "traps",
      title: "Hoisting, detached methods and strict mode",
      simpler:
        "Class declarations are not usable before their line, and a method passed as a callback forgets its object.",
      blocks: [
        {
          id: "traps-text",
          type: "text",
          body: "A class declaration is **hoisted**, but it stays in the **temporal dead zone** until the declaration is evaluated. Calling it earlier throws a ReferenceError, unlike a function declaration:\n\n```js\nnew User(); // ReferenceError\nclass User {}\n```\n\nThe class body is always strict. That has two consequences:\n\n- a detached method called with no receiver gets `this === undefined`, so reading a field throws;\n- silent sloppy-mode mistakes become errors.\n\nA method is not bound to its instance:\n\n```js\nconst greet = user.greet;\ngreet(); // TypeError: Cannot read properties of undefined\n```\n\nFix it with an arrow field, `bind` in the constructor, or an arrow wrapper at the call site: `() => user.greet()`. Prefer the wrapper when you do not control the class, and an arrow field when the method is always used as a callback.",
        },
        {
          id: "traps-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class User {\n  name = \"anon\";\n  greet() { return this.name; }\n}\nconst u = new User();\nconst greet = u.greet;\ntry { greet(); } catch (e) { console.log(e.name); }\nconsole.log(u.greet());",
          output: ["TypeError", "anon"],
        },
        {
          id: "traps-case",
          type: "realCase",
          title: "The handler that lost this",
          situation: "A class method is passed as a click handler: `button.addEventListener(\"click\", this.handleClick)`.",
          problem: "When the click fires, `this` is undefined and reading `this.count` throws.",
          cause: "The method is called with no receiver, and class methods are not bound. The strict class body keeps this undefined instead of falling back to the global object.",
          fix: "Register `this.handleClick = this.handleClick.bind(this)` in the constructor, define `handleClick` as an arrow field, or pass `() => this.handleClick()`.",
        },
        {
          id: "q-tdz",
          type: "question",
          ideaId: "tdz",
          kind: "choice",
          prompt: "What happens when you call a class before its declaration in the same scope?",
          options: [
            { id: "tdz", text: "A ReferenceError from the temporal dead zone" },
            { id: "works", text: "It works like a function declaration" },
            { id: "undef", text: "It returns undefined" },
            { id: "empty", text: "It creates an empty class" },
          ],
          answerId: "tdz",
          why: "The binding is hoisted but uninitialised until the class declaration is evaluated, so an early call throws.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "a class for a named type with shared methods and instanceof checks",
      "extends for a real is-a relationship",
      "an arrow field for a method used as a callback",
      "a constructor to validate input before the object is used",
    ],
    avoid: [
      "calling a class without new",
      "reading this before super() in a derived constructor",
      "deep hierarchies where composition would be simpler",
      "passing an unbound method as a callback",
    ],
  },

  explain: {
    prompt: "What is a class under the surface, what does extends link, and where do methods and fields live?",
    modelAnswer:
      "A class is a function with special rules: its body is strict, it cannot be called without new, and its methods are non-enumerable properties of Class.prototype. extends links Child.prototype to Parent.prototype and Child to Parent. Instances get their fields as own properties before the constructor body, while methods are shared on the prototype. Methods are not bound, so detaching one loses this unless you bind it or use an arrow field.",
  },

  reviewQuestions: [
    {
      id: "r-class",
      ideaId: "class-is-function",
      kind: "choice",
      prompt: "Why does new User() work when User is a class?",
      options: [
        { id: "function", text: "A class is a function with a prototype" },
        { id: "separate", text: "Classes are a separate runtime type" },
        { id: "keyword", text: "new behaves differently for every class" },
      ],
      answerId: "function",
      why: "A class is a constructor function. new uses its prototype and runs it, just with stricter rules.",
      difficulty: 1,
    },
    {
      id: "r-super",
      ideaId: "extends-super",
      kind: "choice",
      prompt: "When must super() run in a derived constructor?",
      options: [
        { id: "before", text: "Before this is accessed" },
        { id: "after", text: "After this is accessed" },
        { id: "optional", text: "It is optional if there are fields" },
      ],
      answerId: "before",
      why: "In a derived class, super() creates and initialises the instance. Using this before it throws.",
      difficulty: 2,
    },
    {
      id: "r-detached",
      ideaId: "methods-prototype",
      kind: "choice",
      prompt: "Why does a detached method lose this?",
      options: [
        { id: "receiver", text: "The call has no receiver, and methods are not bound" },
        { id: "strict", text: "Class methods are deleted when detached" },
        { id: "proto", text: "The prototype is reset on every call" },
      ],
      answerId: "receiver",
      why: "this comes from the call site. A plain function call has no receiver, and class methods do not bind themselves.",
      difficulty: 1,
    },
  ],

  summary: [
    "A class is a function with a prototype, a strict body and no call without new",
    "Methods live on Class.prototype and are shared",
    "extends links both prototypes; super calls the parent with the current this",
    "Instance fields are own properties set before the constructor body",
    "Class declarations are in the TDZ until evaluated",
    "Class methods are not bound; use an arrow field or bind for callbacks",
  ],

  sources: [
    { label: "MDN: Classes", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes" },
    { label: "MDN: extends", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/extends" },
    { label: "MDN: super", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/super" },
    { label: "MDN: Public class fields", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Public_class_fields" },
    { label: "javascript.info: Class basic syntax", url: "https://javascript.info/class" },
  ],
};
