// Same shape as js-variables-scope.js (learn_topics).
export default {
  topicId: "js-prototypes",
  title: "The prototype chain and delegation",
  mystery: "You read a method from an object that never defined it. Where did it come from?",
  minutes: 35,
  lang: "js",
  requires: ["js-object-properties"],

  shortAnswer:
    "Every ordinary object has an internal [[Prototype]] link to another object or null. When a property is not found on the object itself, the lookup walks that chain. Methods are shared by delegation, not copied, which is why two instances can use one function. __proto__ is the legacy accessor for the link; prefer Object.getPrototypeOf and Object.setPrototypeOf.",

  ideas: [
    { id: "internal-link", text: "Every ordinary object has an internal [[Prototype]] link to another object or null" },
    { id: "lookup", text: "A missing property is looked up along the prototype chain" },
    { id: "delegation", text: "Methods are shared by delegation, not copied onto each instance" },
    { id: "proto-legacy", text: "__proto__ is a legacy accessor; use Object.getPrototypeOf and Object.setPrototypeOf" },
    { id: "shadowing", text: "An own property shadows a prototype property with the same name" },
  ],

  misconceptions: [
    {
      id: "prototype-is-class",
      belief: "an object's prototype is its class",
      correction: "The prototype is another object. A class is a function that sets up prototype links for the objects it creates.",
    },
    {
      id: "methods-copied",
      belief: "methods are copied onto every instance",
      correction: "The instance has only its own fields. Methods are found on the shared prototype through the chain.",
    },
    {
      id: "proto-same-as-prototype",
      belief: "__proto__ and .prototype are the same thing",
      correction: "A function's .prototype is an object used as the prototype for instances made with new. __proto__ is a legacy accessor for an object's own link.",
    },
    {
      id: "setproto-harmless",
      belief: "changing an object's prototype later is harmless",
      correction: "Changing the link after creation can deoptimise the object and break code that relies on the original chain. Create the object with the right prototype instead.",
    },
  ],

  sections: [
    {
      id: "chain",
      title: "The link and the lookup",
      simpler:
        "If a property is not on the object, JavaScript looks at the object it inherits from, then that object's parent, and so on.",
      blocks: [
        {
          id: "chain-text",
          type: "text",
          body: "Every ordinary object has an internal link called **[[Prototype]]**. It points to another object, or to `null`. That link is not a normal property; it is the object's parent in the chain.\n\nWhen you read `obj.name`, the engine checks:\n\n1. the object's **own** properties;\n2. the prototype object's own properties;\n3. the next prototype, and so on;\n4. `null`, where the search stops.\n\nWriting is different. `obj.name = value` creates or changes an **own** property on `obj`; it does not normally walk the chain. That is how an own property can *shadow* a prototype property.\n\nTwo checks are easy to confuse:\n\n- `\"name\" in obj` walks the chain.\n- `Object.hasOwn(obj, \"name\")` checks only the object.\n\nFor a plain object the chain ends at `Object.prototype`, which is why `toString` and `hasOwnProperty` seem to appear from nowhere.",
        },
        {
          id: "chain-pic",
          type: "picture",
          diagram: "prototype-chain",
          alt: "rabbit's prototype is animal, then Object.prototype, then null. A missing name is looked up along this chain.",
        },
        {
          id: "chain-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const animal = { eats: true };\nconst rabbit = Object.create(animal);\nrabbit.hops = true;\nconsole.log(rabbit.hops);\nconsole.log(rabbit.eats);\nconsole.log(Object.hasOwn(rabbit, \"eats\"));",
          output: ["true", "true", "false"],
        },
        {
          id: "chain-case",
          type: "realCase",
          title: "The map without hasOwnProperty",
          situation: "A lookup table is created with `Object.create(null)` so that keys like `constructor` cannot collide with inherited names.",
          problem: "Code that calls `table.hasOwnProperty(key)` throws: `table.hasOwnProperty` is not a function.",
          cause: "The table has no prototype, so it does not inherit `hasOwnProperty` from Object.prototype. The chain ends at null immediately.",
          fix: "Use `Object.hasOwn(table, key)`. It works on null-prototype objects because it does not rely on an inherited method.",
        },
        {
          id: "q-link",
          type: "question",
          ideaId: "internal-link",
          kind: "choice",
          prompt: "What does an object's [[Prototype]] link point to?",
          options: [
            { id: "object", text: "Another object, or null" },
            { id: "class", text: "The class that created it" },
            { id: "copy", text: "A copy of its own properties" },
            { id: "keys", text: "The list of its keys" },
          ],
          answerId: "object",
          why: "The prototype is an object link, not a class reference. The chain ends when a link is null.",
          difficulty: 1,
        },
        {
          id: "q-missing",
          type: "question",
          ideaId: "lookup",
          kind: "choice",
          prompt: "Where does a missing property lookup go next?",
          options: [
            { id: "chain", text: "Along the prototype chain" },
            { id: "own", text: "It stops after the own properties" },
            { id: "global", text: "To the global object" },
            { id: "stack", text: "To the call stack" },
          ],
          answerId: "chain",
          why: "A read walks the [[Prototype]] links until it finds the name or reaches null.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "delegation",
      title: "Shared behavior by delegation",
      simpler:
        "Methods usually live on the prototype, so every instance uses the same function instead of holding a copy.",
      blocks: [
        {
          id: "delegation-text",
          type: "text",
          body: "A method on a prototype is **delegated**: the instance does not hold the function, it finds it through the chain. Two objects made from the same prototype therefore share one function:\n\n```js\nconst proto = { greet() { return \"hi\"; } };\nconst a = Object.create(proto);\nconst b = Object.create(proto);\na.greet === b.greet; // true\n```\n\nThis saves memory and keeps behaviour in one place. It also means a change to the prototype is visible to every object that delegates to it. That can be useful for a deliberate patch, and dangerous for an accidental one.\n\n**Shadowing** is the escape hatch. Setting `a.greet = ...` creates an own property on `a`, so only `a` sees the new function; `b` still uses the prototype. Deleting the own property reveals the prototype's version again.\n\nA common mistake is to mutate a shared prototype to customise one instance. Create an own method, or a new object with its own prototype, instead.",
        },
        {
          id: "delegation-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const proto = { greet() { return \"hi\"; } };\nconst a = Object.create(proto);\nconst b = Object.create(proto);\nconsole.log(a.greet === b.greet);\nproto.greet = () => \"hello\";\nconsole.log(a.greet());",
          output: ["true", "hello"],
        },
        {
          id: "q-delegation",
          type: "question",
          ideaId: "delegation",
          kind: "choice",
          prompt: "Why do two instances share the same greet function?",
          options: [
            { id: "delegate", text: "Both delegate to the same prototype" },
            { id: "copied", text: "Each instance copied the function" },
            { id: "dedupe", text: "The engine deduplicates identical functions" },
            { id: "same", text: "The two instances are the same object" },
          ],
          answerId: "delegate",
          why: "The function lives once on the prototype. Each instance finds it through its own prototype link.",
          difficulty: 1,
        },
        {
          id: "q-shadow",
          type: "question",
          ideaId: "shadowing",
          kind: "choice",
          prompt: "What does an own property with the same name as a prototype property do?",
          options: [
            { id: "hide", text: "It hides the prototype's property for that object" },
            { id: "throw", text: "It throws a duplicate-key error" },
            { id: "merge", text: "It merges the two values" },
            { id: "delete", text: "It deletes the prototype's property" },
          ],
          answerId: "hide",
          why: "The own property is found first, so the prototype's version is shadowed. Other objects still see the prototype's version.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "proto-accessors",
      title: "__proto__, getPrototypeOf and setPrototypeOf",
      simpler:
        "You can inspect the link, but __proto__ is the old way. Use the Object methods in new code.",
      blocks: [
        {
          id: "proto-accessors-text",
          type: "text",
          body: "`__proto__` is a legacy accessor defined on `Object.prototype`. Reading `obj.__proto__` returns the link; assigning it changes the link. Modern code uses:\n\n```js\nObject.getPrototypeOf(obj);       // read\nObject.setPrototypeOf(obj, proto); // change, use sparingly\n```\n\nThe names are easy to mix up:\n\n- `obj.__proto__` is the link of *this object*.\n- `Fn.prototype` is an ordinary object that `new Fn()` uses as the prototype of its instances.\n- `Fn.prototype` is not the prototype of `Fn` itself; `Object.getPrototypeOf(Fn)` is usually `Function.prototype`.\n\nA null-prototype object has no `__proto__` accessor either, because it does not inherit from Object.prototype. `Object.getPrototypeOf` still works.\n\nChanging a prototype after creation is allowed, but it can make the engine deoptimise the object, and it breaks code that assumed the original chain. Build the object with the right prototype from the start.",
        },
        {
          id: "proto-accessors-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const base = { kind: \"base\" };\nconst child = Object.create(base);\nconsole.log(Object.getPrototypeOf(child) === base);\nconsole.log(child.kind);\nchild.kind = \"child\";\nconsole.log(child.kind);\nconsole.log(base.kind);",
          output: ["true", "base", "child", "base"],
        },
        {
          id: "proto-accessors-case",
          type: "realCase",
          title: "The merge that changed the prototype",
          situation: "An API merges untrusted JSON into a fresh object with `Object.assign({}, payload)`.",
          problem: "A payload with a `__proto__` key makes the merged object inherit attacker-controlled properties, such as `isAdmin: true`.",
          cause: "JSON.parse creates an own `__proto__` property, and Object.assign uses [[Set]]. That invokes the legacy setter, which changes the merged object's prototype instead of adding a normal key.",
          fix: "Reject or strip `__proto__`, `constructor` and `prototype` keys, or merge into `Object.create(null)` and copy only the fields your schema allows.",
        },
        {
          id: "q-getproto",
          type: "question",
          ideaId: "proto-legacy",
          kind: "choice",
          prompt: "Which call reads an object's prototype without the legacy accessor?",
          options: [
            { id: "get", text: "Object.getPrototypeOf(obj)" },
            { id: "prototype", text: "obj.prototype" },
            { id: "proto", text: "obj.__proto__ only" },
            { id: "keys", text: "Object.keys(obj)" },
          ],
          answerId: "get",
          why: "Object.getPrototypeOf is the standard read. obj.prototype is usually undefined on an instance.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "end",
      title: "Where the chain ends",
      simpler:
        "The chain stops at null. Object.prototype is the last ordinary stop, and some objects skip it entirely.",
      blocks: [
        {
          id: "end-text",
          type: "text",
          body: "For a plain object the chain is `obj -> Object.prototype -> null`. `Object.prototype` carries shared methods such as `toString`, `hasOwnProperty` and the legacy `__proto__` accessor. Its own prototype is `null`, so the search always stops.\n\nAn object made with `Object.create(null)` has **no** Object.prototype in its chain. It is a clean dictionary: no inherited keys, no `toString`, no `hasOwnProperty`. That is useful for maps, and it is why code that assumes those methods can fail.\n\n`for...in` walks enumerable properties on the object **and its chain**. `Object.keys` only returns own enumerable properties. That difference is another source of surprise when a prototype has enumerable properties.\n\nWhen you need a dictionary with arbitrary keys, prefer `Map` or a null-prototype object. When you need normal object behavior, use a plain object.",
        },
        {
          id: "end-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const plain = {};\nconsole.log(Object.getPrototypeOf(plain) === Object.prototype);\nconsole.log(Object.getPrototypeOf(Object.prototype));\nconsole.log(\"toString\" in plain);",
          output: ["true", "null", "true"],
        },
        {
          id: "q-null",
          type: "question",
          ideaId: "lookup",
          kind: "choice",
          prompt: "What is the prototype of Object.prototype?",
          options: [
            { id: "null", text: "null" },
            { id: "object", text: "Object" },
            { id: "undefined", text: "undefined" },
            { id: "itself", text: "Itself" },
          ],
          answerId: "null",
          why: "Object.prototype is the last object in the ordinary chain. Its own prototype is null, which ends every lookup.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Object.create(proto) when you want delegation without a constructor",
      "Object.getPrototypeOf when you need to inspect the chain",
      "Object.hasOwn for a safe own-property check",
      "a null-prototype object or Map for a dictionary with arbitrary keys",
    ],
    avoid: [
      "mutating a shared prototype to customise one instance",
      "using __proto__ in new code",
      "changing an object's prototype after it has been used",
      "assuming for...in only visits own properties",
    ],
  },

  explain: {
    prompt: "How does a property lookup walk the prototype chain, and what is the difference between __proto__, .prototype and Object.getPrototypeOf?",
    modelAnswer:
      "A read checks the object's own properties, then follows the [[Prototype]] link to the next object, and repeats until it finds the name or reaches null. Methods are shared by delegation because they live once on a prototype. __proto__ is a legacy accessor for an object's link, .prototype is an object on a function used for instances created with new, and Object.getPrototypeOf is the standard way to read the link without the legacy accessor.",
  },

  reviewQuestions: [
    {
      id: "r-lookup",
      ideaId: "lookup",
      kind: "choice",
      prompt: "Which check walks the prototype chain?",
      options: [
        { id: "in", text: "\"name\" in obj" },
        { id: "hasown", text: "Object.hasOwn(obj, \"name\")" },
        { id: "keys", text: "Object.keys(obj).includes(\"name\")" },
      ],
      answerId: "in",
      why: "The in operator checks the object and its chain. hasOwn and keys only look at own properties.",
      difficulty: 1,
    },
    {
      id: "r-prototype",
      ideaId: "proto-legacy",
      kind: "choice",
      prompt: "What is Fn.prototype?",
      options: [
        { id: "instances", text: "The prototype for objects made with new Fn()" },
        { id: "fn", text: "The prototype of Fn itself" },
        { id: "link", text: "Another name for Fn.__proto__" },
      ],
      answerId: "instances",
      why: "Fn.prototype is an object used as the prototype of new instances. Fn's own prototype is usually Function.prototype.",
      difficulty: 2,
    },
    {
      id: "r-delegation",
      ideaId: "delegation",
      kind: "choice",
      prompt: "Where does an instance method usually live?",
      options: [
        { id: "proto", text: "On the shared prototype" },
        { id: "own", text: "On every instance" },
        { id: "global", text: "On the global object" },
      ],
      answerId: "proto",
      why: "Methods live once on the prototype and are found by delegation, which is why instances share them.",
      difficulty: 1,
    },
  ],

  summary: [
    "Every ordinary object links to a prototype object or null",
    "A missing property is looked up along the chain",
    "Methods are shared by delegation, not copied",
    "An own property shadows a prototype property of the same name",
    "__proto__ is legacy; prefer Object.getPrototypeOf and Object.setPrototypeOf",
    "Object.create(null) has no Object.prototype, so it has no inherited methods",
  ],

  sources: [
    { label: "MDN: Inheritance and the prototype chain", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Inheritance_and_the_prototype_chain" },
    { label: "MDN: Object.getPrototypeOf", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getPrototypeOf" },
    { label: "MDN: Object.hasOwn", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn" },
    { label: "javascript.info: Prototypal inheritance", url: "https://javascript.info/prototype-inheritance" },
    { label: "javascript.info: Prototype methods and __proto__", url: "https://javascript.info/prototype-methods" },
  ],
};
