// Same shape as ts-generic-apis.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-classes",
  title: "Classes in TypeScript",
  mystery: "The base class promised every subclass would implement render(). One subclass forgot — and because the method existed on the prototype, the call did not fail until a user opened that screen. TypeScript had a way to make the compiler demand it. Why wasn't it used?",
  minutes: 40,
  lang: "ts",
  requires: ["js-classes", "ts-object-types"],

  shortAnswer:
    "TypeScript classes add typed fields, parameter properties, access modifiers, abstract members and override checks on top of JavaScript classes. abstract classes define contracts subclasses must fulfill; override marks intentional redefinitions; #private fields are truly private at run time. Mixins combine class behaviors through generic base constructors.",

  ideas: [
    { id: "ts-class-syntax", text: "Classes gain typed fields, parameter properties and access modifiers over JS classes" },
    { id: "abstract", text: "abstract classes and members declare contracts; they cannot be instantiated directly" },
    { id: "override-private", text: "override marks intentional redefinition; #private fields are runtime-private, not just typed" },
    { id: "mixin", text: "Mixins compose behaviors by passing a base class through a generic constructor function" },
    { id: "erased-modifiers", text: "public/private/protected are type-level only; #private is the only run-time private" },
  ],

  misconceptions: [
    {
      id: "private-runtime",
      belief: "the private keyword makes a field inaccessible at run time",
      correction: "private/protected are compile-time only — the field exists on the object and is reachable via bracket notation or any. Only #private fields are truly hidden by the JS engine.",
    },
    {
      id: "abstract-instantiable",
      belief: "an abstract class can be instantiated like a normal class",
      correction: "abstract classes cannot be new'd — they exist to be extended. Only their concrete subclasses can be instantiated.",
    },
    {
      id: "override-required",
      belief: "noImplicitOverride forces you to write override on every redefined method",
      correction: "It forces override only when a member overrides a base-class member — new methods don't need it. The flag exists to catch accidental shadowing.",
    },
  ],

  sections: [
    {
      id: "syntax",
      title: "What TypeScript adds to classes",
      simpler:
        "A JS class is a house with rooms you can see. TS adds a floor plan: labeled rooms (types), 'staff only' signs (modifiers), and a rule that every room on the plan must exist.",
      blocks: [
        text(
          "syntax-1",
          `TypeScript classes keep JavaScript's runtime behavior and add compile-time structure:

- **Typed fields**: \`name: string\` declares the field's type; strictPropertyInitialization requires it be set.
- **Parameter properties**: \`constructor(private id: number)\` declares AND assigns the field in one step.
- **Access modifiers**: \`public\` (default), \`private\`, \`protected\` — visible to the class, subclasses, or outside respectively. All erased at run time.
- **readonly**: assignable only in the constructor.
- **abstract**: members and classes that must be implemented by subclasses.
- **override**: marks a member that intentionally redefines a base member (required under \`noImplicitOverride\`).

None of the modifiers change the emitted JavaScript except \`#private\` fields, which are real JS private fields. \`private x\` compiles to a normal property named x — reachable with \`obj["x"]\`.`,
        ),
        {
          id: "syntax-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `class User {
  // parameter property: declares + assigns in one step
  constructor(private id: number, public name: string) {}

  private cache = new Map<string, unknown>(); // typed field
  readonly createdAt = new Date();            // set once

  greet() {
    return \`Hi \${this.name}\`;
  }
}

const u = new User(1, "Ada");
u.name = "Bo";          // ok: public
// u.id = 2;            // Error: private — but u["id"] = 2 still works at run time
// u.createdAt = new Date(); // Error: readonly`,
        },
        question(
          "q-paramprop",
          "ts-class-syntax",
          "What does `constructor(private id: number)` generate?",
          {
            assign: "A private field declaration plus this.id = id in the constructor",
            nothing: "Nothing; private is fully erased with no assignment",
            getter: "A getter method",
          },
          "assign",
          "Parameter properties are sugar: they declare the field and emit the assignment.",
        ),
        question(
          "q-private-real",
          "erased-modifiers",
          "Which actually hides a field at run time?",
          {
            hash: "#secret — a real JS private field",
            private: "private secret — a TS modifier",
            readonly: "readonly secret",
          },
          "hash",
          "private/protected/readonly are compile-time only; #private is enforced by the JS engine.",
        ),
      ],
    },
    {
      id: "abstract",
      title: "Abstract classes: contracts you must fill",
      simpler:
        "An abstract class is a job description, not a job. It lists what every employee must do, but you cannot hire 'Employee' — only 'Cashier' or 'Manager', who fill in the details.",
      blocks: [
        text(
          "abstract-1",
          `An **abstract class** cannot be instantiated; it exists to be extended. Mark members \`abstract\` to say 'subclasses must provide this':

\`\`\`ts
abstract class Shape {
  constructor(public name: string) {}

  abstract area(): number;   // subclasses MUST implement

  describe() {               // concrete: shared by all
    return \`\${this.name}: \${this.area()}\`;
  }
}

class Circle extends Shape {
  constructor(name: string, public radius: number) {
    super(name);
  }
  area() { return Math.PI * this.radius ** 2; } // the contract, fulfilled
}

// const s = new Shape("x"); // Error: Cannot create an instance of an abstract class
\`\`\`\`\n
The payoff: code typed \`Shape\` can call \`area()\` knowing every concrete subclass implements it. Forget the method in a subclass and the **compiler** errors — the exact bug from the mystery, caught before runtime.\n\nAbstract classes suit 'is-a' hierarchies with shared behavior (Shape → Circle, Repository → UserRepository). For pure contracts with no shared code, an interface is lighter — but interfaces cannot hold constructors, private state or concrete methods.`,
        ),
        {
          id: "abstract-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `abstract class Repo<T> {
  abstract findAll(): T[];
  abstract save(item: T): void;

  // concrete shared behavior:
  count(): number {
    return this.findAll().length;
  }
}

class UserRepo extends Repo<User> {
  findAll() { return db.query("SELECT * FROM users"); }
  save(u: User) { db.insert("users", u); }
}

// class BrokenRepo extends Repo<User> {
//   findAll() { ... }   // missing save() — Error: non-abstract class must implement it
// }`,
        },
        question(
          "q-abstract",
          "abstract",
          "What happens if a concrete subclass forgets an abstract method?",
          {
            error: "A compile error: the class must implement all abstract members",
            runtime: "It compiles and crashes when called",
            warn: "A warning only",
          },
          "error",
          "abstract members are a compile-time contract; the checker enforces it.",
        ),
        question(
          "q-abstract-vs-interface",
          "abstract",
          "When prefer an abstract class over an interface?",
          {
            state: "When you need shared concrete methods, constructors or private state alongside the contract",
            always: "Always; they are strictly better",
            never: "Never; interfaces are always better",
          },
          "state",
          "Interfaces are pure contracts; abstract classes can carry implementation, state and constructors.",
          { difficulty: 2 },
        ),
        realCase(
          "abstract-case",
          "The payment handler with a hole",
          "A PaymentProcessor base class documented 'implement process()' in a comment. Three providers extended it; one forgot process() during a rushed PR.",
          "That provider's checkout button threw 'process is not a function' in production — the type system had nothing to check against.",
          "The contract lived in a comment, not in the type system; JS has no way to require a method.",
          "The base became abstract with abstract process(): Promise<Receipt>. The missing implementation became a compile error, and the PR could not merge.",
        ),
      ],
    },
    {
      id: "override",
      title: "override and #private",
      simpler:
        "override is a name tag that says 'I meant to replace the parent's version'. #private is a locker only this object can open — even subclasses and bracket notation stay out.",
      blocks: [
        text(
          "override-1",
          `Two mechanisms control inheritance:

**\`override\`** marks a member that redefines a base-class member. With \`noImplicitOverride: true\` (recommended), forgetting it on an overriding method is an error — catching accidental shadowing where you meant to add a new method but hit an inherited name. Writing \`override\` when nothing is overridden is also an error, so it stays honest both ways.

**\`#private\`** fields are real JavaScript private fields: not on the prototype, not reachable via \`obj.field\`, \`obj["field"]\`, or \`Object.keys\`. Subclasses cannot see them at all. Use them for invariants that must never leak — internal caches, id counters, implementation details that would break if touched.

\`\`\`ts
class Base {
  #secret = 42;
  describe() { return this.#secret; } // only Base's methods touch it
}
class Child extends Base {
  // this.#secret  // Error: private field — truly inaccessible
}
\`\`\``,
        ),
        {
          id: "override-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `class Animal {
  speak() { return "..."; }
}

class Dog extends Animal {
  override speak() { return "woof"; }   // required with noImplicitOverride
  // speak() without override: Error under the flag
}

class Cat extends Animal {
  purr() { return "prrr"; }             // new method — no override needed
}

class Counter {
  #count = 0;                            // true private
  increment() { this.#count++; }
  get value() { return this.#count; }
}
// const c = new Counter(); c.#count;   // SyntaxError at parse time`,
        },
        question(
          "q-override",
          "override-private",
          "With noImplicitOverride on, what does `override` on a method prove?",
          {
            base: "A base-class member with that name exists and this intentionally replaces it",
            nothing: "Nothing; it is decoration",
            public: "The method becomes public",
          },
          "base",
          "override is a checked claim: it errors if nothing is overridden, and is required when something is.",
        ),
        question(
          "q-hash",
          "override-private",
          "How does #count differ from private count?",
          {
            runtime: "#count is enforced by the JS engine; private count is only a compile-time modifier",
            type: "private count is faster",
            subclass: "#count is visible to subclasses",
          },
          "runtime",
          "private is erased; #private is a real ECMAScript private field, unreachable even via bracket notation.",
        ),
      ],
    },
    {
      id: "mixin",
      title: "The mixin pattern",
      simpler:
        "A mixin is a topping bar, not a recipe. You take a plain cake (base class), pass it through the caramel station, then the nuts station — each station returns a richer cake. Order matters; the last topping wins on name clashes.",
      blocks: [
        text(
          "mixin-1",
          `JavaScript has no multiple inheritance, but you can **compose** classes: a mixin is a function that takes a base class and returns an extended one.

\`\`\`ts
type Constructor<T = {}> = new (...args: any[]) => T;

function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    createdAt = new Date();
    updatedAt = new Date();
  };
}

function Activatable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    active = false;
    activate() { this.active = true; }
    deactivate() { this.active = false; }
  };
}

const Model = Timestamped(Activatable(class {}));
const m = new Model();
// m.createdAt, m.active, m.activate() — all present
\`\`\`\`

Each mixin adds a slice of behavior; stacking them composes a class with all of them. TypeScript types the pattern through the generic \`TBase\` — the returned class keeps the base's constructor signature and adds the mixin's members. Real-world use: ORMs mixing Timestamped/Activatable into every model, UI libs mixing draggable/resizable behaviors.`,
        ),
        {
          id: "mixin-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `type Constructor<T = object> = new (...args: never[]) => T;

function Slugged<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    slug = "";
    setSlug(name: string) {
      this.slug = name.toLowerCase().replace(/\\s+/g, "-");
    }
  };
}

function SoftDeletable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    deletedAt: Date | null = null;
    softDelete() { this.deletedAt = new Date(); }
  };
}

// compose: order matters for name clashes
const Entity = Slugged(SoftDeletable(class {}));
const e = new Entity();
e.setSlug("Hello World");
e.softDelete();`,
        },
        question(
          "q-mixin",
          "mixin",
          "What does a mixin function receive and return?",
          {
            class: "A base class in, an extended class out",
            object: "A plain object of methods",
            interface: "An interface definition",
          },
          "class",
          "Mixins are class factories: base constructor in, richer constructor out.",
        ),
        question(
          "q-order",
          "mixin",
          "Two mixins both define `save()`. Which wins?",
          {
            last: "The outermost (last-applied) mixin — it extends the previous result",
            first: "The innermost (first-applied)",
            error: "A compile error",
          },
          "last",
          "Each mixin extends the previous class, so later wrappers override earlier members — like prototype chain order.",
          { difficulty: 2 },
        ),
        realCase(
          "mixin-case",
          "The model that needed three behaviors",
          "Every ORM model needed timestamps, soft-delete and slug fields. The team copy-pasted the three fields into 40 model classes.",
          "A bug fix to softDelete had to be applied 40 times; one model was missed and kept hard-deleting rows.",
          "Copy-paste inheritance: no shared behavior, so fixes diverged.",
          "Timestamped, SoftDeletable and Slugged mixins were composed into a base Entity class once. The fix landed in one place and every model inherited it.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "abstract classes for is-a hierarchies with shared behavior and enforced contracts",
      "override + noImplicitOverride to catch accidental shadowing",
      "#private for internals that must never leak to subclasses or reflection",
      "Mixins to compose orthogonal behaviors (timestamps, soft-delete, slugs) across many classes",
    ],
    avoid: [
      "private/protected when true runtime privacy is needed — use #private",
      "abstract classes for pure contracts with no shared code — use interfaces",
      "Deep mixin stacks where a plain composed object or interface would do",
    ],
  },

  explain: {
    prompt: "What does TypeScript add to JavaScript classes, how do abstract classes and override work, and when do mixins beat inheritance?",
    modelAnswer:
      "TypeScript classes keep JS runtime behavior and add typed fields, parameter properties, access modifiers, readonly, abstract members and override checks. Access modifiers are compile-time only — private x still exists on the object; only #private fields are truly hidden by the engine. Abstract classes cannot be instantiated and their abstract members are contracts subclasses must implement, turning 'forgot to implement render()' into a compile error; they suit hierarchies needing shared concrete methods, constructors or private state, while pure contracts are better as interfaces. override with noImplicitOverride catches accidental shadowing both ways. Mixins compose behaviors by passing a base class through generic constructor functions — Timestamped(Activatable(Base)) — which beats copy-paste or deep hierarchies when many classes need the same orthogonal slices; later mixins win name clashes like the prototype chain.",
  },

  reviewQuestions: [
    reviewQuestion("r-paramprop", "ts-class-syntax", "constructor(private id: number) generates...", { assign: "A field declaration plus this.id = id in the constructor", nothing: "Nothing", getter: "A getter" }, "assign", "Parameter properties are declaration-plus-assignment sugar."),
    reviewQuestion("r-private", "erased-modifiers", "private x is accessible at run time via...", { bracket: "obj['x'] — the modifier is erased", never: "Nothing can reach it", getter: "A getter only" }, "bracket", "private is compile-time only; #x is the real private."),
    reviewQuestion("r-abstract", "abstract", "An abstract class...", { contract: "Cannot be instantiated; subclasses must implement abstract members", instantiable: "Can be new'd normally", interface: "Is identical to an interface" }, "contract", "It is a contract plus optional shared implementation."),
    reviewQuestion("r-override", "override-private", "noImplicitOverride requires override when...", { redefines: "A member redefines a base-class member", always: "On every method", never: "Never" }, "redefines", "It catches accidental shadowing; new methods don't need it."),
    reviewQuestion("r-mixin", "mixin", "A mixin is...", { factory: "A function taking a base class and returning an extended class", object: "A plain object of methods", interface: "An interface" }, "factory", "Mixins compose classes through generic constructors."),
    reviewQuestion("r-clash", "mixin", "Two stacked mixins define save(). Which runs?", { last: "The outermost mixin — later wrappers override earlier ones", first: "The innermost", error: "Compile error" }, "last", "Each mixin extends the previous result, like the prototype chain."),
  ],

  summary: [
    "TS classes add typed fields, parameter properties, modifiers, readonly and abstract members",
    "private/protected/readonly are erased; #private is real runtime privacy",
    "abstract classes enforce contracts at compile time and carry shared behavior",
    "override + noImplicitOverride catches accidental shadowing both directions",
    "Mixins compose behaviors via generic base-class constructors",
    "Later mixins override earlier members, like the prototype chain",
  ],

  sources: [
    { label: "TypeScript Handbook: Classes", url: "https://www.typescriptlang.org/docs/handbook/2/classes.html" },
    { label: "TypeScript Handbook: Declaration Merging — mixins", url: "https://www.typescriptlang.org/docs/handbook/mixins.html" },
    { label: "TypeScript Handbook: Classes — abstract", url: "https://www.typescriptlang.org/docs/handbook/2/classes.html#abstract-classes-and-members" },
    { label: "TypeScript docs: ECMAScript private fields", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_fields" },
    { label: "TypeScript docs: noImplicitOverride", url: "https://www.typescriptlang.org/tsconfig/#noImplicitOverride" },
  ],
};
