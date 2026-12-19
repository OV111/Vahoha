// Same shape as js-variables-scope.js (learn_topics).
export default {
  topicId: "js-object-properties",
  title: "Objects, descriptors and accessors",
  mystery: "A property exists on the object but never appears in a for...in loop and can't be deleted. Why?",
  minutes: 35,
  lang: "js",
  requires: [],

  shortAnswer:
    "An object property is either a data property with a value or an accessor property with a getter and setter. Three flags control whether it is listed, reassigned and deleted. Object literals set all three to true, while Object.defineProperty defaults them to false and lets you choose. Object.freeze and Object.seal change those flags, but only on the object itself.",

  ideas: [
    { id: "data-vs-accessor", text: "A property is either a data property or an accessor property, never both" },
    { id: "flags", text: "enumerable, writable and configurable control listing, reassigning and deleting" },
    { id: "define-property", text: "Object.defineProperty defines a property with exact flags and defaults them to false" },
    { id: "accessors", text: "Getters and setters run code on read and write and are used like normal properties" },
    { id: "freeze", text: "Object.freeze and Object.seal lock an object shallowly, not its nested objects" },
  ],

  misconceptions: [
    {
      id: "hidden-missing",
      belief: "a property that does not show in Object.keys does not exist",
      correction: "It exists. A non-enumerable property is skipped by Object.keys, for...in and JSON.stringify, but it can still be read and written.",
    },
    {
      id: "freeze-deep",
      belief: "Object.freeze makes nested objects immutable too",
      correction: "Freeze is shallow. It locks the object's own properties, but a nested object keeps its own flags and can still change.",
    },
    {
      id: "getter-call",
      belief: "a getter is called with parentheses",
      correction: "A getter is read as a property: obj.full, not obj.full(). The parentheses would try to call its result.",
    },
    {
      id: "literal-locked",
      belief: "properties from an object literal are read-only",
      correction: "A literal sets enumerable, writable and configurable to true, so its properties can be changed and deleted unless you lock them.",
    },
  ],

  sections: [
    {
      id: "shape",
      title: "Object literals and own properties",
      simpler:
        "An object is a bag of named properties. An object literal creates them with dot or bracket syntax.",
      blocks: [
        {
          id: "shape-text",
          type: "text",
          body: "An **object literal** creates an object with its own properties:\n\n```js\nconst user = { name: \"Ada\", age: 36 };\n```\n\nRead a property with a dot when the name is fixed, `user.name`, or with brackets when the name is computed, `user[key]`. Both forms look in the same place first: the object's **own** properties.\n\nEach own property is stored with a **descriptor**. For a normal literal property the descriptor is a *data descriptor*: it has a `value` and three flags, all `true` by default. That is why you can list it, change it and delete it without doing anything special.\n\nWhen a name is missing from the object, the lookup does not stop there. It continues along the **prototype chain**, which the next topic covers. For now, remember that `Object.keys` and `for...in` only report properties the flags allow, so an object can have more than it shows.",
        },
        {
          id: "shape-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const user = { name: \"Ada\", age: 36 };\nconsole.log(Object.keys(user));\nconsole.log(user.name);\nuser.age = 37;\nconsole.log(user.age);",
          output: ['["name","age"]', "Ada", "37"],
        },
        {
          id: "q-literal",
          type: "question",
          ideaId: "flags",
          kind: "choice",
          prompt: "Which flags does a property created in an object literal get?",
          options: [
            { id: "all-true", text: "All three are true" },
            { id: "all-false", text: "All three are false" },
            { id: "mixed-a", text: "enumerable true, writable false, configurable false" },
            { id: "mixed-b", text: "configurable true, the rest false" },
          ],
          answerId: "all-true",
          why: "A literal creates a normal data property. enumerable, writable and configurable all default to true.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "flags",
      title: "The three flags",
      simpler:
        "Each property carries three switches: can it be listed, can it be changed, and can it be deleted?",
      blocks: [
        {
          id: "flags-text",
          type: "text",
          body: "A property descriptor has three flags:\n\n- **enumerable** — shows up in `Object.keys`, `for...in`, `JSON.stringify` and spread.\n- **writable** — can be reassigned. With `false`, a sloppy-mode assignment is ignored and a strict-mode one throws.\n- **configurable** — can be deleted or redefined. With `false`, the property is locked to its current kind.\n\n`Object.defineProperty(obj, key, descriptor)` sets them explicitly. The important trap: **omitted flags default to `false`**, unlike an object literal where they default to `true`.\n\n```js\nObject.defineProperty(user, \"id\", {\n  value: 7,\n  enumerable: false,\n});\n```\n\nThis property is readable as `user.id`, but it does not appear in `Object.keys(user)`. To see it, use `Object.getOwnPropertyNames(user)` or `Object.getOwnPropertyDescriptor(user, \"id\")`.\n\nUse a hidden property for internal state that should not be serialised or copied by spread. Do not use it to hide a value from code that can still read it.",
        },
        {
          id: "flags-pic",
          type: "picture",
          diagram: "property-descriptors",
          alt: "A property is a data property or an accessor property. Three flags control listing, reassigning and deleting, and a literal sets all three to true.",
        },
        {
          id: "flags-case",
          type: "realCase",
          title: "The field that vanished from the JSON",
          situation: "An object carries an internal `version` counter that should stay in memory but never travel to the API.",
          problem: "After adding the counter with `Object.defineProperty`, the API payload silently loses it, and a later read still finds it.",
          cause: "The descriptor omitted `enumerable`, so it defaulted to `false`. JSON.stringify and spread skip non-enumerable properties, but direct reads do not.",
          fix: "Set `enumerable: true` when the value should be serialised, or keep it non-enumerable and copy it explicitly when you really need it.",
        },
        {
          id: "q-enumerable",
          type: "question",
          ideaId: "flags",
          kind: "choice",
          prompt: "Which call lists a non-enumerable own property?",
          options: [
            { id: "names", text: "Object.getOwnPropertyNames(obj)" },
            { id: "keys", text: "Object.keys(obj)" },
            { id: "json", text: "JSON.stringify(obj)" },
            { id: "spread", text: "const copy = { ...obj }" },
          ],
          answerId: "names",
          why: "getOwnPropertyNames returns every own string key, including the ones the enumerable flag hides. keys, JSON and spread only see enumerable ones.",
          difficulty: 2,
        },
        {
          id: "q-writable",
          type: "question",
          ideaId: "flags",
          kind: "choice",
          prompt: "What does writable: false do to a data property?",
          options: [
            { id: "ignore", text: "Assignment is ignored, or throws in strict mode" },
            { id: "delete", text: "The property is deleted on the next write" },
            { id: "deep", text: "The value and all nested objects are frozen" },
            { id: "read", text: "Reading the property throws" },
          ],
          answerId: "ignore",
          why: "writable only controls reassignment. The value stays readable, nested objects keep their own flags, and deletion depends on configurable.",
          difficulty: 2,
        },
        {
          id: "q-define",
          type: "question",
          ideaId: "define-property",
          kind: "choice",
          prompt: "What does Object.defineProperty return?",
          options: [
            { id: "object", text: "The same object, now with the property" },
            { id: "descriptor", text: "The descriptor it stored" },
            { id: "undefined", text: "undefined" },
            { id: "boolean", text: "true when the property was added" },
          ],
          answerId: "object",
          why: "defineProperty mutates the target and returns it, which allows chaining. It does not return the descriptor.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "accessors",
      title: "Getters and setters",
      simpler:
        "An accessor property looks like a value but runs a function when you read or write it.",
      blocks: [
        {
          id: "accessors-text",
          type: "text",
          body: "A **getter** runs on read; a **setter** runs on write. Together they form an **accessor property**, which has no `value` or `writable` flag of its own:\n\n```js\nconst user = {\n  first: \"Ada\",\n  last: \"Lovelace\",\n  get full() { return this.first + \" \" + this.last; },\n  set full(value) {\n    [this.first, this.last] = value.split(\" \");\n  },\n};\n```\n\nYou use `user.full` like a normal property. Writing `user.full = \"Grace Hopper\"` runs the setter; reading `user.full` runs the getter. Calling `user.full()` would try to call the *result* of the getter, which is usually a mistake.\n\nAccessors are for a computed view or for validation around a stored value. Keep the real value in a normal field (or a private field) and expose it through the accessor. A getter that only returns a field adds a layer without adding safety.\n\nThe descriptor for an accessor uses `get` and `set`; adding `value` or `writable` to the same descriptor is a TypeError.",
        },
        {
          id: "accessors-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const user = {\n  first: \"Ada\",\n  last: \"Lovelace\",\n  get full() { return this.first + \" \" + this.last; },\n  set full(value) { [this.first, this.last] = value.split(\" \"); },\n};\nconsole.log(user.full);\nuser.full = \"Grace Hopper\";\nconsole.log(user.first);",
          output: ["Ada Lovelace", "Grace"],
        },
        {
          id: "q-getter",
          type: "question",
          ideaId: "accessors",
          kind: "choice",
          prompt: "How do you read a getter named full?",
          options: [
            { id: "property", text: "user.full" },
            { id: "call", text: "user.full()" },
            { id: "get", text: "user.get(\"full\")" },
            { id: "descriptor", text: "user.getOwnPropertyDescriptor(\"full\")" },
          ],
          answerId: "property",
          why: "A getter is read as a property. The parentheses would call whatever the getter returned.",
          difficulty: 1,
        },
        {
          id: "q-accessor-pair",
          type: "question",
          ideaId: "data-vs-accessor",
          kind: "choice",
          prompt: "Which descriptor creates an accessor property?",
          options: [
            { id: "getter", text: "{ get() { return 1; } }" },
            { id: "value", text: "{ value: 1 }" },
            { id: "writable", text: "{ writable: true }" },
            { id: "enumerable", text: "{ enumerable: true }" },
          ],
          answerId: "getter",
          why: "A property with get or set is an accessor. value and writable belong to a data property and cannot be mixed into the same descriptor.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "locking",
      title: "Freeze, seal and preventExtensions",
      simpler:
        "Three methods lock an object at different levels, and none of them reach into nested objects.",
      blocks: [
        {
          id: "locking-text",
          type: "text",
          body: "Three methods restrict an object, from lightest to strongest:\n\n- `Object.preventExtensions(obj)` stops **new** properties.\n- `Object.seal(obj)` also stops **deleting** and makes every property non-configurable, but existing values stay writable.\n- `Object.freeze(obj)` also makes every data property **non-writable**, so values cannot change.\n\nAll three are **shallow**. Freezing an object does not freeze an object stored inside it:\n\n```js\nObject.freeze(config);\nconfig.theme = \"light\";        // ignored or throws\nconfig.nested.safe = false;     // still allowed\n```\n\nBecause of that, a deep freeze needs a walk over the graph, or a library, and it must handle cycles. In application code, prefer immutable updates over deep freezing: copy the object and change the copy.\n\nA frozen object can still have accessor setters that mutate internal state. Freeze removes `writable`, not the setter, so an accessor is not a data property and is not frozen the same way.",
        },
        {
          id: "locking-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: "const config = { theme: \"dark\", nested: { safe: true } };\nObject.freeze(config);\nconsole.log(Reflect.set(config, \"theme\", \"light\"));\nconsole.log(config.theme);\nconfig.nested.safe = false;\nconsole.log(config.nested.safe);",
          output: ["false", "dark", "false"],
        },
        {
          id: "locking-case",
          type: "realCase",
          title: "The frozen settings that still changed",
          situation: "A settings object is frozen at startup so no feature can change it by accident.",
          problem: "A feature later edits `settings.theme.colors.primary`, and every screen changes.",
          cause: "Object.freeze is shallow. It locked `settings`' own properties, but the nested `theme` object was never frozen.",
          fix: "Freeze the nested objects too, or store settings as a plain value and replace the whole object when it changes.",
        },
        {
          id: "q-freeze",
          type: "question",
          ideaId: "freeze",
          kind: "choice",
          prompt: "What does Object.freeze do to a nested object?",
          options: [
            { id: "shallow", text: "Nothing; freeze only affects the object itself" },
            { id: "deep", text: "Freezes it recursively" },
            { id: "deletes", text: "Deletes it from the parent" },
            { id: "hidden", text: "Makes it non-enumerable" },
          ],
          answerId: "shallow",
          why: "Freeze is shallow. The nested object keeps its own flags and can still be edited.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Object.defineProperty for a hidden or read-only internal property",
      "a getter for a computed view such as a full name",
      "a setter when a write needs validation or normalisation",
      "Object.freeze for a small, flat config object that must not change",
    ],
    avoid: [
      "hiding a value with enumerable: false and expecting it to be secret",
      "deep-freezing large graphs on every update",
      "a getter that only returns a field with no added behaviour",
      "mixing value and get in the same descriptor",
    ],
  },

  explain: {
    prompt: "What are the three property flags, how does defineProperty differ from a literal, and what does freezing actually lock?",
    modelAnswer:
      "enumerable controls whether a property is listed, writable controls reassignment, and configurable controls deletion or redefinition. An object literal sets all three to true, while Object.defineProperty defaults omitted flags to false. A property is either data with value and writable, or an accessor with get and set. Object.freeze makes own data properties non-writable and non-configurable, but it is shallow, so nested objects and accessor setters can still change state.",
  },

  reviewQuestions: [
    {
      id: "r-flags",
      ideaId: "flags",
      kind: "choice",
      prompt: "Which flag stops a property from appearing in Object.keys?",
      options: [
        { id: "enumerable", text: "enumerable: false" },
        { id: "writable", text: "writable: false" },
        { id: "configurable", text: "configurable: false" },
      ],
      answerId: "enumerable",
      why: "Object.keys and for...in only visit enumerable properties. The other flags control writing and deleting.",
      difficulty: 1,
    },
    {
      id: "r-accessor",
      ideaId: "accessors",
      kind: "choice",
      prompt: "Which code runs when you write obj.total = 5?",
      options: [
        { id: "setter", text: "The setter for total" },
        { id: "getter", text: "The getter for total" },
        { id: "value", text: "The old value is overwritten directly" },
      ],
      answerId: "setter",
      why: "An accessor property routes writes through its set function. If there is no setter, the write is ignored or throws.",
      difficulty: 1,
    },
    {
      id: "r-freeze",
      ideaId: "freeze",
      kind: "choice",
      prompt: "What is the difference between seal and freeze?",
      options: [
        { id: "write", text: "Seal keeps values writable; freeze does not" },
        { id: "deep", text: "Seal is deep; freeze is shallow" },
        { id: "same", text: "They are the same operation" },
      ],
      answerId: "write",
      why: "Both stop adding and deleting. Freeze also makes data properties non-writable.",
      difficulty: 2,
    },
  ],

  summary: [
    "A property is either a data property or an accessor property",
    "enumerable, writable and configurable control listing, writing and deleting",
    "Object literals set all three flags to true; defineProperty defaults them to false",
    "Getters and setters run code and are read and written like properties",
    "freeze, seal and preventExtensions are shallow",
  ],

  sources: [
    { label: "MDN: Property descriptors", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty" },
    { label: "MDN: Object.freeze", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze" },
    { label: "MDN: getter", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/get" },
    { label: "javascript.info: Property flags and descriptors", url: "https://javascript.info/property-descriptors" },
    { label: "javascript.info: Property getters and setters", url: "https://javascript.info/property-accessors" },
  ],
};
