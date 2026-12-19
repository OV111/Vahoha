// Same shape as ts-decorators.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-type-patterns",
  title: "Builder pattern and branded types",
  mystery: "Two functions both take a number: userId and orderId. A refactor swapped them at a call site — types approved it, tests passed, and production mixed up a user with an order. The types were structurally identical. What was missing?",
  minutes: 50,
  lang: "ts",
  requires: ["ts-generics", "ts-conditional-types", "ts-guards-assertions"],

  shortAnswer:
    "The builder pattern with generics accumulates type state as you chain calls — each method returns a new type carrying what was set, so `create().withName().build()` can only produce a fully-formed object. Branded (nominal) types attach a phantom marker to a primitive so two structurally identical types stop being interchangeable — `UserId` and `OrderId` are both numbers underneath but never assignable to each other.",

  ideas: [
    { id: "builder-generic", text: "A generic builder accumulates required fields in its type parameter; build() only exists once all are set" },
    { id: "builder-state", text: "Each builder method returns Builder<...new state...> — the type, not just the value, carries progress" },
    { id: "brand", text: "A brand is a phantom property (unique symbol or interface) that makes a primitive nominal" },
    { id: "brand-unsafe", text: "Branded types are compile-time only — a cast can forge them; validate at runtime boundaries" },
    { id: "when-brands", text: "Brands pay off for IDs and units (UserId, Cents, Email) where mix-ups are costly" },
  ],

  misconceptions: [
    {
      id: "brand-runtime",
      belief: "A branded type adds a runtime check or wrapper",
      correction: "The brand is erased completely — `type UserId = number & { __brand: 'UserId' }` is still just a number at runtime. It only exists for the compiler.",
    },
    {
      id: "brand-secure",
      belief: "Branded types make ID mix-ups impossible",
      correction: "They stop accidental swaps in typed code, but `as UserId` or `as any` forges one instantly. Treat brands as documentation the compiler enforces until someone cheats.",
    },
    {
      id: "builder-overkill",
      belief: "The builder pattern is only for objects with many optional fields",
      correction: "Its real power is ordering and requiredness: the type system encodes 'you must call withId before build'. It also fits fluent APIs and step-by-step construction.",
    },
  ],

  sections: [
    {
      id: "builder",
      title: "The generic builder pattern",
      simpler:
        "A builder is a vending machine for objects: each button press (method call) adds an ingredient and changes the machine's state. The type parameter is the receipt showing what's been added — and the 'dispense' button only appears when the receipt says complete.",
      blocks: [
        text(
          "builder-1",
          `A plain builder returns the same type from every method, so \`build()\` is callable before required fields are set. A **generic builder** tracks progress in its type parameter:

\`\`\`ts
class UserBuilder<T extends { name?: string; email?: string }> {
  private data: T = {} as T;

  withName(name: string) {
    return new UserBuilder<T & { name: string }>({ ...this.data, name });
  }
  withEmail(email: string) {
    return new UserBuilder<T & { email: string }>({ ...this.data, email });
  }
  build(): T { return this.data; }
}

new UserBuilder().withName("Bo").build();
// T = { name: string } — build() exists but email missing? see below
\`\`\`

The trick: \`build()\` should be **restricted** to complete states. Split it — only expose \`build()\` on a 'complete' type, or type \`build()\` to require \`T\` extends the full shape:

\`\`\`ts
build(this: T extends Required<UserInit> ? this : never): T
\`\`\`

or return a builder subtype that adds \`build()\`. Either way the compiler enforces 'all required fields set' — a state machine encoded in types.`,
        ),
        {
          id: "builder-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Fields = { name: string; email: string; age?: number };

declare class Builder<T extends Partial<Fields>> {
  withName(name: string): Builder<T & { name: string }>;
  withEmail(email: string): Builder<T & { email: string }>;
  withAge(age: number): Builder<T & { age: number }>;
  // build only when name+email are set:
  build(this: T extends { name: string; email: string } ? this : never): T;
}

declare const b: Builder<{}>;
b.withName("Bo").build();        // Error: 'this' constraint fails — email unset
b.withName("Bo").withEmail("b@x.com").build(); // ok: { name; email }`,
        },
        question(
          "q-builder-state",
          "builder-generic",
          "What does the builder's type parameter track?",
          {
            fields: "Which required fields have been set so far",
            values: "The actual field values",
            order: "The order methods were called",
          },
          "fields",
          "Each withX returns Builder<T & { x: ... }> — the type accumulates the fields that were provided.",
        ),
        question(
          "q-build-gate",
          "builder-state",
          "How do you stop build() before required fields are set?",
          {
            this: "Constrain `this` or split types so build() only exists on the complete state",
            runtime: "Throw at runtime",
            optional: "Make build() return undefined",
          },
          "this",
          "The `this:` parameter (or a subtype that adds build()) makes the compiler reject incomplete builders.",
          { difficulty: 3 },
        ),
        realCase(
          "builder-case",
          "The config that built half-formed",
          "A DB connection config builder let you call build() after setting only host. The missing credentials crashed on first query.",
          "Tests mocked the connection so the incomplete config never surfaced until staging.",
          "build() was always available regardless of which withX methods ran.",
          "The builder became generic over set fields; build() only type-checks once host, user and password are all present — incomplete configs fail to compile.",
        ),
      ],
    },
    {
      id: "branded",
      title: "Branded (nominal) types",
      simpler:
        "TypeScript types are structural — two types with the same shape are interchangeable. A brand is an invisible serial number stamped on a type: same shape underneath, but the compiler treats stamped and unstamped as different animals.",
      blocks: [
        text(
          "brand-1",
          `TypeScript is **structural**: \`{ id: number }\` matches any \`{ id: number }\`. Sometimes you need **nominal** typing — 'these two numbers are not interchangeable.' A **brand** adds a phantom property:

\`\`\`ts
declare const brand: unique symbol;
type UserId = number & { [brand]: "UserId" };
type OrderId = number & { [brand]: "OrderId" };

function getUser(id: UserId) { /* ... */ }
const uid = 42 as UserId;
const oid = 42 as OrderId;

getUser(uid);   // ok
getUser(oid);   // Error: OrderId not assignable to UserId
getUser(42);    // Error: plain number has no brand
\`\`\`

The brand property never exists at runtime — it's a compile-time marker. A simpler variant uses a string key like \`__brand\`, or an interface with a private field. The \`unique symbol\` version is the cleanest because the key can't collide.

Brands are how libraries type \`Email\`, \`URL\`, \`Cents\` — primitives with meaning.`,
        ),
        {
          id: "brand-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `declare const __brand: unique symbol;

// branded primitives
type Email = string & { [__brand]: "Email" };
type UserId = number & { [__brand]: "UserId" };
type Cents = number & { [__brand]: "Cents" };

// smart constructors validate AND brand
declare function makeEmail(s: string): Email;   // validates format
declare function makeUserId(n: number): UserId; // validates range

function send(to: Email, cents: Cents) { /* ... */ }

send(makeEmail("a@b.com"), 500 as Cents);  // ok
send("a@b.com" as Email, 5 as UserId);     // Error: UserId isn't Cents`,
        },
        question(
          "q-brand",
          "brand",
          "What makes `UserId` and `OrderId` (both `number & brand`) incompatible?",
          {
            phantom: "Each carries a different phantom brand property the other lacks",
            runtime: "They are different runtime classes",
            generic: "They are generic types",
          },
          "phantom",
          "The brand keys differ (\"UserId\" vs \"OrderId\"), so neither type is assignable to the other despite both wrapping number.",
        ),
        question(
          "q-forge",
          "brand-unsafe",
          "Can `as UserId` forge a brand on any number?",
          {
            yes: "Yes — brands are compile-time only; `as` bypasses them",
            no: "No, the compiler prevents it",
            runtime: "Only inside try/catch",
          },
          "yes",
          "Brands stop accidents, not intent. Validate at boundaries (smart constructors) so forged values still get checked somewhere.",
          { difficulty: 2 },
        ),
        realCase(
          "brand-case",
          "The swapped IDs",
          "An order function took (userId: number, orderId: number). A call site passed them reversed — types approved because both were number.",
          "Orders were attributed to the wrong user; refunds went to the wrong account. Caught only by a customer complaint.",
          "Structural typing saw two identical number parameters; nothing distinguished 'user id' from 'order id'.",
          "Branded types `UserId`/`OrderId` made the swap a compile error. Smart constructors validated the numbers at the boundary, so brands couldn't be forged with garbage.",
        ),
      ],
    },
    {
      id: "when",
      title: "When to reach for each",
      simpler:
        "Builders encode 'steps that must happen in order'; brands encode 'values that must not be confused.' Reach for them when the type system's silence has already cost you a bug.",
      blocks: [
        text(
          "when-1",
          `**Builder with generics** earns its complexity when:

- Construction has required steps that must happen before use (DB config, request objects, test fixtures).
- Order matters or intermediate states are invalid.
- You want the compiler to enforce a 'complete' state instead of runtime checks.

For simple data, a plain object or factory function is fine — builders shine at 3+ required fields or staged setup.

**Branded types** earn their keep when:

- Two primitives get confused (IDs, units, currencies) and the mix-up is costly.
- You want smart constructors: validate once at creation, trust the type after.
- Library APIs need to distinguish \`Email\` from \`string\` for safety.

The anti-pattern: branding everything. If a swap would be caught by a test anyway, or the types never sit next to each other, plain types are simpler. Brands add a layer of ceremony — use them at the boundaries where confusion actually happens.`,
        ),
        {
          id: "when-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// builder for staged setup — only makes sense when steps are required
declare const conn: Builder<{}>
  .withHost("db.internal")
  .withUser("app")
  .withPassword("secret")
  .build(); // type-checks: all required fields present

// brands at API boundaries
declare function parseUserId(raw: string): UserId | null;
const id = parseUserId(params.id); // validates format AND brands
if (id) getUser(id);               // safe: real UserId, not any number`,
        },
        question(
          "q-when-builder",
          "builder-generic",
          "When is a generic builder worth it over a plain options object?",
          {
            required: "When required fields must be set through staged calls and incomplete states are invalid",
            always: "Always — it is best practice",
            never: "Never — use objects",
          },
          "required",
          "Builders pay off when the type system can forbid incomplete construction; simple data doesn't need them.",
        ),
        question(
          "q-brand-boundary",
          "when-brands",
          "The best place to create branded values is...",
          {
            boundary: "At validation boundaries (parse functions, constructors) where raw input enters",
            everywhere: "Everywhere a number appears",
            return: "Only in return types",
          },
          "boundary",
          "Smart constructors validate and brand once; downstream code trusts the type. Branding raw numbers everywhere adds noise without safety.",
        ),
        realCase(
          "when-case",
          "The over-branded codebase",
          "A team branded every primitive — Name, Age, Score, Id. Function signatures became unreadable walls of branded types.",
          "Velocity dropped; devs reached for `as any` to escape the ceremony, defeating the point.",
          "Brands applied everywhere, not just at confusion-prone boundaries.",
          "The team kept brands only for IDs crossing module boundaries (UserId, OrderId) and plain types elsewhere — safety where it mattered, readability everywhere else.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Generic builders for staged construction where required fields must be set before use",
      "`this:` constraints or builder subtypes to gate build() on completeness",
      "Brands for IDs, units and primitives that get confused at boundaries (UserId vs OrderId, Cents vs Dollars)",
      "Smart constructors that validate raw input and return branded types",
    ],
    avoid: [
      "Builders for simple data — a plain object or factory is simpler",
      "Branding every primitive — ceremony without safety",
      "Trusting brands as runtime validation — they're erased; validate at boundaries",
    ],
  },

  explain: {
    prompt: "Explain the generic builder pattern and branded types — what each encodes, and when each is worth the complexity.",
    modelAnswer:
      "A generic builder accumulates state in its type parameter: each withX returns Builder<T & { x: ... }>, so the type itself records which required fields have been set. Gating build() — via a `this:` constraint requiring the complete shape, or a subtype that only adds build() when done — makes incomplete construction a compile error instead of a runtime surprise. It's worth it for staged setup (DB configs, request builders) with 3+ required fields; for simple data a plain object suffices. Branded types solve the opposite problem: structural typing treats two identical shapes as interchangeable, so `number` userIds and orderIds swap silently. Intersecting a primitive with a phantom brand property (`number & { [brand]: \"UserId\" }`) makes them nominal — incompatible despite identical runtime shape. Brands are erased at runtime and forgeable with `as`, so they belong at boundaries with smart constructors that validate raw input and return branded values. Brand IDs and units where mix-ups are costly; don't brand everything.",
  },

  reviewQuestions: [
    reviewQuestion("r-builder", "builder-generic", "A generic builder's type parameter tracks...", { fields: "Which required fields have been set", values: "Field values", order: "Call order" }, "fields", "Each withX adds its field to T."),
    reviewQuestion("r-build-gate", "builder-state", "build() is gated by...", { this: "A `this` constraint or subtype requiring the complete field set", runtime: "A runtime check", optional: "Making it optional" }, "this", "The compiler rejects build() on incomplete builders."),
    reviewQuestion("r-brand", "brand", "A brand makes a type nominal by...", { phantom: "Adding a phantom property only the compiler sees", runtime: "Adding a runtime field", wrapper: "Wrapping in a class" }, "phantom", "The brand property never exists at runtime."),
    reviewQuestion("r-forge", "brand-unsafe", "Branded types prevent...", { accidents: "Accidental mix-ups in typed code", forged: "Forged values via `as`", runtime: "Runtime errors" }, "accidents", "They stop accidents, not deliberate casts — validate at boundaries."),
    reviewQuestion("r-when", "when-brands", "Brands are most valuable for...", { ids: "IDs/units that get confused across boundaries", all: "Every primitive", none: "Nothing" }, "ids", "UserId vs OrderId, Cents vs Dollars — costly confusions."),
  ],

  summary: [
    "Generic builders track set fields in the type parameter",
    "Gate build() with `this:` constraints or subtypes for compile-time completeness",
    "Brands add phantom properties making primitives nominal",
    "Brands are erased at runtime and forgeable — validate at boundaries",
    "Builders for staged required construction; brands for confused primitives",
    "Smart constructors validate raw input and return branded types",
  ],

  sources: [
    { label: "TypeScript Handbook: Classes (this parameters)", url: "https://www.typescriptlang.org/docs/handbook/classes.html" },
    { label: "TypeScript docs: unique symbol", url: "https://www.typescriptlang.org/docs/handbook/2/symbols.html" },
    { label: "TypeScript Handbook: Advanced Types", url: "https://www.typescriptlang.org/docs/handbook/2/types-from-types.html" },
    { label: "TypeScript docs: Polymorphic this type", url: "https://www.typescriptlang.org/docs/handbook/2/classes.html#polymorphic-this-types" },
  ],
};
