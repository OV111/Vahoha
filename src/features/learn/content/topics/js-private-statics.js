// Same shape as js-variables-scope.js (learn_topics).
export default {
  topicId: "js-private-statics",
  title: "Private fields and static members",
  mystery: "An object has state no outside code can read — not even a subclass. The language enforces it. How?",
  minutes: 35,
  lang: "js",
  requires: ["js-classes"],

  shortAnswer:
    "A private field is declared with # in the class body and is only reachable inside that class body. It is not a normal property, so it never shows in Object.keys or JSON. Private names are class-scoped, so a subclass cannot read a parent's #field. static members live on the class itself, not on instances, and can be private too.",

  ideas: [
    { id: "hash-private", text: "A #name field is declared in the class body and is only accessible inside that body" },
    { id: "brand-check", text: "#field in obj checks whether an object was built by the class" },
    { id: "static", text: "static members live on the class, not on instances" },
    { id: "private-methods", text: "Private methods and accessors use # names and are called only inside the class" },
    { id: "encapsulation", text: "Private fields enforce encapsulation in the language instead of by convention" },
  ],

  misconceptions: [
    {
      id: "underscore-private",
      belief: "a _prefix makes a property private",
      correction: "An underscore is only a convention. Any code can read and write `_balance`; a `#balance` field is enforced by the language.",
    },
    {
      id: "private-on-proto",
      belief: "private fields are stored on the prototype",
      correction: "Private fields are per-instance internal slots. They are not properties, so they do not appear on the prototype or in Object.keys.",
    },
    {
      id: "subclass-access",
      belief: "a subclass can read a parent's private field",
      correction: "Private names are scoped to the class body that declared them. A subclass body is outside that scope.",
    },
    {
      id: "static-on-instance",
      belief: "static members are available on instances",
      correction: "Static members live on the class object. Instances link to Class.prototype, not to the class itself, so they do not inherit static members.",
    },
  ],

  sections: [
    {
      id: "hash",
      title: "Declaring a private field",
      simpler:
        "A name that starts with # is only usable inside the class body. Outside code cannot see it at all.",
      blocks: [
        {
          id: "hash-text",
          type: "text",
          body: "Declare a private field with `#` in the class body:\n\n```js\nclass Account {\n  #balance = 0;\n  deposit(amount) { this.#balance += amount; }\n  get balance() { return this.#balance; }\n}\n```\n\nThe field must be declared in the class body before use, and `this.#balance` only works inside that body. Outside, `account.#balance` is a **SyntaxError**, not `undefined`: the parser knows the name is private and not in scope.\n\nA private field is not a normal property. It does not show in `Object.keys`, `for...in`, `JSON.stringify` or spread, and it is not on the prototype. Each instance has its own slot.\n\nExpose what callers need through a getter or a method. That keeps the write path under your control while the field stays internal.",
        },
        {
          id: "hash-pic",
          type: "picture",
          diagram: "private-fields",
          alt: "A class has one shared prototype with methods. Each instance carries its own private slots plus public fields. static members sit on the class object.",
        },
        {
          id: "hash-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class Account {\n  #balance = 0;\n  deposit(amount) { this.#balance += amount; }\n  get balance() { return this.#balance; }\n}\nconst a = new Account();\na.deposit(50);\nconsole.log(a.balance);\nconsole.log(Object.keys(a));",
          output: ["50", "[]"],
        },
        {
          id: "q-hash",
          type: "question",
          ideaId: "hash-private",
          kind: "choice",
          prompt: "How is a private field declared?",
          options: [
            { id: "hash", text: "#name in the class body" },
            { id: "private", text: "private name" },
            { id: "underscore", text: "_name" },
            { id: "double", text: "__name__" },
          ],
          answerId: "hash",
          why: "The # prefix is the JavaScript syntax. private is TypeScript-only, and underscores are just a convention.",
          difficulty: 1,
        },
        {
          id: "q-outside",
          type: "question",
          ideaId: "hash-private",
          kind: "choice",
          prompt: "What happens when code outside the class reads obj.#field?",
          options: [
            { id: "syntax", text: "A SyntaxError, because the name is not in scope" },
            { id: "undefined", text: "undefined" },
            { id: "null", text: "null" },
            { id: "value", text: "It returns the value" },
          ],
          answerId: "syntax",
          why: "Private names are resolved lexically. Outside the declaring class, the parser rejects the access instead of returning a value.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "brand-check",
      title: "Private methods and brand checks",
      simpler:
        "Private methods work like private fields, and #field in obj tells you whether an object really came from this class.",
      blocks: [
        {
          id: "brand-check-text",
          type: "text",
          body: "A private method is declared the same way:\n\n```js\nclass Account {\n  #balance = 0;\n  #validate(amount) {\n    return Number.isFinite(amount) && amount > 0;\n  }\n  deposit(amount) {\n    if (!this.#validate(amount)) throw new Error(\"bad amount\");\n    this.#balance += amount;\n  }\n}\n```\n\nPrivate methods are useful for helpers that must not be part of the public API. They live in the same class-scoped namespace as private fields.\n\nThe **brand check** `#balance in obj` returns a boolean without throwing. It is the safe way to ask whether an object carries this class's private field:\n\n```js\nstatic isAccount(obj) {\n  return #balance in obj;\n}\n```\n\nThe check must appear inside a class body, because `#balance` is only in scope there. A plain object, or an object from another class, returns `false` instead of throwing.",
        },
        {
          id: "brand-check-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class Account {\n  #balance = 0;\n  static isAccount(obj) { return #balance in obj; }\n}\nconst a = new Account();\nconsole.log(Account.isAccount(a));\nconsole.log(Account.isAccount({}));",
          output: ["true", "false"],
        },
        {
          id: "brand-check-case",
          type: "realCase",
          title: "The method that trusted any object",
          situation: "A public method accepts another account and reads its private balance directly.",
          problem: "Calling it with a plain object throws `TypeError: Cannot read private member`.",
          cause: "Private access requires the object to be branded by the class. A plain object never ran the class constructor, so it has no such slot.",
          fix: "Check with `#balance in obj` first and throw a clear error, or accept a public method on the argument instead of reaching into its internals.",
        },
        {
          id: "q-brand",
          type: "question",
          ideaId: "brand-check",
          kind: "choice",
          prompt: "How do you safely check whether an object has a class's private field?",
          options: [
            { id: "in", text: "#field in obj, inside the class body" },
            { id: "hasown", text: "obj.hasOwnProperty(\"#field\")" },
            { id: "bracket", text: "obj[\"#field\"] !== undefined" },
            { id: "json", text: "JSON.stringify(obj).includes(\"#field\")" },
          ],
          answerId: "in",
          why: "The private in check returns true or false without throwing and is only valid where the private name is in scope.",
          difficulty: 2,
        },
        {
          id: "q-private-method",
          type: "question",
          ideaId: "private-methods",
          kind: "choice",
          prompt: "Can outside code call a private method?",
          options: [
            { id: "no", text: "No, it is only callable inside the class body" },
            { id: "bracket", text: "Yes, with bracket notation" },
            { id: "bind", text: "Yes, after binding it" },
            { id: "static", text: "Yes, if it is also static" },
          ],
          answerId: "no",
          why: "A private method is in the class-scoped namespace. Outside access is a syntax error, so binding does not help.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "static",
      title: "Static members",
      simpler:
        "static puts a field or method on the class itself, not on the objects it creates.",
      blocks: [
        {
          id: "static-text",
          type: "text",
          body: "A `static` member belongs to the class:\n\n```js\nclass Counter {\n  static count = 0;\n  static inc() { return ++Counter.count; }\n}\n```\n\nRead it as `Counter.count` and call it as `Counter.inc()`. It is not on `Counter.prototype`, so instances do not inherit it: `new Counter().count` is undefined.\n\nStatic members are useful for class-level state, caches, and factory or utility methods. They can be private too:\n\n```js\nclass Counter {\n  static #count = 0;\n  static inc() { return ++Counter.#count; }\n}\n```\n\nA private static keeps the counter off the public class object. `Object.hasOwn(Counter, \"count\")` stays false.\n\nStatic fields are shared by the class, so do not use one to store per-instance data. That is what instance fields are for. Static blocks exist for more complex initialisation, but a simple field or a factory method covers most cases.",
        },
        {
          id: "static-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class Counter {\n  static #count = 0;\n  static inc() { Counter.#count += 1; return Counter.#count; }\n}\nCounter.inc();\nconsole.log(Counter.inc());\nconsole.log(Object.hasOwn(Counter, \"count\"));",
          output: ["2", "false"],
        },
        {
          id: "q-static",
          type: "question",
          ideaId: "static",
          kind: "choice",
          prompt: "Where does a static field live?",
          options: [
            { id: "class", text: "On the class itself" },
            { id: "proto", text: "On Class.prototype" },
            { id: "instance", text: "On each instance" },
            { id: "module", text: "In the module scope" },
          ],
          answerId: "class",
          why: "Static members belong to the constructor object. Instances link to the prototype, so they do not see static members.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "design",
      title: "Using privacy well",
      simpler:
        "Private fields protect invariants. They are not a security boundary against code you run in the same process.",
      blocks: [
        {
          id: "design-text",
          type: "text",
          body: "Private fields are for keeping an object's state consistent, not for hiding secrets from other code in the same process. Code with access to the instance can still call public methods; it just cannot touch the field directly.\n\nUse them when a field has an invariant:\n\n- keep `#balance` private and expose `deposit` and `balance`;\n- keep a `#cache` private and expose only the lookup method;\n- keep a `#socket` private and expose `send` and `close`.\n\nPrivate names are **per class**, not per object. Two instances of the same class share the same private name, and a method can read the field on another instance of the same class. A subclass is a different class body, so it cannot read the parent's private field. Expose a protected-style getter or move the shared logic into a parent method when a subclass needs the value.\n\nIf you need state that must survive serialisation, keep a public field or add a `toJSON` method. Private fields are invisible to JSON by design.",
        },
        {
          id: "design-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class Base {\n  #secret = 1;\n  static peek(obj) { return obj.#secret; }\n}\nclass Child extends Base {}\nconst c = new Child();\nconsole.log(Base.peek(c));",
          output: ["1"],
        },
        {
          id: "design-case",
          type: "realCase",
          title: "The subclass that could not read the parent's field",
          situation: "A parent class stores `#balance`, and a child method tries to read `this.#balance`.",
          problem: "The file fails with `SyntaxError: Private field '#balance' must be declared in an enclosing class`.",
          cause: "The child class body is not inside the parent class body, so the private name is not in scope. Privacy is class-scoped, not instance-scoped.",
          fix: "Add a protected-style getter on the parent, or move the logic that needs the field into a parent method the child calls.",
        },
        {
          id: "q-design",
          type: "question",
          ideaId: "encapsulation",
          kind: "choice",
          prompt: "Why prefer #field over a _field convention?",
          options: [
            { id: "enforced", text: "The language enforces the privacy" },
            { id: "faster", text: "It makes property access faster" },
            { id: "enumerable", text: "It makes the field enumerable" },
            { id: "proto", text: "It puts the field on the prototype" },
          ],
          answerId: "enforced",
          why: "An underscore is a signal other developers can ignore. A # field is rejected outside the class body.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "a # field for internal state with an invariant",
      "a private method for a helper that is not part of the API",
      "a static method for a factory or a utility on the class",
      "a private static for class-level state that must not be public",
      "a getter when callers need read access to a private field",
    ],
    avoid: [
      "underscores as if they enforced privacy",
      "reaching into a parent's private field from a subclass",
      "static fields for per-instance data",
      "private fields for values that must be serialised without a getter",
    ],
  },

  explain: {
    prompt: "How do private fields differ from normal properties, how does a brand check work, and where do static members live?",
    modelAnswer:
      "A # field is declared in the class body and is only accessible there. It is not a normal property, so it does not appear in Object.keys, JSON or on the prototype, and outside access is a syntax error. The brand check #field in obj runs inside the class and returns a boolean without throwing. Private names are class-scoped, so a subclass cannot read a parent's private field. Static members live on the class object, not on its prototype or instances, and can be private as well.",
  },

  reviewQuestions: [
    {
      id: "r-hash",
      ideaId: "hash-private",
      kind: "choice",
      prompt: "Does a private field appear in JSON.stringify?",
      options: [
        { id: "no", text: "No, it is not a normal property" },
        { id: "yes", text: "Yes, with its # name" },
        { id: "getter", text: "Only if it is static" },
      ],
      answerId: "no",
      why: "JSON only sees enumerable own properties. Private fields are separate internal slots.",
      difficulty: 1,
    },
    {
      id: "r-brand",
      ideaId: "brand-check",
      kind: "choice",
      prompt: "What does #field in obj return for a plain object?",
      options: [
        { id: "false", text: "false" },
        { id: "throw", text: "It throws a TypeError" },
        { id: "undefined", text: "undefined" },
      ],
      answerId: "false",
      why: "The private in check returns a boolean. A plain object is not branded, so the result is false.",
      difficulty: 2,
    },
    {
      id: "r-static",
      ideaId: "static",
      kind: "choice",
      prompt: "Can an instance read a static field through the instance?",
      options: [
        { id: "no", text: "No, statics live on the class, not the prototype" },
        { id: "yes", text: "Yes, every instance inherits it" },
        { id: "private", text: "Only if the static is private" },
      ],
      answerId: "no",
      why: "Instances link to Class.prototype. Static members are on Class itself, so they are not in the instance's chain.",
      difficulty: 1,
    },
  ],

  summary: [
    "#name declares a private field usable only inside the class body",
    "Private fields are internal slots, not properties, so they never show in JSON or Object.keys",
    "#field in obj is a safe brand check inside the class",
    "Private names are class-scoped; a subclass cannot read a parent's private field",
    "static members live on the class, not on instances, and can be private",
    "Privacy protects invariants, not secrets in the same process",
  ],

  sources: [
    { label: "MDN: Private class features", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_class_fields" },
    { label: "MDN: static", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/static" },
    { label: "MDN: Private in", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/in#private_fields" },
    { label: "javascript.info: Private and protected properties", url: "https://javascript.info/private-protected-properties-methods" },
  ],
};
