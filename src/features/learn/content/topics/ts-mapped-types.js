// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-mapped-types",
  title: "Mapped types and template literal types",
  mystery: "The settings page needed every field of User made optional — except id, which had to stay required. Partial<User> was too blunt, and hand-writing the type meant updating it every time User changed. One line fixed it forever. What was it?",
  minutes: 50,
  lang: "ts",
  requires: ["ts-keyof-indexed", "ts-utility-types", "ts-generics"],

  shortAnswer:
    "Mapped types rewrite an object's keys with `{ [K in keyof T]: ... }`, letting you add modifiers like ? and readonly per key. Homomorphic mapped types (`in keyof T`) preserve the source's modifiers automatically; template literal types build string unions from patterns like `on${Capitalize<K>}`, which powers typed event names and CSS-property helpers.",

  ideas: [
    { id: "mapped-syntax", text: "{ [K in Keys]: V } maps over a union of keys to build an object type" },
    { id: "homomorphic", text: "A mapped type over `keyof T` is homomorphic and preserves T's optional/readonly modifiers" },
    { id: "key-remapping", text: "`as` clauses rename keys during mapping; modifiers like -? and +readonly adjust flags" },
    { id: "template-literals", text: "Template literal types compose string unions: `prefix${K}` expands over every member of K" },
    { id: "built-ins-are-mapped", text: "Partial, Readonly, Pick and Record are all mapped types under the hood" },
  ],

  misconceptions: [
    {
      id: "mapped-runtime",
      belief: "A mapped type creates or transforms runtime objects",
      correction: "Mapped types are compile-time only. `{ [K in keyof T]: T[K] }` describes a shape; it emits no code and touches no values.",
    },
    {
      id: "homomorphic-always",
      belief: "Every mapped type preserves modifiers automatically",
      correction: "Only homomorphic ones — those written as `[K in keyof T]` — inherit ? and readonly from T. `[K in \"a\" | \"b\"]` or filtered key sets do not.",
    },
    {
      id: "template-is-regex",
      belief: "Template literal types work like runtime template strings or regex",
      correction: "They operate on string literal unions at the type level: `on${\"click\" | \"hover\"}` produces \"onclick\" | \"onhover\". No runtime string is built.",
    },
  ],

  sections: [
    {
      id: "mapped-basics",
      title: "The mapped type syntax",
      simpler:
        "A mapped type is a stencil: for every key in a list, it stamps out one property. `keyof T` is the list of keys, and you decide what each stamped property looks like.",
      blocks: [
        text(
          "mapped-1",
          `A **mapped type** builds an object type by iterating a union of keys:

\`\`\`ts
type Nullable<T> = { [K in keyof T]: T[K] | null };

type User = { id: number; name: string };
type MaybeUser = Nullable<User>;
// { id: number | null; name: string | null }
\`\`\`

The pieces:

- \`[K in Keys]\` — K is a type parameter that takes each member of the key union in turn.
- \`T[K]\` — indexed access: the value type for that key.
- You can wrap the value: \`T[K] | null\`, \`Promise<T[K]>\`, \`T[K][]\`, anything.

Modifiers can be added or removed inline: \`?\` makes optional, \`readonly\` freezes, and prefixing with \`-\` removes them (\`-?\`, \`-readonly\`). This is exactly how \`Partial\`, \`Required\`, \`Readonly\` and \`Pick\` are implemented — they are mapped types.`,
        ),
        {
          id: "mapped-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type User = {
  id: number;
  name: string;
  email?: string;
};

// make every value a Promise — async shape of the same object
type AsyncUser = { [K in keyof User]: Promise<User[K]> };
// { id: Promise<number>; name: Promise<string>; email?: Promise<string|undefined> }

// strip optionality: -? removes the ? modifier
type RequiredUser = { [K in keyof User]-?: User[K] };
// email is now required (its type still includes undefined)

// readonly version
type FrozenUser = { readonly [K in keyof User]: User[K] };`,
        },
        question(
          "q-syntax",
          "mapped-syntax",
          "In `{ [K in keyof T]: T[K] | null }`, what does K represent?",
          {
            each: "A type parameter bound to each key of T in turn",
            value: "The value type of each property",
            union: "The union of all value types",
          },
          "each",
          "K iterates the key union; T[K] looks up that key's value type.",
        ),
        question(
          "q-minus-q",
          "mapped-syntax",
          "What does `-?` do in a mapped type?",
          {
            remove: "Removes the optional modifier from every mapped key",
            undef: "Removes undefined from value types",
            add: "Adds optionality",
          },
          "remove",
          "-? strips ? (Required uses it). It does not change the declared value type.",
          { difficulty: 2 },
        ),
        realCase(
          "mapped-case",
          "The DTO that drifted",
          "An API team kept a UserInput type and a UserResponse type by hand. Every new field had to be added twice.",
          "Response gained `lastLogin` but Input didn't; a form silently dropped the field for months until a bug report.",
          "Two hand-maintained types with no link between them.",
          "Response became `{ [K in keyof UserInput]: ... }` or a Pick/Omit derivation, so fields flow from one source and cannot drift.",
        ),
      ],
    },
    {
      id: "homomorphic",
      title: "Homomorphic mapped types",
      simpler:
        "When the stencil is cut from the object's own key list, it inherits the object's quirks for free — optional stays optional, readonly stays readonly. Cut the stencil from a different list and those quirks are lost.",
      blocks: [
        text(
          "homo-1",
          `A mapped type written as \`[K in keyof T]\` is **homomorphic**: TypeScript knows it is 'the same keys as T', so it **copies T's modifiers** onto the result. Optional stays optional, readonly stays readonly.

\`\`\`ts
type User = { id: number; name: string; email?: string };

type Clone<T> = { [K in keyof T]: T[K] };
// Clone<User> keeps email optional — modifiers copied
\`\`\`

Break the homomorphism — map over a filtered or literal key set — and modifiers are **not** copied:

\`\`\`ts
type OnlyName<T> = { [K in "name"]: T[K] };
// K is a literal union, not keyof T — no modifier copying
type Names = OnlyName<User>; // { name: string }
\`\`\`

This is why \`Partial\` is defined as \`{ [P in keyof T]?: T[P] }\` — the \`keyof T\` form is what makes it homomorphic, and why utility types feel 'native'. Key remapping with \`as\` also keeps homomorphism when the source is still \`keyof T\`.`,
        ),
        {
          id: "homo-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `interface Config {
  host: string;
  port?: number;
  readonly secret: string;
}

// homomorphic: port stays optional, secret stays readonly
type ConfigCopy = { [K in keyof Config]: Config[K] };
// { host: string; port?: number; readonly secret: string }

// non-homomorphic: literal keys lose modifiers
type JustHost = { [K in "host" | "port"]: Config[K] };
// { host: string; port: number } — port LOST its ?

// fix: add ? explicitly
type JustHostOpt = { [K in "host" | "port"]?: Config[K] };`,
        },
        question(
          "q-homo",
          "homomorphic",
          "What makes a mapped type 'homomorphic'?",
          {
            keyof: "It maps over `keyof T` directly, so T's modifiers carry over",
            partial: "It uses Partial internally",
            generic: "It has a type parameter",
          },
          "keyof",
          "[K in keyof T] tells the compiler the keys come from T, so ? and readonly are preserved.",
        ),
        question(
          "q-modifier-loss",
          "homomorphic",
          "`{ [K in \"a\" | \"b\"]: T[K] }` — do T's optional modifiers survive?",
          {
            no: "No — literal key unions are not homomorphic; add ? explicitly if needed",
            yes: "Yes, always",
            only: "Only readonly survives",
          },
          "no",
          "Homomorphism requires the keyof T form. Literal unions drop modifiers.",
          { difficulty: 2 },
        ),
        realCase(
          "homo-case",
          "The clone that demanded everything",
          "A 'cloneConfig' helper was typed `{ [K in \"host\" | \"port\" | \"secret\"]: Config[K] }`. Calls started failing: 'port is missing'.",
          "Every call site had to pass port even though Config.port was optional — the clone type had silently dropped the ?.",
          "The mapped type used a literal key union instead of keyof Config, so homomorphism was lost and modifiers were not copied.",
          "Rewriting as `{ [K in keyof Config]: Config[K] }` restored modifier copying; port became optional again with no call-site changes.",
        ),
      ],
    },
    {
      id: "remapping",
      title: "Key remapping with `as`",
      simpler:
        "The `as` clause is a rename stamp: while iterating keys you can transform each key's name — prefix it, capitalize it, or drop it entirely by mapping to never.",
      blocks: [
        text(
          "remap-1",
          `Inside a mapped type, \`as\` lets you **transform the key name**:

\`\`\`ts
type Getters<T> = {
  [K in keyof T as \`get\${Capitalize<string & K>}\`]: () => T[K]
};

interface User { name: string; age: number }
// Getters<User> = { getName: () => string; getAge: () => number }
\`\`\`

Mapping a key to \`never\` **drops it**:

\`\`\`ts
type Public<T> = {
  [K in keyof T as K extends \`_\${string}\` ? never : K]: T[K]
};
// keys starting with _ are internal and disappear
\`\`\`

This is how libraries build 'camelCase from snake_case' types, event-name maps, and i18n key types. Combined with template literal types (next section), \`as\` is the engine behind typed event emitters and CSS-in-TS helpers.`,
        ),
        {
          id: "remap-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type User = { first_name: string; last_name: string; _internal: number };

// camelCase keys, drop _-prefixed internals
type CamelPublic = {
  [K in keyof User as K extends \`_\${string}\`
    ? never
    : K extends \`\${infer A}_\${infer B}\`
      ? \`\${A}\${Capitalize<B>}\`
      : K]: User[K];
};
// { firstName: string; lastName: string } — _internal gone

// simpler: prefix every key
type Prefixed<T> = { [K in keyof T as \`data_\${string & K}\`]: T[K] };`,
        },
        question(
          "q-as-drop",
          "key-remapping",
          "How do you drop a key inside a mapped type?",
          {
            never: "Map it to never with an `as` clause",
            omit: "Use Omit inside the type",
            undef: "Set its value type to undefined",
          },
          "never",
          "`as ... ? never : K` filters keys; never keys produce no property.",
        ),
        question(
          "q-capitalize",
          "key-remapping",
          "What does `Capitalize<string & K>` do in a key remap?",
          {
            cap: "Uppercases the first character of each literal key",
            string: "Converts K to string",
            upper: "Uppercases the whole key",
          },
          "cap",
          "Capitalize is a built-in intrinsic for literal strings; `string & K` keeps K a literal union so the mapping distributes.",
          { difficulty: 2 },
        ),
        realCase(
          "remap-case",
          "The internal fields that shipped",
          "A generated API client emitted types where internal fields were prefixed with _. The frontend team wanted them gone from autocomplete but kept in the raw type.",
          "Developers kept 'discovering' _secret fields and wiring them into UI by mistake.",
          "One flat type contained both public and internal keys; nothing expressed 'public view'.",
          "A mapped type with `as K extends `_${string}` ? never : K` produced PublicUser automatically — internals stayed in the source type but vanished from the public one.",
        ),
      ],
    },
    {
      id: "template-literals",
      title: "Template literal types",
      simpler:
        "Template literal types are string unions with holes: write `on${Event}` and TypeScript fills the hole with every member of Event, producing one literal per combination.",
      blocks: [
        text(
          "tmpl-1",
          `**Template literal types** build string literal unions by interpolating other types into a string pattern:

\`\`\`ts
type Event = "click" | "hover" | "focus";
type Handler = \`on\${Capitalize<Event>}\`;
// "onClick" | "onHover" | "onFocus"
\`\`\`

They distribute over unions automatically — each member of Event produces its own literal. Built-in helpers like \`Capitalize\`, \`Uncapitalize\`, \`Uppercase\`, \`Lowercase\` transform each piece.

\`\`\`ts
type CSSProp = \`--\${string}\`;         // any CSS custom property name
type Route = \`/users/\${string}\`;      // path prefix pattern
type Env = \`VITE_\${string}\`;          // env var naming convention
\`\`\`

Combined with \`keyof\`, they power typed i18n keys, event maps, and route types. \`string & K\` inside an \`as\` clause keeps keys as literals so the template distributes instead of collapsing to \`string\`.`,
        ),
        {
          id: "tmpl-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Size = "sm" | "md" | "lg";
type BtnClass = \`btn-\${Size}\`;
// "btn-sm" | "btn-md" | "btn-lg"

// typed event names from an object
type Events = { userCreated: { id: number }; orderPaid: { total: number } };
type EventName = keyof Events; // "userCreated" | "orderPaid"
type OnEvent = \`on\${Capitalize<EventName>}\`; // "onUserCreated" | "onOrderPaid"

// path params
type Path = \`/api/\${"users" | "orders"}/\${string}\`;
// "/api/users/123" | "/api/orders/456" patterns`,
        },
        question(
          "q-distribute",
          "template-literals",
          "`type H = `on${Capitalize<\"a\" | \"b\">}`` produces...",
          {
            union: '"onA" | "onB"',
            string: "string",
            one: '"onA"',
          },
          "union",
          "Template literal types distribute over union members — one literal per combination.",
        ),
        question(
          "q-string-k",
          "template-literals",
          "Why write `string & K` instead of just K when K is a union of literals?",
          {
            keep: "It keeps K's literal members so the template distributes; bare K in some positions widens",
            cast: "It casts K to string",
            filter: "It filters non-strings",
          },
          "keep",
          "The intersection preserves literal-ness through the remap; without it the compiler may widen to string.",
          { difficulty: 3 },
        ),
        realCase(
          "tmpl-case",
          "The event names that typo'd",
          "A notification system took event names as plain strings. 'userCreated' vs 'usercreated' mismatches caused silent dropped notifications.",
          "Three production incidents traced to casing typos in event names that types couldn't catch.",
          "Event names were unconstrained strings; the emitter and listeners shared no type.",
          "Event names became a union derived via template literal types (`on${Capitalize<keyof Events>}`), so a typo is a compile error at the call site.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Mapped types to transform every field of an object type uniformly (Nullable, AsyncShape, getters)",
      "`[K in keyof T]` whenever you want T's modifiers preserved for free",
      "`as` remapping to rename keys, drop internal keys, or build getter-style APIs",
      "Template literal types for typed event names, i18n keys, route patterns and CSS-property names",
      "Reach for Pick/Omit/Partial first — write a custom mapped type only when they can't express it",
    ],
    avoid: [
      "Expecting mapped types to do anything at runtime — they are type-level only",
      "Literal key unions when you wanted modifier preservation — use keyof T",
      "Deeply nested template literal gymnastics when a simple union would do",
    ],
  },

  explain: {
    prompt: "Explain mapped types, homomorphism, key remapping with `as`, and template literal types — and how they combine.",
    modelAnswer:
      "A mapped type `{ [K in Keys]: V }` iterates a union of keys and stamps out one property per key; `[K in keyof T]: T[K]` is the identity map and is how Partial, Readonly and Pick are built. When the key set is `keyof T` the type is homomorphic — TypeScript copies T's ? and readonly modifiers automatically; map over a literal union instead and modifiers are dropped unless you add them back with ? or -?. The `as` clause remaps each key during iteration — `as `get${Capitalize<string & K>}`` builds getter names, and mapping to never deletes the key, which is how 'public view' types hide _-prefixed internals. Template literal types interpolate unions into string patterns (`on${Capitalize<Event>}` yields one literal per event), distributing automatically, and combined with `as` they power typed event emitters, i18n keys and route types. All of it is erased at compile time — it describes shapes, never emits code.",
  },

  reviewQuestions: [
    reviewQuestion("r-syntax", "mapped-syntax", "`{ [K in keyof T]: T[K] | null }` does what?", { nullable: "Makes every field nullable", runtime: "Transforms objects at runtime", partial: "Makes fields optional" }, "nullable", "It maps each key to its value type unioned with null."),
    reviewQuestion("r-homo", "homomorphic", "A mapped type preserves T's modifiers when...", { keyof: "It iterates `keyof T` (homomorphic)", literal: "It uses literal keys", generic: "It has any type parameter" }, "keyof", "Only the keyof T form copies ? and readonly."),
    reviewQuestion("r-minusq", "mapped-syntax", "`-?` in a mapped type...", { remove: "Removes the optional modifier", undef: "Removes undefined from values", add: "Adds optionality" }, "remove", "It strips ?; the declared value type is unchanged."),
    reviewQuestion("r-as", "key-remapping", "Mapping a key to never in an `as` clause...", { drop: "Drops that key from the result", null: "Sets it to null", error: "Is a compile error" }, "drop", "never keys produce no property — the filtering trick."),
    reviewQuestion("r-tmpl", "template-literals", "`on${\"a\" | \"b\"}` as a type is...", { union: '"ona" | "onb"', str: "string", one: '"ona"' }, "union", "Template literal types distribute over unions."),
    reviewQuestion("r-builtins", "built-ins-are-mapped", "Partial<T> is implemented as...", { mapped: "A homomorphic mapped type adding ?", fn: "A function", union: "A union type" }, "mapped", "All the field-modifier utilities are mapped types."),
  ],

  summary: [
    "`{ [K in Keys]: V }` builds object types by iterating key unions",
    "`[K in keyof T]` is homomorphic — it preserves T's ? and readonly modifiers",
    "Literal key unions are not homomorphic; add modifiers explicitly",
    "`as` remaps keys: rename with template literals, drop with never",
    "Template literal types distribute unions into string literal unions",
    "Partial/Readonly/Pick/Record are all mapped types under the hood",
  ],

  sources: [
    { label: "TypeScript Handbook: Mapped Types", url: "https://www.typescriptlang.org/docs/handbook/2/mapped-types.html" },
    { label: "TypeScript Handbook: Template Literal Types", url: "https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html" },
    { label: "TypeScript docs: Utility Types", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html" },
    { label: "TypeScript docs: Key Remapping in Mapped Types", url: "https://www.typescriptlang.org/docs/handbook/2/mapped-types.html#key-remapping-via-as" },
  ],
};
