// Same shape as js-variables-scope.js (learn_topics).
export default {
  topicId: "js-mixins",
  title: "Mixins and composition",
  mystery: "Two objects share behavior without sharing a parent class. Which approach should you pick — and when?",
  minutes: 35,
  lang: "js",
  requires: ["js-classes"],

  shortAnswer:
    "Composition builds an object from smaller parts it holds and calls, which models has-a. A mixin adds behavior to an existing object or class, either by merging an object with Object.assign or by returning a subclass. Object.assign copies own enumerable properties shallowly and silently lets the last source win, while class mixins can use super and keep instanceof working. Prefer composition for replaceable parts and mixins for small cross-cutting behavior.",

  ideas: [
    { id: "composition", text: "Composition builds an object from parts it holds and calls, modelling has-a" },
    { id: "object-assign-mixin", text: "Object.assign merges an object mixin, copying own enumerable properties shallowly" },
    { id: "class-mixin", text: "A class mixin is a function that takes a base class and returns a subclass" },
    { id: "collision", text: "Merging mixins can silently overwrite a method when names collide" },
    { id: "has-a", text: "has-a relationships fit composition; is-a relationships fit inheritance" },
  ],

  misconceptions: [
    {
      id: "mixin-parent",
      belief: "a mixin is a parent class",
      correction: "A mixin is a reusable bundle of behavior. It can be an object to merge or a function that builds a subclass; it is not necessarily a parent.",
    },
    {
      id: "assign-binds",
      belief: "Object.assign binds methods to the target",
      correction: "It copies function references. this still comes from the call site, so the merged object works only while the method is called on it.",
    },
    {
      id: "assign-deep",
      belief: "Object.assign deep-merges nested objects",
      correction: "The merge is shallow. A nested object or array is copied by reference, so several targets can share it.",
    },
    {
      id: "mixin-free",
      belief: "mixins have no cost",
      correction: "Mixins can collide silently, hide dependencies, and make a type harder to trace. Use them for small, well-named behavior.",
    },
  ],

  sections: [
    {
      id: "compose",
      title: "Composition: has-a",
      simpler:
        "Instead of inheriting behavior, an object holds another object and calls it when needed.",
      blocks: [
        {
          id: "compose-text",
          type: "text",
          body: "**Composition** builds an object from parts it holds:\n\n```js\nfunction createService(logger) {\n  return {\n    run() { return logger.log(\"run\"); },\n  };\n}\n```\n\nThe service **has-a** logger. It does not extend one. The part can be swapped, faked in a test, or replaced at runtime, and the service's own API stays small.\n\nThis is the default choice when behavior varies or when a part has its own lifecycle. Inheritance says *is-a*; composition says *has-a*. A `Report` that holds a formatter is composition. A `CsvReport` that extends `Report` is inheritance.\n\nComposition also avoids the fragile base class problem: a change in a parent can break every child in ways the child did not choose. A held part has a narrower contract, usually one or two methods, which is easier to keep stable.",
        },
        {
          id: "compose-pic",
          type: "picture",
          diagram: "mixins",
          alt: "Composition holds a part and calls it. Object.assign merges a mixin object; a class mixin returns a subclass.",
        },
        {
          id: "compose-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "function createService(logger) {\n  return {\n    run() { return logger.log(\"run\"); },\n  };\n}\nconst service = createService({ log: (m) => \"log: \" + m });\nconsole.log(service.run());",
          output: ["log: run"],
        },
        {
          id: "q-compose",
          type: "question",
          ideaId: "composition",
          kind: "choice",
          prompt: "What does composition mean here?",
          options: [
            { id: "holds", text: "An object holds or calls another object for behavior" },
            { id: "extends", text: "A class extends a parent class" },
            { id: "copies", text: "All methods are copied onto one object" },
            { id: "global", text: "Behavior is registered globally" },
          ],
          answerId: "holds",
          why: "Composition links objects by use, not by inheritance. The outer object delegates to the part it holds.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "assign",
      title: "Object mixins with Object.assign",
      simpler:
        "Object.assign copies a mixin's properties onto a target, so the target gains methods it did not declare.",
      blocks: [
        {
          id: "assign-text",
          type: "text",
          body: "An **object mixin** is a plain object of behavior merged into a target:\n\n```js\nconst canLog = { log() { return this.name + \" logged\"; } };\nconst service = Object.assign({ name: \"svc\" }, canLog);\n```\n\n`Object.assign(target, ...sources)` copies each source's **own enumerable** properties onto the target and returns it. Later sources win. The copy is **shallow**: a nested object or array is shared, not cloned.\n\nMethods that use `this` work because they are called on the merged object: `service.log()` sets `this` to `service`. Detach the method and `this` is lost, just like a class method.\n\nThis pattern is simple for small, stateless helpers. It has no collision check: if two sources define `log`, the last one silently replaces the first. Give mixin methods specific names, or compose explicitly when behavior is not trivial.",
        },
        {
          id: "assign-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const canLog = { log() { return this.name + \" logged\"; } };\nconst canSave = { save() { return this.name + \" saved\"; } };\nconst service = Object.assign({ name: \"svc\" }, canLog, canSave);\nconsole.log(service.log());\nconsole.log(service.save());",
          output: ["svc logged", "svc saved"],
        },
        {
          id: "assign-case",
          type: "realCase",
          title: "The mixin that overwrote a method",
          situation: "Two object mixins both define `init`, one to set up logging and one to set up storage.",
          problem: "The logging setup never runs, and nothing reports an error.",
          cause: "Object.assign copies in order and the last source wins. A duplicate key is a normal overwrite, not a conflict.",
          fix: "Give each mixin a specific method name, or merge explicitly and check for duplicate keys before assigning.",
        },
        {
          id: "q-assign",
          type: "question",
          ideaId: "object-assign-mixin",
          kind: "choice",
          prompt: "Which properties does Object.assign copy?",
          options: [
            { id: "own", text: "Own enumerable properties" },
            { id: "all", text: "All own properties, including non-enumerable" },
            { id: "inherited", text: "Inherited properties too" },
            { id: "proto", text: "Only the prototype" },
          ],
          answerId: "own",
          why: "Object.assign reads own enumerable keys and writes their values onto the target. It does not copy the prototype or non-enumerable keys.",
          difficulty: 2,
        },
        {
          id: "q-shared",
          type: "question",
          ideaId: "object-assign-mixin",
          kind: "choice",
          prompt: "What happens to a nested array when Object.assign copies it?",
          options: [
            { id: "ref", text: "The target shares the same array reference" },
            { id: "clone", text: "The array is cloned for the target" },
            { id: "skip", text: "The array is skipped" },
            { id: "throw", text: "It throws a TypeError" },
          ],
          answerId: "ref",
          why: "The merge is shallow. An array or object value is copied by reference, so the source and target can share it.",
          difficulty: 2,
        },
        {
          id: "q-collision",
          type: "question",
          ideaId: "collision",
          kind: "choice",
          prompt: "Two mixins define the same method. What happens with Object.assign?",
          options: [
            { id: "last", text: "The last source wins silently" },
            { id: "throw", text: "It throws a duplicate-key error" },
            { id: "both", text: "Both methods are called" },
            { id: "first", text: "The first source wins" },
          ],
          answerId: "last",
          why: "Object.assign writes sources left to right. A duplicate key is overwritten without a warning.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "class-mixin",
      title: "Class mixins",
      simpler:
        "A class mixin is a function that takes a class and returns a new subclass with extra behavior.",
      blocks: [
        {
          id: "class-mixin-text",
          type: "text",
          body: "A **class mixin** wraps a base class:\n\n```js\nconst withLog = (Base) => class extends Base {\n  log() { return this.name + \" logged\"; }\n};\n```\n\nApply it with `class LoggedService extends withLog(Service) {}`. The result is a real subclass: `instanceof Service` still works, and a mixin method can call `super.method()`.\n\nMixins stack by nesting:\n\n```js\nclass Service {};\nclass Full extends withSave(withLog(Service)) {}\n```\n\nEach wrapper adds one prototype layer. That is powerful, and easy to overdo: a deep stack is hard to read, method collisions still resolve by position, and the final class name is anonymous unless you set it.\n\nUse a class mixin when the behavior needs to extend a class and cooperate with `super`. Use an object mixin when you only need to add independent helpers to an object.",
        },
        {
          id: "class-mixin-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const withLog = (Base) => class extends Base {\n  log() { return this.name + \" logged\"; }\n};\nclass Service {\n  constructor(name) { this.name = name; }\n}\nclass LoggedService extends withLog(Service) {}\nconst s = new LoggedService(\"svc\");\nconsole.log(s.log());\nconsole.log(s instanceof Service);",
          output: ["svc logged", "true"],
        },
        {
          id: "q-class-mixin",
          type: "question",
          ideaId: "class-mixin",
          kind: "choice",
          prompt: "What does a class mixin return?",
          options: [
            { id: "subclass", text: "A new class that extends the base" },
            { id: "object", text: "An object copy" },
            { id: "bound", text: "A function bound to this" },
            { id: "proto", text: "A new prototype object" },
          ],
          answerId: "subclass",
          why: "A class mixin is a function from a base class to a subclass. You extend the result to apply it.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "choose",
      title: "Choosing between them",
      simpler:
        "Prefer composition for replaceable parts. Use a mixin for small behavior shared across unrelated types.",
      blocks: [
        {
          id: "choose-text",
          type: "text",
          body: "A simple rule:\n\n- **is-a** and a stable type → inheritance or a class mixin;\n- **has-a** and a replaceable part → composition;\n- small behavior shared by unrelated types → a mixin.\n\nIf the behavior needs configuration or per-instance state, composition is usually clearer. Pass the part in, store it, and call it:\n\n```js\nclass Report {\n  constructor(formatter) { this.formatter = formatter; }\n  render(rows) { return rows.map((r) => this.formatter(r)).join(\"\\n\"); }\n}\n```\n\nA mixin is a poor place for mutable state. An object mixin is merged per target, so an array or object in the mixin is shared by every target unless you reset it. A class mixin's fields are per instance, but the behavior still arrives invisibly, which makes the object's API harder to read.\n\nKeep mixins small, name their methods specifically, and prefer composition once the behavior grows a configuration or a lifecycle.",
        },
        {
          id: "choose-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "class Report {\n  constructor(formatter) { this.formatter = formatter; }\n  render(rows) { return rows.map((r) => this.formatter(r)).join(\"\\n\"); }\n}\nconst csv = (row) => row.join(\",\");\nconst report = new Report(csv);\nconsole.log(report.render([[1, 2]]));\nconsole.log(report.formatter === csv);",
          output: ["1,2", "true"],
        },
        {
          id: "choose-case",
          type: "realCase",
          title: "The mixin that shared one array",
          situation: "An object mixin defines `items: []`, and several objects are created by merging it with Object.assign.",
          problem: "Pushing to one object's `items` changes every object's list.",
          cause: "Object.assign copies the array reference, not a fresh array. All merged objects point at the same array.",
          fix: "Initialise per-instance state in a constructor or factory, and let the mixin add behavior only.",
        },
        {
          id: "q-has-a",
          type: "question",
          ideaId: "has-a",
          kind: "choice",
          prompt: "Which relationship does composition express?",
          options: [
            { id: "hasa", text: "has-a" },
            { id: "isa", text: "is-a" },
            { id: "copy", text: "copy-of" },
            { id: "instance", text: "instanceof" },
          ],
          answerId: "hasa",
          why: "Composition means an object holds a part and calls it. Inheritance expresses is-a.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "composition when behavior is a replaceable part",
      "an object mixin for small, stateless helpers",
      "a class mixin when the behavior must use super and keep instanceof",
      "constructor injection for anything that needs configuration",
    ],
    avoid: [
      "an object mixin with mutable state such as an array",
      "stacking many class mixins into one deep chain",
      "relying on merge order for collisions",
      "a mixin that hides a required dependency",
    ],
  },

  explain: {
    prompt: "What is the difference between a mixin and composition, and when would you choose each?",
    modelAnswer:
      "Composition means an object holds a part and calls it, which models has-a and lets the part be replaced. A mixin adds behavior to an object or class: an object mixin is merged with Object.assign, and a class mixin returns a subclass. Choose composition for replaceable parts or anything with state and configuration, and a mixin for small behavior shared across unrelated types. Object.assign copies own enumerable properties shallowly, so collisions are silent and nested values are shared.",
  },

  reviewQuestions: [
    {
      id: "r-assign",
      ideaId: "object-assign-mixin",
      kind: "choice",
      prompt: "Is Object.assign's merge deep or shallow?",
      options: [
        { id: "shallow", text: "Shallow; nested values are shared" },
        { id: "deep", text: "Deep; nested values are cloned" },
        { id: "proto", text: "It only merges prototypes" },
      ],
      answerId: "shallow",
      why: "It copies top-level property values. An array or object value is the same reference in the target and the source.",
      difficulty: 2,
    },
    {
      id: "r-class-mixin",
      ideaId: "class-mixin",
      kind: "choice",
      prompt: "Why can a class mixin's method call super?",
      options: [
        { id: "extends", text: "It returns a real subclass of the base" },
        { id: "copy", text: "It copies the base methods" },
        { id: "global", text: "super is global" },
      ],
      answerId: "extends",
      why: "A class mixin wraps the base with extends, so the prototype chain and super work normally.",
      difficulty: 1,
    },
    {
      id: "r-has-a",
      ideaId: "has-a",
      kind: "choice",
      prompt: "A Report holds a formatter and calls it. Which relationship is that?",
      options: [
        { id: "hasa", text: "has-a, composition" },
        { id: "isa", text: "is-a, inheritance" },
        { id: "mixin", text: "a mixin merge" },
      ],
      answerId: "hasa",
      why: "The report owns a part and delegates to it. That is composition, not inheritance.",
      difficulty: 1,
    },
  ],

  summary: [
    "Composition models has-a: an object holds a part and calls it",
    "Object.assign copies own enumerable properties shallowly and lets the last source win",
    "Class mixins return subclasses, so super and instanceof keep working",
    "Mixin collisions are silent, and nested values are shared",
    "Prefer composition for replaceable parts and state; mixins for small shared behavior",
  ],

  sources: [
    { label: "MDN: Object.assign", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/assign" },
    { label: "MDN: Classes and mixins", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes#mix-ins" },
    { label: "javascript.info: Mixins", url: "https://javascript.info/mixins" },
    { label: "MDN: Working with objects", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Working_with_objects" },
  ],
};
